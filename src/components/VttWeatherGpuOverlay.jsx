import { useEffect, useRef } from 'react';

const WEATHER_VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const WEATHER_FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform int u_mode;
  uniform float u_intensity;
  uniform vec2 u_pan;
  uniform float u_zoom;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float rainLayer(vec2 uv, float scale, float speed, float angle, float density) {
    float s = sin(angle);
    float c = cos(angle);
    vec2 ruv = mat2(c, -s, s, c) * uv;
    ruv.x *= scale;
    ruv.y *= scale * 0.24;
    ruv.y -= u_time * speed;

    vec2 id = floor(ruv);
    vec2 f = fract(ruv);
    float rnd = hash12(id);
    if (rnd > density) return 0.0;

    float offset = hash12(id + 17.3) * 0.64 + 0.18;
    float dropLen = 0.28 + 0.34 * hash12(id + 53.7);
    float dropStart = hash12(id + 29.4) * (0.95 - dropLen);
    float t = clamp((f.y - dropStart) / dropLen, 0.0, 1.0);
    float inSpan = step(dropStart, f.y) * step(f.y, dropStart + dropLen);

    // Каплевидный профиль: тонкий хвост сверху и округлая головка капли снизу
    float headbulb = smoothstep(0.0, 0.85, t) * (1.0 - smoothstep(0.85, 1.0, t) * 0.45);
    float radius = mix(0.012, 0.068, headbulb);
    float dx = abs(f.x - offset);
    float body = smoothstep(radius, radius * 0.18, dx) * inSpan;
    float alphaProfile = mix(0.15, 1.0, pow(t, 1.4));

    return body * alphaProfile * (0.45 + 0.55 * hash12(id + 41.1));
  }

  float rainSplashLayer(vec2 uv, float scale, float speed, float density) {
    vec2 suv = uv * scale;
    vec2 id = floor(suv);
    vec2 f = fract(suv) - 0.5;
    float rnd = hash12(id + 11.7);
    if (rnd > density) return 0.0;

    float cycle = fract(u_time * speed + rnd * 13.7);
    vec2 jitter = (hash22(id + 3.9) - 0.5) * 0.55;
    vec2 delta = (f - jitter) * vec2(1.0, 1.65); // лёгкая перспектива кругов на земле
    float d = length(delta);

    float maxR = 0.16 + 0.14 * hash12(id + 71.2);
    float ringR = cycle * maxR;
    float ring = smoothstep(0.028, 0.0, abs(d - ringR));
    float core = smoothstep(0.05, 0.0, d) * (1.0 - smoothstep(0.0, 0.22, cycle));
    float fade = (1.0 - cycle) * smoothstep(0.0, 0.08, cycle);

    return (ring * 0.8 + core) * fade;
  }

  float snowLayer(vec2 uv, float scale, float speed, float sway, float density) {
    vec2 suv = uv * scale;
    suv.y += u_time * speed;
    vec2 id = floor(suv);
    vec2 f = fract(suv) - 0.5;
    float rnd = hash12(id);
    if (rnd > density) return 0.0;

    vec2 jitter = (hash22(id) - 0.5) * 0.55;
    jitter.x += sin(u_time * (1.2 + rnd) + rnd * 6.28) * sway;
    float d = length(f - jitter);
    float radius = 0.08 + 0.08 * hash12(id + 9.2);
    return smoothstep(radius, radius * 0.2, d) * (0.5 + 0.5 * rnd);
  }

  float emberLayer(vec2 uv, float scale, float speed, float density) {
    vec2 euv = uv * scale;
    euv.y -= u_time * speed;
    vec2 id = floor(euv);
    vec2 f = fract(euv) - 0.5;
    float rnd = hash12(id);
    if (rnd > density) return 0.0;

    vec2 jitter = (hash22(id) - 0.5) * 0.5;
    jitter.x += sin(u_time * (2.0 + rnd * 2.0) + rnd * 12.0) * 0.22;
    float d = length(f - jitter);
    float flicker = 0.55 + 0.45 * sin(u_time * (5.0 + rnd * 6.0) + rnd * 20.0);
    return smoothstep(0.11, 0.01, d) * flicker;
  }

  void main() {
    vec2 frag = gl_FragCoord.xy;
    vec2 uv = vec2(frag.x, u_resolution.y - frag.y) / u_resolution.y;
    vec2 parallax = (u_pan / max(u_resolution.y, 1.0)) * 0.25;
    float inten = clamp(u_intensity, 0.05, 1.0);

    vec3 col = vec3(0.0);
    float alpha = 0.0;

    // 1 = rain, 2 = storm
    if (u_mode == 1 || u_mode == 2) {
      float isStorm = u_mode == 2 ? 1.0 : 0.0;
      float dens = mix(0.24, 0.66, inten) + isStorm * 0.14;
      float angle = 0.14 + isStorm * 0.09;

      // 3 слоя глубины: дальний мелкий, средний и ближний крупный
      float rFar = rainLayer(uv + parallax * 0.25 + vec2(7.3, 4.1), 54.0, 11.5 + isStorm * 3.5, angle, dens * 0.9);
      float rMid = rainLayer(uv + parallax * 0.55, 34.0, 15.5 + isStorm * 4.5, angle * 1.08, dens);
      float rNear = rainLayer(uv + parallax * 0.95 + vec2(3.1, 1.7), 20.0, 20.0 + isStorm * 5.5, angle * 1.15, dens * 0.65);
      float rain = clamp(rFar * 0.45 + rMid * 0.85 + rNear, 0.0, 1.0);

      // Всплески и расходящиеся круги от капель на поверхности карты
      float sp1 = rainSplashLayer(uv + parallax * 0.9, 13.0, 1.45 + isStorm * 0.35, dens * 0.75);
      float sp2 = rainSplashLayer(uv + parallax * 0.9 + vec2(5.7, 2.3), 19.0, 1.85 + isStorm * 0.4, dens * 0.65);
      float splashes = clamp(sp1 + sp2 * 0.75, 0.0, 1.0);

      vec3 tint = mix(vec3(0.05, 0.09, 0.16), vec3(0.03, 0.05, 0.10), isStorm);
      float baseDim = (0.14 + 0.18 * inten) + isStorm * 0.14;
      vec3 dropColor = vec3(0.66, 0.80, 0.95);

      col = tint + dropColor * (rain * (0.52 + 0.35 * inten) + splashes * (0.42 + 0.28 * inten));
      alpha = clamp(baseDim + rain * 0.58 + splashes * 0.38, 0.0, 0.9);

      if (isStorm > 0.5) {
        float tBlock = floor(u_time * 0.42);
        float trigger = step(0.76, hash12(vec2(tBlock, 7.13)));
        float phase = fract(u_time * 0.42);
        float bolt1 = exp(-pow((phase - 0.12) * 28.0, 2.0));
        float bolt2 = exp(-pow((phase - 0.24) * 36.0, 2.0)) * 0.75;
        float flash = trigger * (bolt1 + bolt2) * (0.5 + 0.5 * inten);
        col += vec3(0.78, 0.86, 1.0) * flash * 0.85;
        alpha = clamp(alpha + flash * 0.32, 0.0, 0.9);
      }
    }
    // 3 = snow
    else if (u_mode == 3) {
      float dens = mix(0.22, 0.68, inten);
      float s1 = snowLayer(uv + parallax * 0.35, 11.0, 0.9, 0.18, dens * 0.75);
      float s2 = snowLayer(uv + parallax * 0.7 + vec2(4.2, 2.9), 20.0, 1.45, 0.22, dens);
      float s3 = snowLayer(uv + parallax * 1.1 + vec2(8.5, 5.1), 33.0, 2.1, 0.15, dens * 0.9);
      float snow = clamp(s1 + s2 * 0.85 + s3 * 0.65, 0.0, 1.0);

      col = mix(vec3(0.10, 0.16, 0.26), vec3(0.92, 0.96, 1.0), snow);
      alpha = clamp(0.10 * inten + snow * 0.82, 0.0, 0.88);
    }
    // 4 = fog
    else if (u_mode == 4) {
      vec2 fuv = (uv - parallax * 0.65) * 2.4;
      float n1 = fbm(fuv + vec2(u_time * 0.045, -u_time * 0.025));
      float n2 = fbm(fuv * 1.8 - vec2(u_time * 0.03, u_time * 0.04) + n1 * 0.65);
      float mist = smoothstep(0.28, 0.85, mix(n1, n2, 0.55));
      float fogAlpha = mist * (0.28 + 0.48 * inten);

      col = mix(vec3(0.45, 0.52, 0.58), vec3(0.74, 0.80, 0.84), n2);
      alpha = clamp(fogAlpha, 0.0, 0.78);
    }
    // 5 = embers
    else if (u_mode == 5) {
      float dens = mix(0.20, 0.62, inten);
      float e1 = emberLayer(uv + parallax * 0.5, 12.0, 1.35, dens * 0.8);
      float e2 = emberLayer(uv + parallax * 0.9 + vec2(5.4, 2.1), 22.0, 2.15, dens);
      float embers = clamp(e1 + e2 * 0.85, 0.0, 1.0);

      float smoke = fbm((uv - parallax * 0.4) * 3.0 - vec2(0.0, u_time * 0.12));
      vec3 glow = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.78, 0.22), e1);
      vec3 baseSmoke = vec3(0.14, 0.05, 0.02) * smoke;

      col = baseSmoke + glow * embers * 1.35;
      alpha = clamp((0.14 + 0.16 * smoke) * inten + embers * 0.85, 0.0, 0.9);
    }
    // 6 = night
    else if (u_mode == 6) {
      vec2 centered = (gl_FragCoord.xy / u_resolution) - 0.5;
      float vig = smoothstep(0.25, 0.85, length(centered));
      float shimmer = fbm(uv * 3.5 + vec2(u_time * 0.02, 0.0)) * 0.08;
      col = vec3(0.02, 0.05, 0.14) + vec3(0.03, 0.06, 0.14) * shimmer;
      alpha = clamp((0.32 + 0.34 * inten) + vig * 0.18 * inten, 0.0, 0.82);
    }

    gl_FragColor = vec4(col, alpha);
  }
`;

export default function VttWeatherGpuOverlay({ mode, intensity = 0.65, pan, zoom }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ mode, intensity, pan, zoom });

  useEffect(() => {
    stateRef.current = { mode, intensity, pan, zoom };
  }, [mode, intensity, pan, zoom]);

  useEffect(() => {
    if (!mode || mode === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false
    });
    if (!gl) return;

    const compileShader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compileShader(gl.VERTEX_SHADER, WEATHER_VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, WEATHER_FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const modeLoc = gl.getUniformLocation(program, 'u_mode');
    const intenLoc = gl.getUniformLocation(program, 'u_intensity');
    const panLoc = gl.getUniformLocation(program, 'u_pan');
    const zoomLoc = gl.getUniformLocation(program, 'u_zoom');

    const modeMap = {
      none: 0,
      rain: 1,
      storm: 2,
      snow: 3,
      fog: 4,
      embers: 5,
      night: 6
    };

    let rafId = 0;
    const startTs = performance.now();

    const render = (now) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const displayW = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const displayH = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.enableVertexAttribArray(posLoc);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const cur = stateRef.current;
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, (now - startTs) * 0.001);
      gl.uniform1i(modeLoc, modeMap[cur.mode] || 0);
      gl.uniform1f(intenLoc, cur.intensity ?? 0.65);
      gl.uniform2f(panLoc, cur.pan?.x || 0, cur.pan?.y || 0);
      gl.uniform1f(zoomLoc, cur.zoom || 1);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [mode]);

  if (!mode || mode === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
    />
  );
}

import { useEffect, useRef } from 'react';
import {
  DEFAULT_WEATHER_CONFIG,
  normalizeWeatherConfig,
  resolveEffectiveCloudFlow,
  resolveEffectiveWindDirectionDeg
} from '../constants/weather.js';

const WEATHER_VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const WEATHER_FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 u_resolution;
  uniform float u_dpr;
  uniform float u_time;
  uniform vec2 u_pan;
  uniform float u_zoom;
  uniform float u_gridSize;
  uniform vec2 u_mapSize;
  uniform float u_puddleMaskSpan;

  // Ночь
  uniform float u_nightAlpha;
  uniform float u_nightIntensity;

  // Облака (в мировых координатах карты)
  uniform float u_cloudsAlpha;
  uniform vec2 u_cloudScroll;
  uniform float u_cloudDensity;
  uniform float u_cloudSize;
  uniform float u_cloudSoftness;

  // Туман, ветер/пыль и снег
  uniform float u_fogAlpha;
  uniform float u_fogDensity;
  uniform vec2 u_windScroll;
  uniform float u_dustAlpha;
  uniform float u_dustCount;
  uniform float u_dustColorMode;
  uniform float u_snowAlpha;
  uniform float u_snowStrength;

  // Дождь: мокрая земля, пелена, вспышка молнии, органические лужи
  uniform float u_rainAlpha;
  uniform float u_rainStrength;
  uniform float u_wetGround;
  uniform float u_rainHaze;
  uniform float u_puddles;
  uniform float u_lightningFlash;
  uniform vec2 u_lightningPos;
  uniform float u_hasPuddleZones;
  uniform float u_puddleBrushActive;
  uniform sampler2D u_puddleMaskTex;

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
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  float puddleRippleLayer(vec2 worldCells, float scale, float speed, float density) {
    vec2 suv = worldCells * scale;
    vec2 id = floor(suv);
    vec2 f = fract(suv) - 0.5;
    float rnd = hash12(id + 19.3);
    if (rnd > density) return 0.0;

    float cycle = fract(u_time * speed + rnd * 17.3);
    vec2 jitter = (hash22(id + 5.7) - 0.5) * 0.52;
    float d = length(f - jitter);
    float maxR = 0.18 + 0.22 * hash12(id + 83.1);
    float ringR = cycle * maxR;
    float ring1 = smoothstep(0.026, 0.0, abs(d - ringR));
    float ring2 = smoothstep(0.022, 0.0, abs(d - ringR * 0.62)) * 0.6;
    float fade = (1.0 - cycle) * smoothstep(0.0, 0.08, cycle);
    return (ring1 + ring2) * fade;
  }

  void main() {
    vec2 screenPx = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / max(u_dpr, 1.0);
    vec2 worldPx = (screenPx - u_pan) / max(u_zoom, 0.05);

    // Ограничиваем все погодные эффекты строго областью загруженной карты
    if (
      worldPx.x < 0.0 ||
      worldPx.y < 0.0 ||
      worldPx.x > u_mapSize.x ||
      worldPx.y > u_mapSize.y
    ) {
      discard;
    }

    vec2 mapUv = worldPx / max(u_mapSize, vec2(1.0));
    vec2 centered = mapUv - 0.5;
    vec2 worldCells = worldPx / max(u_gridSize, 10.0);

    vec3 outCol = vec3(0.0);
    float outAlpha = 0.0;

    // 1. Мокрая земля, органические реалистичные лужи + пелена ливня
    if (u_rainAlpha > 0.002 || u_puddleBrushActive > 0.01) {
      float stormMood = smoothstep(0.1, 0.95, u_rainStrength);
      float wet = clamp(u_wetGround, 0.0, 1.0) * u_rainAlpha;
      if (wet > 0.002) {
        float wetTex = fbm(worldCells * 0.45 + vec2(3.1, 7.4));
        float wetSheen = smoothstep(0.45, 0.88, wetTex) * wet;
        vec3 wetTint = mix(
          vec3(0.06, 0.10, 0.16),
          vec3(0.16, 0.24, 0.36),
          wetSheen * 0.55
        );
        wetTint += vec3(0.45, 0.6, 0.85) * wetSheen * u_lightningFlash * 0.45;
        float wetA = wet * mix(0.06, 0.28, stormMood * 0.65 + 0.35) * (0.55 + 0.45 * wetTex);
        outCol = mix(outCol, wetTint, clamp(wetA, 0.0, 0.42));
        outAlpha = max(outAlpha, wetA);
      }

      // Сэмплируем карту выделенных зон луж (в координатах 0..u_puddleMaskSpan)
      vec2 maskUv = worldPx / max(u_puddleMaskSpan, 100.0);
      float inBounds =
        step(0.0, maskUv.x) * step(maskUv.x, 1.0) *
        step(0.0, maskUv.y) * step(maskUv.y, 1.0);
      float zoneSample = inBounds * texture2D(u_puddleMaskTex, clamp(maskUv, 0.0, 1.0)).r;

      vec2 warp = vec2(
        fbm(worldCells * 0.55 + vec2(4.2, 9.1)),
        fbm(worldCells * 0.55 + vec2(17.8, 2.6))
      );
      float terrainNoise = fbm(worldCells * 0.78 + warp * 0.85);
      float microCoast = noise(worldCells * 3.4 + warp * 1.4) * 0.12;
      float organicShape = terrainNoise + microCoast;

      if (u_rainAlpha > 0.002 && u_puddles > 0.01) {
        float puddleField = 0.0;
        if (u_hasPuddleZones > 0.5) {
          float zoneReach = smoothstep(0.04, 0.68, zoneSample);
          float threshold = mix(0.66, 0.28, clamp(u_puddles, 0.0, 1.0));
          puddleField = zoneReach - (1.0 - organicShape) * mix(0.75, 0.42, clamp(u_puddles, 0.0, 1.0));
          puddleField = (puddleField - (threshold - 0.35)) * 1.8;
        } else {
          float macroBasin = fbm(worldCells * 0.24 + vec2(8.3, 1.9));
          float combined = organicShape * 0.68 + macroBasin * 0.38;
          float autoThresh = mix(0.84, 0.52, clamp(u_puddles, 0.0, 1.0));
          puddleField = (combined - autoThresh) * 3.2;
        }

        float mudRim = smoothstep(-0.22, 0.0, puddleField) * (1.0 - smoothstep(0.0, 0.06, puddleField));
        float waterMask = smoothstep(0.0, 0.045, puddleField);
        float deepWater = smoothstep(0.04, 0.38, puddleField);

        if (mudRim > 0.002 || waterMask > 0.002) {
          float mudAlpha = mudRim * u_rainAlpha * (0.24 + u_puddles * 0.22);
          outCol = mix(outCol, vec3(0.015, 0.025, 0.045), mudAlpha);
          outAlpha = clamp(outAlpha + mudAlpha * (1.0 - outAlpha * 0.4), 0.0, 0.85);

          float windShear = fbm(worldCells * 1.8 + u_windScroll * 0.9 + vec2(u_time * 0.28, -u_time * 0.22));
          float skyReflect = smoothstep(0.32, 0.82, windShear) * (0.45 + 0.55 * deepWater);

          vec3 waterDeepCol = vec3(0.035, 0.075, 0.145);
          vec3 waterSkyCol = mix(vec3(0.18, 0.29, 0.44), vec3(0.68, 0.82, 0.98), u_lightningFlash);
          vec3 waterCol = mix(waterDeepCol, waterSkyCol, skyReflect * 0.62);

          float shoreHighlight = smoothstep(0.0, 0.035, puddleField) * (1.0 - smoothstep(0.035, 0.095, puddleField));
          waterCol += vec3(0.28, 0.42, 0.58) * shoreHighlight * 0.45;

          float rDens = 0.12 + u_rainStrength * 0.68;
          float r1 = puddleRippleLayer(worldCells, 1.35, 1.05 + u_rainStrength * 0.65, rDens);
          float r2 = puddleRippleLayer(worldCells + vec2(4.7, 2.1), 2.25, 1.35 + u_rainStrength * 0.7, rDens * 0.85);
          float ripples = clamp(r1 + r2 * 0.85, 0.0, 1.0) * deepWater;
          waterCol += vec3(0.72, 0.86, 1.0) * ripples * (0.85 + u_lightningFlash * 0.45);

          float waterOpacity = waterMask * u_rainAlpha * mix(0.42, 0.82, u_puddles) * mix(0.78, 1.0, deepWater);
          outCol = mix(outCol, waterCol, clamp(waterOpacity * 1.12, 0.0, 0.96));
          outAlpha = clamp(outAlpha + waterOpacity * (1.0 - outAlpha * 0.45), 0.0, 0.90);
        }
      }

      if (u_puddleBrushActive > 0.5 && u_hasPuddleZones > 0.5 && zoneSample > 0.02) {
        float zoneNoise = zoneSample - (1.0 - organicShape) * 0.22;
        float zoneBody = smoothstep(0.14, 0.28, zoneNoise);
        float zoneEdge = smoothstep(0.12, 0.19, zoneNoise) * (1.0 - smoothstep(0.19, 0.26, zoneNoise));
        vec3 guideCol = vec3(0.22, 0.74, 0.97);
        float guideA = zoneBody * 0.16 + zoneEdge * 0.65;
        outCol = mix(outCol, guideCol, clamp(guideA * 1.25, 0.0, 0.9));
        outAlpha = clamp(outAlpha + guideA * (1.0 - outAlpha * 0.5), 0.0, 0.85);
      }

      float haze = clamp(u_rainHaze, 0.0, 1.0) * u_rainAlpha * mix(0.35, 1.0, stormMood);
      if (haze > 0.002) {
        float mistW = fbm(mapUv * 5.2 + u_windScroll * 0.35 + vec2(0.0, -u_time * 0.10));
        vec3 hazeCol = mix(vec3(0.16, 0.23, 0.34), vec3(0.38, 0.48, 0.60), mistW);
        float hazeA = haze * (0.12 + 0.22 * mistW);
        outCol = mix(outCol, hazeCol, hazeA);
        outAlpha = clamp(outAlpha + hazeA * (1.0 - outAlpha * 0.6), 0.0, 0.85);
      }
    }

    // 2. Тени облаков (строго внутри карты)
    if (u_cloudsAlpha > 0.002) {
      float scale = max(0.35, u_cloudSize) * 7.5;
      vec2 cuv = (worldCells - u_cloudScroll) / scale;
      float warp = fbm(cuv * 1.15 + vec2(11.3, 4.7) + u_time * 0.004);
      float cShape = fbm(cuv + warp * 0.58);
      float detail = noise(cuv * 3.1 - u_time * 0.008) * 0.12;
      float field = cShape + detail;

      float threshold = mix(0.70, 0.33, clamp(u_cloudDensity, 0.0, 1.0));
      float feather = mix(0.04, 0.30, clamp(u_cloudSoftness, 0.0, 1.0));
      float shadowMask = smoothstep(threshold - feather, threshold + feather, field);
      float shadowStrength = shadowMask * u_cloudsAlpha * mix(0.35, 0.74, u_cloudDensity);

      vec3 cloudShadowCol = vec3(0.015, 0.025, 0.065);
      outCol = mix(outCol, cloudShadowCol, shadowStrength);
      outAlpha = clamp(outAlpha + shadowStrength * (1.0 - outAlpha * 0.65), 0.0, 0.88);
    }

    // 2.5. Пыльная или песчаная буря на ветру (строго внутри карты)
    float stormDust = smoothstep(0.22, 1.0, clamp(u_dustCount, 0.0, 1.0));
    if (u_dustAlpha > 0.002 && stormDust > 0.002) {
      vec2 duv = (worldCells * 0.17) - u_windScroll * 0.95;
      float d1 = fbm(duv + vec2(u_time * 0.075, -u_time * 0.032));
      float d2 = fbm(duv * 2.15 - u_windScroll * 0.65 + d1 * 0.85);
      float sandBillow = smoothstep(0.14, 0.88, mix(d1, d2, 0.56));
      float sandStrength = u_dustAlpha * pow(stormDust, 1.15) * mix(0.22, 0.80, sandBillow);
      vec3 normalCol = mix(vec3(0.42, 0.44, 0.48), vec3(0.64, 0.65, 0.67), d2);
      vec3 sandCol = mix(vec3(0.66, 0.46, 0.21), vec3(0.89, 0.72, 0.42), d2);
      vec3 dustCol = mix(normalCol, sandCol, clamp(u_dustColorMode, 0.0, 1.0));
      outCol = mix(outCol, dustCol, clamp(sandStrength * 1.06, 0.0, 0.90));
      outAlpha = clamp(outAlpha + sandStrength * (1.0 - outAlpha * 0.35), 0.0, 0.90);
    }

    // 2.6. Зимняя снежная пелена при высокой силе снегопада (строго внутри карты)
    float blizzardVeil = smoothstep(0.32, 1.0, clamp(u_snowStrength, 0.0, 1.0));
    if (u_snowAlpha > 0.002 && blizzardVeil > 0.002) {
      vec2 suv = (worldCells * 0.22) - u_windScroll * 0.5 + vec2(0.0, -u_time * 0.085);
      float sw = fbm(suv + fbm(suv * 1.65 - u_time * 0.04) * 0.55);
      float snowVeilA = u_snowAlpha * blizzardVeil * mix(0.18, 0.54, sw);
      vec3 snowVeilCol = vec3(0.84, 0.90, 0.97);
      outCol = mix(outCol, snowVeilCol, clamp(snowVeilA, 0.0, 0.64));
      outAlpha = clamp(outAlpha + snowVeilA * (1.0 - outAlpha * 0.45), 0.0, 0.94);
    }

    // 3. Объемный туман (на 100% — непроглядная молочная пелена как в «Ёжике в тумане»)
    if (u_fogAlpha > 0.002) {
      float fd = clamp(u_fogDensity, 0.0, 1.0);
      vec2 fuv = (worldCells * 0.13) - u_windScroll * 0.16;
      float f1 = fbm(fuv + vec2(u_time * 0.022, -u_time * 0.015));
      float f2 = fbm(fuv * 1.9 - vec2(u_time * 0.018, u_time * 0.021) + f1 * 0.72);
      float mist = smoothstep(0.18, 0.84, mix(f1, f2, 0.58));

      float baseBlanket = pow(smoothstep(0.42, 1.0, fd), 1.35);
      float wispPart = mist * mix(0.18, 0.84, clamp(fd * 1.25, 0.0, 1.0));
      float fogStrength = u_fogAlpha * clamp(mix(wispPart, 0.996, baseBlanket), 0.0, 0.996);

      vec3 wispCol = mix(vec3(0.56, 0.64, 0.72), vec3(0.84, 0.89, 0.93), f2);
      vec3 milkCol = mix(vec3(0.80, 0.85, 0.90), vec3(0.95, 0.97, 0.99), f2 * 0.85 + 0.15);
      vec3 fogCol = mix(wispCol, milkCol, baseBlanket);
      fogCol += vec3(0.16, 0.22, 0.32) * u_lightningFlash * (1.0 - baseBlanket * 0.65);

      outCol = mix(outCol, fogCol, clamp(fogStrength, 0.0, 0.996));
      outAlpha = clamp(outAlpha + fogStrength * (1.0 - outAlpha * 0.3), 0.0, 0.996);
    }

    // 4. Ночь (строго внутри карты)
    if (u_nightAlpha > 0.002) {
      float ni = clamp(u_nightIntensity, 0.0, 1.0);
      float vig = smoothstep(0.18, 0.85, length(centered));
      float shimmer = fbm(worldCells * 0.25 + vec2(u_time * 0.015, 0.0));

      vec3 earlyDusk = mix(vec3(0.13, 0.07, 0.16), vec3(0.22, 0.12, 0.10), clamp(1.0 - vig, 0.0, 1.0) * 0.45);
      vec3 midTwilight = vec3(0.035, 0.06, 0.16);
      vec3 deepMidnight = vec3(0.008, 0.018, 0.065) + vec3(0.018, 0.035, 0.08) * shimmer;

      vec3 nightTint = ni < 0.45
        ? mix(earlyDusk, midTwilight, ni / 0.45)
        : mix(midTwilight, deepMidnight, (ni - 0.45) / 0.55);

      float nightA = u_nightAlpha * (mix(0.20, 0.62, ni) + vig * mix(0.08, 0.22, ni));
      outCol = mix(outCol, nightTint, clamp(nightA * 1.05, 0.0, 0.95));
      outAlpha = clamp(outAlpha + nightA * (1.0 - outAlpha * 0.45), 0.0, 0.996);
    }

    // 5. Атмосферная зарница молнии (подсветка облаков и неба сверху)
    if (u_lightningFlash > 0.002) {
      float lDist = length(mapUv - u_lightningPos);
      float cloudBloom = exp(-lDist * 2.1) * 0.68 + 0.32;
      float cloudGrain = 0.75 + 0.35 * fbm(worldCells * 0.45 + vec2(u_time * 0.3, 1.7));
      vec3 flashCol = mix(vec3(0.68, 0.82, 1.0), vec3(0.92, 0.96, 1.0), cloudBloom);
      float flashA = u_lightningFlash * (0.28 + 0.38 * cloudBloom * cloudGrain);
      outCol = mix(outCol, flashCol, clamp(flashA * 1.25, 0.0, 0.95));
      outAlpha = clamp(outAlpha + flashA, 0.0, 0.996);
    }

    gl_FragColor = vec4(outCol, outAlpha);
  }
`;

const LEAF_PALETTES = {
  autumn: ['#ea580c', '#d97706', '#dc2626', '#b45309', '#f59e0b', '#991b1b'],
  summer: ['#16a34a', '#22c55e', '#65a30d', '#15803d', '#4ade80', '#84cc16'],
  mix: ['#ea580c', '#22c55e', '#f59e0b', '#16a34a', '#dc2626', '#65a30d']
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngleDeg(a, b, t) {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return (a + diff * t + 360) % 360;
}

function getOrganicZoneContour(x, y, r, seed = 1, steps = 28) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    const mod =
      0.76 +
      0.16 * Math.sin(ang * 2 + seed) +
      0.12 * Math.cos(ang * 3 - seed * 1.7) +
      0.08 * Math.sin(ang * 5 + seed * 2.3) +
      0.05 * Math.cos(ang * 7 - seed * 0.9);
    const rad = r * mod;
    pts.push({
      x: x + Math.cos(ang) * rad,
      y: y + Math.sin(ang) * rad
    });
  }
  return pts;
}

function traceSmoothClosedPath(ctx, pts) {
  if (!pts || pts.length < 3) return;
  const last = pts[pts.length - 1];
  const first = pts[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % pts.length];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
  }
  ctx.closePath();
}

function paintPuddleZonesMask(maskCanvas, zones, mapSpan) {
  const size = maskCanvas.width;
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  if (!Array.isArray(zones) || zones.length === 0) return;

  const scale = size / Math.max(100, mapSpan);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const mx = z.x * scale;
    const my = z.y * scale;
    const mr = Math.max(4, z.r * scale);
    const seed = typeof z.seed === 'number' ? z.seed : (Math.abs(z.x * 0.13 + z.y * 0.07) % 100);

    const pts = getOrganicZoneContour(mx, my, mr * 1.15, seed, 24);
    const grad = ctx.createRadialGradient(mx, my, mr * 0.08, mx, my, mr * 1.2);
    grad.addColorStop(0, 'rgba(230, 230, 230, 0.92)');
    grad.addColorStop(0.55, 'rgba(155, 155, 155, 0.58)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    traceSmoothClosedPath(ctx, pts);
    ctx.fill();
  }

  ctx.restore();
}

function createParticlePools() {
  const streaks = Array.from({ length: 90 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    speedMul: 0.74 + Math.random() * 0.56,
    waveAmp: 0.45 + Math.random() * 0.75,
    waveFreq: 0.72 + Math.random() * 0.65,
    hasCurl: i % 4 === 0,
    curlDir: i % 2 === 0 ? 1 : -1,
    curlStrength: 0.55 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    width: 1.4 + Math.random() * 1.9
  }));

  const dust = Array.from({ length: 1400 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: 0.28 + Math.random() * 0.72,
    phase: Math.random() * Math.PI * 2,
    speedMul: 0.62 + Math.random() * 0.76,
    warmth: Math.random(),
    streakLen: 0.5 + Math.random() * 1.3
  }));

  const leaves = Array.from({ length: 110 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    depth: 0.48 + Math.random() * 0.62,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 1.4,
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: 0.95 + Math.random() * 1.3,
    swayPhase: Math.random() * Math.PI * 2,
    colorIdx: i % 6,
    shape: i % 3
  }));

  const rain = Array.from({ length: 640 }, (_, i) => {
    const layer = i % 3;
    return {
      wx: null,
      wy: null,
      z: Math.random(),
      layer,
      speedMul: (layer === 0 ? 0.8 : layer === 1 ? 1.0 : 1.22) * (0.88 + Math.random() * 0.24),
      lenMul: layer === 0 ? 0.76 : layer === 1 ? 1.0 : 1.24,
      alphaMul: layer === 0 ? 0.46 : layer === 1 ? 0.74 : 0.98
    };
  });

  const splashes = Array.from({ length: 380 }, () => ({
    wx: 0,
    wy: 0,
    life: 1,
    active: false,
    speed: 1.5 + Math.random() * 1.0,
    size: 0.7 + Math.random() * 0.75
  }));

  const snow = Array.from({ length: 2800 }, (_, i) => {
    const layer = i % 3;
    return {
      wx: null,
      wy: null,
      z: Math.random(),
      layer,
      sizeMul: (layer === 0 ? 0.56 : layer === 1 ? 0.96 : 1.42) * (0.78 + Math.random() * 0.44),
      speedMul: (layer === 0 ? 0.58 : layer === 1 ? 0.92 : 1.24) * (0.82 + Math.random() * 0.36),
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.8 + Math.random() * 1.15,
      swayAmp: 0.65 + Math.random() * 0.7,
      crystal: layer === 2 && i % 5 === 0
    };
  });

  return { streaks, dust, leaves, rain, splashes, splashCursor: 0, snow };
}

function createSnowFlakeSprite() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.45, 'rgba(232, 244, 255, 0.78)');
    g.addColorStop(1, 'rgba(210, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  return c;
}

export default function VttWeatherGpuOverlay({
  weatherConfig = DEFAULT_WEATHER_CONFIG,
  visible = true,
  pan = { x: 0, y: 0 },
  zoom = 1,
  gridSize = 50,
  mapBounds = { width: 1400, height: 1000 },
  puddleBrushActive = false,
  puddleBrushErase = false,
  puddleBrushRadius = 70,
  cursorWorldPos = null,
  onLightningStrike = null
}) {
  const glCanvasRef = useRef(null);
  const fxCanvasRef = useRef(null);
  const poolsRef = useRef(null);
  const puddleMaskCanvasRef = useRef(null);
  const puddleMaskDirtyRef = useRef(true);
  const lastZonesSignatureRef = useRef('');

  const targetRef = useRef({
    cfg: normalizeWeatherConfig(weatherConfig),
    visible,
    pan,
    zoom,
    gridSize,
    mapBounds,
    puddleBrushActive,
    puddleBrushErase,
    puddleBrushRadius,
    cursorWorldPos,
    onLightningStrike
  });

  useEffect(() => {
    const normalized = normalizeWeatherConfig(weatherConfig);
    const zones = normalized.rain?.puddleZones || [];
    const mapSpan = Math.max(2400, mapBounds?.width || 1400, mapBounds?.height || 1000);
    const sig = `${mapSpan}::` + zones.map((z) => `${z.x},${z.y},${z.r}`).join('|');
    if (sig !== lastZonesSignatureRef.current) {
      lastZonesSignatureRef.current = sig;
      puddleMaskDirtyRef.current = true;
    }

    targetRef.current = {
      cfg: normalized,
      visible,
      pan,
      zoom,
      gridSize,
      mapBounds,
      puddleBrushActive,
      puddleBrushErase,
      puddleBrushRadius,
      cursorWorldPos,
      onLightningStrike
    };
  }, [
    weatherConfig,
    visible,
    pan,
    zoom,
    gridSize,
    mapBounds,
    puddleBrushActive,
    puddleBrushErase,
    puddleBrushRadius,
    cursorWorldPos,
    onLightningStrike
  ]);

  const smoothRef = useRef({
    nightAlpha: 0,
    nightIntensity: 0.55,
    cloudsAlpha: 0,
    cloudSpeed: 10,
    cloudDirDeg: 115,
    cloudDensity: 0.55,
    cloudSize: 1.0,
    cloudSoftness: 0.65,
    cloudScrollX: 0,
    cloudScrollY: 0,
    windAlpha: 0,
    windDirDeg: 115,
    windStrength: 0.55,
    windGusts: 0.45,
    streaksAlpha: 1,
    streaksCount: 0.5,
    streaksLength: 0.55,
    streaksOpacity: 0.45,
    dustAlpha: 1,
    dustCount: 0.45,
    dustSize: 0.45,
    dustColorMode: 0,
    leavesAlpha: 1,
    leavesCount: 0.35,
    leavesSize: 0.5,
    windScrollX: 0,
    windScrollY: 0,
    rainAlpha: 0,
    rainStrength: 0.6,
    rainDropSize: 0.5,
    rainSplashes: 0.55,
    wetGround: 0.5,
    puddles: 0.45,
    rainHaze: 0.4,
    rainLightning: 0.25,
    lightningFlash: 0,
    lightningSubFlicker: 0,
    lightningPosX: 0.5,
    lightningPosY: 0.4,
    lightningCooldown: 3.5,
    snowAlpha: 0,
    snowStrength: 0.5,
    snowCount: 0.55,
    snowSize: 0.5,
    fogAlpha: 0,
    fogDensity: 0.55
  });

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!glCanvas || !fxCanvas) return;
    if (!poolsRef.current) {
      poolsRef.current = createParticlePools();
    }
    const snowSprite = createSnowFlakeSprite();
    if (!puddleMaskCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      puddleMaskCanvasRef.current = c;
      puddleMaskDirtyRef.current = true;
    }

    const gl = glCanvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false
    });
    const ctx2d = fxCanvas.getContext('2d');

    let program = null;
    let posBuffer = null;
    let puddleMaskTex = null;
    let vs = null;
    let fs = null;
    let locs = {};

    if (gl) {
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
      vs = compileShader(gl.VERTEX_SHADER, WEATHER_VERTEX_SHADER);
      fs = compileShader(gl.FRAGMENT_SHADER, WEATHER_FRAGMENT_SHADER);
      if (vs && fs) {
        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          posBuffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          puddleMaskTex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, puddleMaskTex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

          locs = {
            pos: gl.getAttribLocation(program, 'a_position'),
            res: gl.getUniformLocation(program, 'u_resolution'),
            dpr: gl.getUniformLocation(program, 'u_dpr'),
            time: gl.getUniformLocation(program, 'u_time'),
            pan: gl.getUniformLocation(program, 'u_pan'),
            zoom: gl.getUniformLocation(program, 'u_zoom'),
            gridSize: gl.getUniformLocation(program, 'u_gridSize'),
            mapSize: gl.getUniformLocation(program, 'u_mapSize'),
            puddleMaskSpan: gl.getUniformLocation(program, 'u_puddleMaskSpan'),
            nightAlpha: gl.getUniformLocation(program, 'u_nightAlpha'),
            nightIntensity: gl.getUniformLocation(program, 'u_nightIntensity'),
            cloudsAlpha: gl.getUniformLocation(program, 'u_cloudsAlpha'),
            cloudScroll: gl.getUniformLocation(program, 'u_cloudScroll'),
            cloudDensity: gl.getUniformLocation(program, 'u_cloudDensity'),
            cloudSize: gl.getUniformLocation(program, 'u_cloudSize'),
            cloudSoftness: gl.getUniformLocation(program, 'u_cloudSoftness'),
            fogAlpha: gl.getUniformLocation(program, 'u_fogAlpha'),
            fogDensity: gl.getUniformLocation(program, 'u_fogDensity'),
            windScroll: gl.getUniformLocation(program, 'u_windScroll'),
            dustAlpha: gl.getUniformLocation(program, 'u_dustAlpha'),
            dustCount: gl.getUniformLocation(program, 'u_dustCount'),
            dustColorMode: gl.getUniformLocation(program, 'u_dustColorMode'),
            snowAlpha: gl.getUniformLocation(program, 'u_snowAlpha'),
            snowStrength: gl.getUniformLocation(program, 'u_snowStrength'),
            rainAlpha: gl.getUniformLocation(program, 'u_rainAlpha'),
            rainStrength: gl.getUniformLocation(program, 'u_rainStrength'),
            wetGround: gl.getUniformLocation(program, 'u_wetGround'),
            rainHaze: gl.getUniformLocation(program, 'u_rainHaze'),
            puddles: gl.getUniformLocation(program, 'u_puddles'),
            lightningFlash: gl.getUniformLocation(program, 'u_lightningFlash'),
            lightningPos: gl.getUniformLocation(program, 'u_lightningPos'),
            hasPuddleZones: gl.getUniformLocation(program, 'u_hasPuddleZones'),
            puddleBrushActive: gl.getUniformLocation(program, 'u_puddleBrushActive'),
            puddleMaskTex: gl.getUniformLocation(program, 'u_puddleMaskTex')
          };
        } else {
          program = null;
        }
      }
    }

    let rafId = 0;
    const startTs = performance.now();
    let prevTs = startTs;

    const render = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) * 0.001));
      prevTs = now;
      const elapsed = (now - startTs) * 0.001;

      const cur = targetRef.current;
      const cfg = cur.cfg;
      const sm = smoothRef.current;
      const pools = poolsRef.current;

      const toggleFade = 1 - Math.exp(-dt * 2.4);
      const paramLerp = 1 - Math.exp(-dt * 5.5);

      const vis = cur.visible ? 1 : 0;

      sm.nightAlpha = lerp(sm.nightAlpha, vis * (cfg.night.enabled ? 1 : 0), toggleFade);
      sm.nightIntensity = lerp(sm.nightIntensity, cfg.night.intensity, paramLerp);

      const cloudFlow = resolveEffectiveCloudFlow(cfg);
      sm.cloudsAlpha = lerp(sm.cloudsAlpha, vis * (cfg.clouds.enabled ? 1 : 0), toggleFade);
      sm.cloudSpeed = lerp(sm.cloudSpeed, cloudFlow.speedCellsPerMin, paramLerp);
      sm.cloudDirDeg = lerpAngleDeg(sm.cloudDirDeg, cloudFlow.directionDeg, paramLerp);
      sm.cloudDensity = lerp(sm.cloudDensity, cfg.clouds.density, paramLerp);
      sm.cloudSize = lerp(sm.cloudSize, cfg.clouds.size, paramLerp);
      sm.cloudSoftness = lerp(sm.cloudSoftness, cfg.clouds.softness, paramLerp);

      const targetWindDeg = resolveEffectiveWindDirectionDeg(cfg);
      sm.windAlpha = lerp(sm.windAlpha, vis * (cfg.wind.enabled ? 1 : 0), toggleFade);
      sm.windDirDeg = lerpAngleDeg(sm.windDirDeg, targetWindDeg, paramLerp);
      sm.windStrength = lerp(sm.windStrength, cfg.wind.strength, paramLerp);
      sm.windGusts = lerp(sm.windGusts, cfg.wind.gusts, paramLerp);
      sm.streaksAlpha = lerp(sm.streaksAlpha, cfg.wind.streaksEnabled !== false ? 1 : 0, toggleFade);
      sm.streaksCount = lerp(sm.streaksCount, cfg.wind.streaksCount, paramLerp);
      sm.streaksLength = lerp(sm.streaksLength, cfg.wind.streaksLength, paramLerp);
      sm.streaksOpacity = lerp(sm.streaksOpacity, cfg.wind.streaksOpacity, paramLerp);
      sm.dustAlpha = lerp(sm.dustAlpha, cfg.wind.dustEnabled !== false ? 1 : 0, toggleFade);
      sm.dustCount = lerp(sm.dustCount, cfg.wind.dustCount, paramLerp);
      sm.dustSize = lerp(sm.dustSize, cfg.wind.dustSize, paramLerp);
      sm.dustColorMode = lerp(
        sm.dustColorMode,
        cfg.wind.dustColorPreset === 'sand' ? 1 : 0,
        paramLerp
      );
      sm.leavesAlpha = lerp(sm.leavesAlpha, cfg.wind.leavesEnabled !== false ? 1 : 0, toggleFade);
      sm.leavesCount = lerp(sm.leavesCount, cfg.wind.leavesCount, paramLerp);
      sm.leavesSize = lerp(sm.leavesSize, cfg.wind.leavesSize, paramLerp);

      sm.rainAlpha = lerp(sm.rainAlpha, vis * (cfg.rain.enabled ? 1 : 0), toggleFade);
      sm.rainStrength = lerp(sm.rainStrength, cfg.rain.strength, paramLerp);
      sm.rainDropSize = lerp(sm.rainDropSize, cfg.rain.dropSize, paramLerp);
      sm.rainSplashes = lerp(sm.rainSplashes, cfg.rain.splashes, paramLerp);
      sm.wetGround = lerp(sm.wetGround, cfg.rain.wetGround, paramLerp);
      sm.puddles = lerp(sm.puddles, cfg.rain.puddles, paramLerp);
      sm.rainHaze = lerp(sm.rainHaze, cfg.rain.haze, paramLerp);
      sm.rainLightning = lerp(sm.rainLightning, cfg.rain.lightning, paramLerp);

      sm.snowAlpha = lerp(sm.snowAlpha, vis * (cfg.snow.enabled ? 1 : 0), toggleFade);
      sm.snowStrength = lerp(sm.snowStrength, cfg.snow.strength ?? 0.5, paramLerp);
      sm.snowCount = lerp(sm.snowCount, cfg.snow.count, paramLerp);
      sm.snowSize = lerp(sm.snowSize, cfg.snow.size, paramLerp);

      sm.fogAlpha = lerp(sm.fogAlpha, vis * (cfg.fog.enabled ? 1 : 0), toggleFade);
      sm.fogDensity = lerp(sm.fogDensity, cfg.fog.density, paramLerp);

      const gustWave =
        0.5 +
        0.26 * Math.sin(elapsed * 0.55) +
        0.15 * Math.sin(elapsed * 1.35 + 1.4) +
        0.09 * Math.cos(elapsed * 2.35 + 0.6);
      const effectiveGustMul = 1.0 + sm.windGusts * (gustWave - 0.35) * 0.65;
      const windMeanderDeg =
        Math.sin(elapsed * 0.42) * (4 + sm.windGusts * 12) +
        Math.sin(elapsed * 1.05 + 1.3) * (2 + sm.windGusts * 5);
      const windRad = ((sm.windDirDeg + windMeanderDeg) * Math.PI) / 180;
      const windDx = Math.sin(windRad);
      const windDy = -Math.cos(windRad);
      const windShaderSpeed =
        sm.windAlpha *
        (0.12 + sm.windStrength * 0.6 + Math.pow(sm.windStrength, 2.2) * 2.2) *
        effectiveGustMul;
      sm.windScrollX += windDx * windShaderSpeed * dt * 0.14;
      sm.windScrollY += windDy * windShaderSpeed * dt * 0.14;

      const cloudRad = (sm.cloudDirDeg * Math.PI) / 180;
      const cloudCellsPerSec =
        (sm.cloudSpeed / 60) * (cfg.wind.enabled ? Math.min(1.45, effectiveGustMul) : 1);
      sm.cloudScrollX += Math.sin(cloudRad) * cloudCellsPerSec * dt;
      sm.cloudScrollY += -Math.cos(cloudRad) * cloudCellsPerSec * dt;

      const mapW = Math.max(100, cur.mapBounds?.width || 1400);
      const mapH = Math.max(100, cur.mapBounds?.height || 1000);
      const mapSpan = Math.max(2400, mapW, mapH);

      // Зарницы молний сверху сквозь облака (двойная естественная вспышка)
      if (sm.rainAlpha > 0.05 && sm.rainLightning > 0.04 && cur.visible) {
        sm.lightningCooldown -= dt * (0.45 + sm.rainLightning * 1.25);
        if (sm.lightningCooldown <= 0) {
          sm.lightningFlash = 0.72 + 0.28 * sm.rainLightning;
          sm.lightningSubFlicker = 0.16;
          sm.lightningPosX = 0.15 + Math.random() * 0.7;
          sm.lightningPosY = 0.15 + Math.random() * 0.7;
          sm.lightningCooldown = 2.6 + Math.random() * (8.5 - sm.rainLightning * 5.2);
          if (typeof cur.onLightningStrike === 'function') {
            cur.onLightningStrike(sm.rainLightning);
          }
        }
      }
      if (sm.lightningSubFlicker > 0) {
        sm.lightningSubFlicker -= dt;
        if (sm.lightningSubFlicker <= 0) {
          sm.lightningFlash = Math.max(sm.lightningFlash, 0.58 + 0.34 * sm.rainLightning);
        }
      }
      sm.lightningFlash = Math.max(0, sm.lightningFlash - dt * 3.8);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, glCanvas.clientWidth);
      const cssH = Math.max(1, glCanvas.clientHeight);
      const pxW = Math.max(1, Math.floor(cssW * dpr));
      const pxH = Math.max(1, Math.floor(cssH * dpr));

      const puddleZones = cfg.rain.puddleZones || [];
      const anyActiveVisual =
        sm.nightAlpha > 0.002 ||
        sm.cloudsAlpha > 0.002 ||
        sm.windAlpha > 0.002 ||
        sm.rainAlpha > 0.002 ||
        sm.snowAlpha > 0.002 ||
        sm.fogAlpha > 0.002 ||
        sm.lightningFlash > 0.002 ||
        cur.puddleBrushActive;

      if (gl && program) {
        if (puddleMaskDirtyRef.current && puddleMaskCanvasRef.current && puddleMaskTex) {
          paintPuddleZonesMask(puddleMaskCanvasRef.current, puddleZones, mapSpan);
          gl.bindTexture(gl.TEXTURE_2D, puddleMaskTex);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            puddleMaskCanvasRef.current
          );
          puddleMaskDirtyRef.current = false;
        }

        if (glCanvas.width !== pxW || glCanvas.height !== pxH) {
          glCanvas.width = pxW;
          glCanvas.height = pxH;
        }
        gl.viewport(0, 0, pxW, pxH);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        if (anyActiveVisual) {
          gl.useProgram(program);
          gl.enableVertexAttribArray(locs.pos);
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
          gl.vertexAttribPointer(locs.pos, 2, gl.FLOAT, false, 0, 0);

          if (puddleMaskTex) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, puddleMaskTex);
            gl.uniform1i(locs.puddleMaskTex, 0);
          }

          gl.uniform2f(locs.res, pxW, pxH);
          gl.uniform1f(locs.dpr, dpr);
          gl.uniform1f(locs.time, elapsed);
          gl.uniform2f(locs.pan, cur.pan?.x || 0, cur.pan?.y || 0);
          gl.uniform1f(locs.zoom, cur.zoom || 1);
          gl.uniform1f(locs.gridSize, cur.gridSize || 50);
          gl.uniform2f(locs.mapSize, mapW, mapH);
          gl.uniform1f(locs.puddleMaskSpan, mapSpan);

          gl.uniform1f(locs.nightAlpha, sm.nightAlpha);
          gl.uniform1f(locs.nightIntensity, sm.nightIntensity);
          gl.uniform1f(locs.cloudsAlpha, sm.cloudsAlpha);
          gl.uniform2f(locs.cloudScroll, sm.cloudScrollX, sm.cloudScrollY);
          gl.uniform1f(locs.cloudDensity, sm.cloudDensity);
          gl.uniform1f(locs.cloudSize, sm.cloudSize);
          gl.uniform1f(locs.cloudSoftness, sm.cloudSoftness);
          gl.uniform1f(locs.fogAlpha, sm.fogAlpha);
          gl.uniform1f(locs.fogDensity, sm.fogDensity);
          gl.uniform2f(locs.windScroll, sm.windScrollX, sm.windScrollY);
          gl.uniform1f(locs.dustAlpha, sm.windAlpha * sm.dustAlpha);
          gl.uniform1f(locs.dustCount, sm.dustCount);
          gl.uniform1f(locs.dustColorMode, sm.dustColorMode);
          gl.uniform1f(locs.snowAlpha, sm.snowAlpha);
          gl.uniform1f(locs.snowStrength, sm.snowStrength);
          gl.uniform1f(locs.rainAlpha, sm.rainAlpha);
          gl.uniform1f(locs.rainStrength, sm.rainStrength);
          gl.uniform1f(locs.wetGround, sm.wetGround);
          gl.uniform1f(locs.rainHaze, sm.rainHaze);
          gl.uniform1f(locs.puddles, sm.puddles);
          gl.uniform1f(locs.lightningFlash, sm.lightningFlash);
          gl.uniform2f(locs.lightningPos, sm.lightningPosX, sm.lightningPosY);
          gl.uniform1f(locs.hasPuddleZones, puddleZones.length > 0 ? 1.0 : 0.0);
          gl.uniform1f(locs.puddleBrushActive, cur.puddleBrushActive ? 1.0 : 0.0);

          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      if (ctx2d) {
        if (fxCanvas.width !== pxW || fxCanvas.height !== pxH) {
          fxCanvas.width = pxW;
          fxCanvas.height = pxH;
        }
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, cssW, cssH);

        if (anyActiveVisual) {
          const zoom = cur.zoom || 1;
          const panX = cur.pan?.x || 0;
          const panY = cur.pan?.y || 0;

          // Строгая обрезка 2D-эффектов по границе загруженной картинки карты
          ctx2d.save();
          ctx2d.beginPath();
          ctx2d.rect(panX, panY, mapW * zoom, mapH * zoom);
          ctx2d.clip();

          // === A. Органический курсор кисти выделения зоны луж ===
          if (cur.puddleBrushActive && cur.cursorWorldPos) {
            ctx2d.save();
            ctx2d.translate(panX, panY);
            ctx2d.scale(zoom, zoom);

            const brushPts = getOrganicZoneContour(
              cur.cursorWorldPos.x,
              cur.cursorWorldPos.y,
              cur.puddleBrushRadius,
              cur.cursorWorldPos.x * 0.015 + cur.cursorWorldPos.y * 0.011,
              26
            );
            ctx2d.strokeStyle = cur.puddleBrushErase
              ? 'rgba(251, 113, 133, 0.92)'
              : 'rgba(251, 191, 36, 0.95)';
            ctx2d.fillStyle = cur.puddleBrushErase
              ? 'rgba(251, 113, 133, 0.14)'
              : 'rgba(251, 191, 36, 0.14)';
            ctx2d.lineWidth = 2 / zoom;
            ctx2d.setLineDash([6 / zoom, 4 / zoom]);
            traceSmoothClosedPath(ctx2d, brushPts);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.restore();
          }

          const wrapCoord = (val, pad, span) => {
            let r = (val + pad) % span;
            if (r < 0) r += span;
            return r - pad;
          };

          // === B. Плавные шёлковые струи ветра, пыль и листья ===
          if (sm.windAlpha > 0.004) {
            const windBaseSpeed =
              (18 + sm.windStrength * 110 + Math.pow(sm.windStrength, 2.2) * 860) *
              effectiveGustMul;
            const perpX = -windDy;
            const perpY = windDx;
            const baseAngle = Math.atan2(windDy, windDx);

            // 1. Плавные летящие ленты ветра (как живой воздушный поток)
            const streakTargetCount =
              sm.streaksAlpha > 0.004 ? Math.round(sm.streaksCount * 56) : 0;
            if (streakTargetCount > 0 && sm.streaksOpacity > 0.01) {
              const totalLen = 160 + sm.streaksLength * 270 + sm.windStrength * 90;
              const segSteps = 18;
              const ds = totalLen / segSteps;

              for (let i = 0; i < streakTargetCount; i++) {
                const st = pools.streaks[i];
                const step = windBaseSpeed * 0.98 * st.speedMul * dt;
                st.x = wrapCoord(st.x + (windDx * step) / cssW, 0.25, 1.5);
                st.y = wrapCoord(st.y + (windDy * step) / cssH, 0.25, 1.5);

                let px = st.x * cssW;
                let py = st.y * cssH;
                const pts = [{ x: px, y: py }];

                for (let s = 1; s <= segSteps; s++) {
                  const t = s / segSteps;
                  const wavePhase = t * Math.PI * (1.35 * st.waveFreq) - elapsed * 2.1 + st.phase;
                  const gentleWave = Math.sin(wavePhase) * 0.26 * st.waveAmp;
                  const curlT = st.hasCurl ? Math.max(0, (t - 0.68) / 0.32) : 0;
                  const curlAngle =
                    st.hasCurl ? Math.pow(curlT, 1.8) * st.curlDir * st.curlStrength * 1.45 : 0;
                  const theta = baseAngle + gentleWave + curlAngle;
                  px += Math.cos(theta) * ds;
                  py += Math.sin(theta) * ds;
                  pts.push({ x: px, y: py });
                }

                const lastPt = pts[pts.length - 1];
                const op =
                  sm.windAlpha *
                  sm.streaksAlpha *
                  sm.streaksOpacity *
                  (0.18 + 0.34 * sm.windStrength) *
                  Math.min(1.25, effectiveGustMul);
                const grad = ctx2d.createLinearGradient(pts[0].x, pts[0].y, lastPt.x, lastPt.y);
                grad.addColorStop(0, 'rgba(205, 230, 250, 0)');
                grad.addColorStop(0.28, `rgba(220, 240, 255, ${Math.min(0.58, op).toFixed(3)})`);
                grad.addColorStop(0.68, `rgba(225, 244, 255, ${Math.min(0.52, op * 0.88).toFixed(3)})`);
                grad.addColorStop(1, 'rgba(210, 235, 255, 0)');

                ctx2d.lineCap = 'round';
                ctx2d.lineJoin = 'round';

                ctx2d.beginPath();
                ctx2d.moveTo(pts[0].x, pts[0].y);
                for (let k = 1; k < pts.length - 1; k++) {
                  const mx = (pts[k].x + pts[k + 1].x) * 0.5;
                  const my = (pts[k].y + pts[k + 1].y) * 0.5;
                  ctx2d.quadraticCurveTo(pts[k].x, pts[k].y, mx, my);
                }
                ctx2d.lineTo(lastPt.x, lastPt.y);

                ctx2d.strokeStyle = grad;
                ctx2d.lineWidth = st.width;
                ctx2d.stroke();
              }
            }

            // 2. Пыль (включаемая отдельно, обычная или песчаная буря)
            const dustPower = Math.pow(Math.max(0, Math.min(1, sm.dustCount)), 1.25);
            const dustTargetCount =
              sm.dustAlpha > 0.004
                ? Math.min(pools.dust.length, Math.round(dustPower * pools.dust.length))
                : 0;
            if (dustTargetCount > 0) {
              const sandSpeedBoost = 1 + dustPower * (0.45 + sm.windStrength * 0.95);
              const sandStreakFactor = Math.max(0, (dustPower - 0.32) / 0.68);
              const sandMix = sm.dustColorMode;

              for (let i = 0; i < dustTargetCount; i++) {
                const d = pools.dust[i];
                const dSpeed = windBaseSpeed * 0.42 * sandSpeedBoost * d.speedMul * d.depth * dt;
                const swirlPx = Math.sin(elapsed * 1.6 + d.phase) * (14 + dustPower * 18) * dt;
                d.x = wrapCoord(d.x + (windDx * dSpeed + perpX * swirlPx) / cssW, 0.06, 1.12);
                d.y = wrapCoord(d.y + (windDy * dSpeed + perpY * swirlPx) / cssH, 0.06, 1.12);

                const px = d.x * cssW;
                const py = d.y * cssH;
                const r = (1.1 + sm.dustSize * 3.8) * d.depth;
                const dustAlpha = Math.min(
                  0.92,
                  sm.windAlpha *
                    sm.dustAlpha *
                    (0.20 + dustPower * 0.36 + 0.38 * d.depth) *
                    (0.6 + 0.4 * Math.sin(elapsed * 1.9 + d.phase))
                );

                const nr = d.warmth > 0.62 ? 216 : d.warmth > 0.25 ? 196 : 174;
                const ng = d.warmth > 0.62 ? 216 : d.warmth > 0.25 ? 202 : 180;
                const nb = d.warmth > 0.62 ? 208 : d.warmth > 0.25 ? 210 : 188;

                const sr = d.warmth > 0.62 ? 242 : d.warmth > 0.25 ? 226 : 204;
                const sg = d.warmth > 0.62 ? 206 : d.warmth > 0.25 ? 178 : 154;
                const sb = d.warmth > 0.62 ? 140 : d.warmth > 0.25 ? 108 : 86;

                const cr = Math.round(lerp(nr, sr, sandMix));
                const cg = Math.round(lerp(ng, sg, sandMix));
                const cb = Math.round(lerp(nb, sb, sandMix));
                const tint = `${cr}, ${cg}, ${cb}`;

                if (sandStreakFactor > 0.12 && i % 3 === 0) {
                  const sLen = (8 + sm.dustSize * 20) * sandStreakFactor * d.streakLen * (0.5 + sm.windStrength);
                  ctx2d.strokeStyle = `rgba(${tint}, ${(dustAlpha * 0.72).toFixed(3)})`;
                  ctx2d.lineWidth = Math.max(0.8, r * 0.75);
                  ctx2d.beginPath();
                  ctx2d.moveTo(px - windDx * sLen, py - windDy * sLen);
                  ctx2d.lineTo(px, py);
                  ctx2d.stroke();
                } else {
                  ctx2d.fillStyle = `rgba(${tint}, ${dustAlpha.toFixed(3)})`;
                  ctx2d.fillRect(px - r * 0.85, py - r * 0.85, r * 1.7, r * 1.7);
                }
              }
            }

            // 3. Листья (реалистичное плавное кружение, включаемое отдельно)
            const leavesTargetCount =
              sm.leavesAlpha > 0.004 ? Math.round(sm.leavesCount * 88) : 0;
            if (leavesTargetCount > 0) {
              const palette = LEAF_PALETTES[cfg.wind.leavesPreset] || LEAF_PALETTES.autumn;
              for (let i = 0; i < leavesTargetCount; i++) {
                const lf = pools.leaves[i];
                const lSpeed = Math.min(390, windBaseSpeed * 0.34) * lf.depth * dt;
                const swayPx = Math.sin(elapsed * 1.45 + lf.swayPhase) * 24 * dt;
                lf.x = wrapCoord(lf.x + (windDx * lSpeed + perpX * swayPx) / cssW, 0.07, 1.14);
                lf.y = wrapCoord(lf.y + (windDy * lSpeed + perpY * swayPx) / cssH, 0.07, 1.14);

                lf.rot += lf.rotSpeed * (0.38 + sm.windStrength * 0.78) * dt * effectiveGustMul;
                lf.flipPhase += lf.flipSpeed * (0.5 + sm.windStrength * 0.65) * dt;

                const px = lf.x * cssW;
                const py = lf.y * cssH;
                const lSize = (4.8 + sm.leavesSize * 10.2) * lf.depth;
                const flipScale = 0.28 + 0.72 * Math.abs(Math.cos(lf.flipPhase));

                ctx2d.save();
                ctx2d.translate(px, py);
                ctx2d.rotate(lf.rot);
                ctx2d.scale(1, flipScale);
                ctx2d.globalAlpha = sm.windAlpha * sm.leavesAlpha * (0.62 + 0.36 * lf.depth);
                ctx2d.fillStyle = palette[lf.colorIdx % palette.length];

                ctx2d.beginPath();
                if (lf.shape === 0) {
                  ctx2d.moveTo(-lSize, 0);
                  ctx2d.quadraticCurveTo(-lSize * 0.15, -lSize * 0.65, lSize, 0);
                  ctx2d.quadraticCurveTo(-lSize * 0.15, lSize * 0.65, -lSize, 0);
                } else if (lf.shape === 1) {
                  ctx2d.moveTo(-lSize * 0.9, 0);
                  ctx2d.lineTo(-lSize * 0.25, -lSize * 0.55);
                  ctx2d.lineTo(0, -lSize * 0.2);
                  ctx2d.lineTo(lSize * 0.45, -lSize * 0.65);
                  ctx2d.lineTo(lSize, 0);
                  ctx2d.lineTo(lSize * 0.45, lSize * 0.65);
                  ctx2d.lineTo(0, lSize * 0.2);
                  ctx2d.lineTo(-lSize * 0.25, lSize * 0.55);
                  ctx2d.closePath();
                } else {
                  ctx2d.ellipse(0, 0, lSize * 0.9, lSize * 0.46, 0, 0, Math.PI * 2);
                }
                ctx2d.fill();

                ctx2d.strokeStyle = 'rgba(25, 16, 10, 0.35)';
                ctx2d.lineWidth = 0.8;
                ctx2d.beginPath();
                ctx2d.moveTo(-lSize * 0.8, 0);
                ctx2d.lineTo(lSize * 0.75, 0);
                ctx2d.stroke();
                ctx2d.restore();
              }
            }
          }

          // === C. 3D-дождь сверху вниз прямо на карту (проекция камеры + брызги в точке удара) ===
          if (sm.rainAlpha > 0.004) {
            const rainIntensity = Math.max(0, Math.min(1, sm.rainStrength));
            const dropCount = Math.min(
              pools.rain.length,
              Math.round(20 + Math.pow(rainIntensity, 1.05) * (pools.rain.length - 20))
            );

            // Видимый участок карты в мировых координатах
            const viewMinX = Math.max(0, -panX / zoom - 50);
            const viewMaxX = Math.min(mapW, (cssW - panX) / zoom + 50);
            const viewMinY = Math.max(0, -panY / zoom - 50);
            const viewMaxY = Math.min(mapH, (cssH - panY) / zoom + 50);
            const viewW = Math.max(80, viewMaxX - viewMinX);
            const viewH = Math.max(80, viewMaxY - viewMinY);

            const cx = cssW * 0.5;
            const cy = cssH * 0.5;
            const camWX = (cx - panX) / zoom;
            const camWY = (cy - panY) / zoom;
            const camH = 1.46;

            const windPushPx =
              sm.windAlpha > 0.02
                ? (36 + sm.windStrength * 270) * effectiveGustMul
                : 10 + rainIntensity * 14;
            const windShiftWX = (windDx * windPushPx) / zoom;
            const windShiftWY = (windDy * windPushPx) / zoom;

            const fallRate = 1.75 + rainIntensity * 2.35;
            const streakZLen = (0.085 + sm.rainDropSize * 0.145) * (0.72 + rainIntensity * 0.56);
            const baseDropWidth = (0.75 + sm.rainDropSize * 1.4) * (0.78 + rainIntensity * 0.42);
            const splashIntensity = sm.rainSplashes * (0.35 + rainIntensity * 0.65);

            ctx2d.lineCap = 'round';

            for (let i = 0; i < dropCount; i++) {
              const rd = pools.rain[i];
              if (
                rd.wx === null ||
                rd.wy === null ||
                rd.wx < viewMinX - 80 ||
                rd.wx > viewMaxX + 80 ||
                rd.wy < viewMinY - 80 ||
                rd.wy > viewMaxY + 80
              ) {
                rd.wx = viewMinX + Math.random() * viewW;
                rd.wy = viewMinY + Math.random() * viewH;
              }

              rd.z -= fallRate * rd.speedMul * dt;
              if (rd.z <= 0) {
                if (splashIntensity > 0.015 && Math.random() < 0.38 + splashIntensity * 0.62) {
                  const sp = pools.splashes[pools.splashCursor];
                  pools.splashCursor = (pools.splashCursor + 1) % pools.splashes.length;
                  sp.wx = rd.wx;
                  sp.wy = rd.wy;
                  sp.life = 0;
                  sp.active = true;
                }
                rd.wx = viewMinX + Math.random() * viewW;
                rd.wy = viewMinY + Math.random() * viewH;
                rd.z = 0.86 + Math.random() * 0.24;
              }

              const zTip = rd.z;
              const zTail = Math.min(1.16, zTip + streakZLen * rd.lenMul);
              const perspTip = camH / Math.max(0.26, camH - zTip * 0.86);
              const perspTail = camH / Math.max(0.26, camH - zTail * 0.86);

              const wxTip = rd.wx - windShiftWX * zTip;
              const wyTip = rd.wy - windShiftWY * zTip;
              const wxTail = rd.wx - windShiftWX * zTail;
              const wyTail = rd.wy - windShiftWY * zTail;

              const sxTip = cx + (wxTip - camWX) * zoom * perspTip;
              const syTip = cy + (wyTip - camWY) * zoom * perspTip;
              const sxTail = cx + (wxTail - camWX) * zoom * perspTail;
              const syTail = cy + (wyTail - camWY) * zoom * perspTail;

              const entryFade = Math.min(1, (1.14 - zTip) * 4.2);
              const groundFocus = 0.6 + (1 - Math.min(1, zTip)) * 0.4;
              const flashBoost = 1 + sm.lightningFlash * 0.35;
              const a = Math.min(
                0.96,
                sm.rainAlpha * rd.alphaMul * entryFade * groundFocus * (0.28 + rainIntensity * 0.66) * flashBoost
              );

              const grad = ctx2d.createLinearGradient(sxTail, syTail, sxTip, syTip);
              grad.addColorStop(0, 'rgba(186, 218, 255, 0)');
              grad.addColorStop(0.62, `rgba(216, 238, 255, ${(a * 0.56).toFixed(3)})`);
              grad.addColorStop(1, `rgba(244, 250, 255, ${a.toFixed(3)})`);

              ctx2d.strokeStyle = grad;
              ctx2d.lineWidth =
                baseDropWidth * perspTip * (rd.layer === 2 ? 1.12 : rd.layer === 1 ? 0.9 : 0.7);
              ctx2d.beginPath();
              ctx2d.moveTo(sxTail, syTail);
              ctx2d.lineTo(sxTip, syTip);
              ctx2d.stroke();
            }

            // Брызги и водные кольца в точке падения капель на поверхность карты
            if (splashIntensity > 0.01) {
              ctx2d.save();
              ctx2d.translate(panX, panY);
              ctx2d.scale(zoom, zoom);

              for (let i = 0; i < pools.splashes.length; i++) {
                const sp = pools.splashes[i];
                if (!sp.active) continue;
                sp.life += dt * sp.speed * (0.85 + rainIntensity * 0.85);
                if (sp.life >= 1) {
                  sp.active = false;
                  continue;
                }
                const fade =
                  (1 - sp.life) *
                  Math.sin(sp.life * Math.PI) *
                  sm.rainAlpha *
                  (0.32 + splashIntensity * 0.62);
                const radius = (1.5 + sp.life * (5.6 + sm.rainDropSize * 7.6)) * sp.size;

                ctx2d.strokeStyle = `rgba(220, 242, 255, ${fade.toFixed(3)})`;
                ctx2d.lineWidth = 0.95;
                ctx2d.beginPath();
                ctx2d.arc(sp.wx, sp.wy, radius, 0, Math.PI * 2);
                ctx2d.stroke();

                if (sp.life < 0.4) {
                  const popR = radius * 0.5;
                  ctx2d.fillStyle = `rgba(242, 250, 255, ${(fade * 0.9).toFixed(3)})`;
                  ctx2d.beginPath();
                  ctx2d.arc(sp.wx - popR, sp.wy - popR * 0.35, 0.9, 0, Math.PI * 2);
                  ctx2d.arc(sp.wx + popR, sp.wy - popR * 0.35, 0.9, 0, Math.PI * 2);
                  ctx2d.fill();
                }
              }
              ctx2d.restore();
            }
          }

          // === D. 3D-снег (падает в перспективе сверху вниз прямо на карту) ===
          if (sm.snowAlpha > 0.004) {
            const snowStr = Math.max(0, Math.min(1, sm.snowStrength));
            const strengthFactor = 0.008 + Math.pow(snowStr, 0.85) * 0.992;
            const countBase = 450 + sm.snowCount * 2350;
            const flakeCount = Math.min(
              pools.snow.length,
              Math.max(4, Math.round(countBase * strengthFactor))
            );

            const viewMinX = Math.max(0, -panX / zoom - 60);
            const viewMaxX = Math.min(mapW, (cssW - panX) / zoom + 60);
            const viewMinY = Math.max(0, -panY / zoom - 60);
            const viewMaxY = Math.min(mapH, (cssH - panY) / zoom + 60);
            const viewW = Math.max(80, viewMaxX - viewMinX);
            const viewH = Math.max(80, viewMaxY - viewMinY);

            const cx = cssW * 0.5;
            const cy = cssH * 0.5;
            const camWX = (cx - panX) / zoom;
            const camWY = (cy - panY) / zoom;
            const camH = 1.5;

            const windSnowPushPx =
              sm.windAlpha > 0.02
                ? (28 + sm.windStrength * 260) * effectiveGustMul
                : 8 + snowStr * 14;
            const windShiftWX = (windDx * windSnowPushPx) / zoom;
            const windShiftWY = (windDy * windSnowPushPx) / zoom;
            const flutterSpanWX = (18 + snowStr * 24) / zoom;

            const fallRateZ = (0.14 + snowStr * 0.24 + sm.snowSize * 0.05) *
              (sm.windAlpha > 0.02 ? 1 + sm.windStrength * 0.35 : 1);

            for (let i = 0; i < flakeCount; i++) {
              const sf = pools.snow[i];
              if (
                sf.wx === null ||
                sf.wy === null ||
                sf.wx < viewMinX - 90 ||
                sf.wx > viewMaxX + 90 ||
                sf.wy < viewMinY - 90 ||
                sf.wy > viewMaxY + 90
              ) {
                sf.wx = viewMinX + Math.random() * viewW;
                sf.wy = viewMinY + Math.random() * viewH;
              }

              sf.z -= fallRateZ * sf.speedMul * dt;
              if (sf.z <= 0) {
                sf.wx = viewMinX + Math.random() * viewW;
                sf.wy = viewMinY + Math.random() * viewH;
                sf.z = 0.88 + Math.random() * 0.2;
              }

              const z = sf.z;
              const persp = camH / Math.max(0.28, camH - z * 0.82);

              // Плавное воздушное кружение снежинки в полёте, затухающее при касании карты
              const airLift = Math.sin(Math.min(1, z) * Math.PI);
              const tWave = elapsed * sf.swayFreq + sf.swayPhase;
              const flutterX = Math.sin(tWave) * flutterSpanWX * sf.swayAmp * airLift;
              const flutterY = Math.cos(tWave * 0.83 + 1.1) * flutterSpanWX * 0.65 * sf.swayAmp * airLift;

              const wxAtZ = sf.wx - windShiftWX * z + flutterX;
              const wyAtZ = sf.wy - windShiftWY * z + flutterY;

              const sx = cx + (wxAtZ - camWX) * zoom * persp;
              const sy = cy + (wyAtZ - camWY) * zoom * persp;

              // Пропускаем снежинки, ушедшие далеко за пределы экрана
              if (sx < -24 || sx > cssW + 24 || sy < -24 || sy > cssH + 24) {
                continue;
              }

              const r =
                (0.9 + sm.snowSize * 2.25) *
                sf.sizeMul *
                (0.76 + snowStr * 0.26) *
                (0.85 + (persp - 1) * 0.45);

              const entryFade = Math.min(1, (1.08 - z) * 4.2);
              const landFade = Math.min(1, z * 5.2);
              const a = Math.min(
                0.98,
                sm.snowAlpha *
                  entryFade *
                  landFade *
                  (0.38 + snowStr * 0.62) *
                  (sf.layer === 0 ? 0.66 : sf.layer === 1 ? 0.86 : 1.0)
              );

              if (a <= 0.01) continue;

              if (sf.crystal && r > 2.3) {
                ctx2d.save();
                ctx2d.translate(sx, sy);
                ctx2d.rotate(elapsed * 0.45 + sf.swayPhase);
                ctx2d.strokeStyle = `rgba(238, 247, 255, ${(a * 0.92).toFixed(3)})`;
                ctx2d.lineWidth = 0.95;
                for (let arm = 0; arm < 3; arm++) {
                  const ang = (arm * Math.PI) / 3;
                  const ax = Math.cos(ang) * r;
                  const ay = Math.sin(ang) * r;
                  ctx2d.beginPath();
                  ctx2d.moveTo(-ax, -ay);
                  ctx2d.lineTo(ax, ay);
                  ctx2d.stroke();
                }
                ctx2d.restore();
              } else {
                ctx2d.globalAlpha = a;
                ctx2d.drawImage(snowSprite, sx - r, sy - r, r * 2, r * 2);
              }
            }
            ctx2d.globalAlpha = 1;
          }

          ctx2d.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      if (gl) {
        if (puddleMaskTex) gl.deleteTexture(puddleMaskTex);
        if (posBuffer) gl.deleteBuffer(posBuffer);
        if (program) gl.deleteProgram(program);
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <canvas
        ref={fxCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
}

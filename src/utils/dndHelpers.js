// Форматирование модификатора со знаком
export const formatMod = (mod) => (mod >= 0 ? `+${mod}` : `${mod}`);

// Расчет модификатора характеристики
export const getModifier = (score) => Math.floor(((Number(score) || 10) - 10) / 2);

// Бонус мастерства по уровню (1-20)
export const getProficiencyBonus = (level) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  return Math.ceil(lvl / 4) + 1;
};

// Генератор коротких кодов комнат и кампаний
export const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

// Сжатие изображения на клиенте в DataURL для безопасного хранения в Firestore
export const compressImageFile = (file, maxDim = 256, quality = 0.78, preserveAlpha = false) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(
          preserveAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality)
        );
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

// Парсер и бросок формулы кубиков (напр. "1d20+5", "2d6+3", "1d8+3+1d6")
export const rollDiceFormula = (formulaStr) => {
  const clean = String(formulaStr).replace(/\s+/g, '').toLowerCase();
  const normalized = clean.startsWith('+') || clean.startsWith('-') ? clean : `+${clean}`;
  const tokens = normalized.match(/[+-](?:(?:\d+)?d\d+|\d+)/g);
  if (!tokens || tokens.join('') !== normalized) return null;

  const rolls = [];
  let sum = 0;
  let modifier = 0;
  let totalCount = 0;
  let lastSides = 0;
  let diceTermsCount = 0;

  for (const token of tokens) {
    const sign = token[0] === '-' ? -1 : 1;
    const body = token.slice(1);
    const dIdx = body.indexOf('d');
    if (dIdx !== -1) {
      diceTermsCount += 1;
      const count = Math.min(50, Math.max(1, parseInt(body.slice(0, dIdx) || '1', 10)));
      const sides = Math.min(1000, Math.max(2, parseInt(body.slice(dIdx + 1), 10)));
      totalCount += count;
      lastSides = sides;
      for (let i = 0; i < count; i++) {
        const r = Math.floor(Math.random() * sides) + 1;
        rolls.push(sign * r);
        sum += sign * r;
      }
    } else {
      modifier += sign * parseInt(body, 10);
    }
  }

  if (diceTermsCount === 0) return null;

  return {
    formula: clean,
    count: totalCount,
    sides: diceTermsCount === 1 ? lastSides : 0,
    rolls,
    modifier,
    total: sum + modifier
  };
};

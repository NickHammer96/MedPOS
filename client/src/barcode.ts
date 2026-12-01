/**
 * Mã vạch Code 128 (máy quét nào cũng đọc được), tự viết – không cần thư viện.
 * Chuỗi toàn số dài thì dùng bộ C (2 số / 1 ký tự) để mã ngắn hơn, vừa tem nhỏ.
 */

// Độ rộng vạch/khoảng trắng của 107 ký hiệu Code 128 (0..105 + Stop)
const PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const START_B = 104, START_C = 105, CODE_B = 100, CODE_C = 99, STOP = 106;

/** Chỉ nhận ký tự ASCII in được (Code 128 bộ B) */
export const canEncode = (text: string) => text.length > 0 && /^[\x20-\x7e]+$/.test(text);

/** Dãy giá trị ký hiệu (gồm Start, dữ liệu, số kiểm tra; chưa gồm Stop) */
export function code128Values(text: string): number[] {
  if (!canEncode(text)) throw new Error('Mã vạch chỉ gồm chữ không dấu, số và ký hiệu thông thường');
  const vals: number[] = [];
  // Phần số ở đầu (chẵn, ≥ 4 chữ số) → bộ C; còn lại bộ B, đoạn số dài ở giữa/cuối cũng chuyển sang C
  let i = 0;
  let set: 'B' | 'C';
  const digitsFrom = (k: number) => {
    let n = 0;
    while (k + n < text.length && text[k + n] >= '0' && text[k + n] <= '9') n++;
    return n;
  };
  const lead = digitsFrom(0);
  if (lead >= 4 && (lead === text.length || lead >= 4)) {
    set = 'C';
    vals.push(START_C);
  } else {
    set = 'B';
    vals.push(START_B);
  }
  while (i < text.length) {
    const run = digitsFrom(i);
    if (set === 'B' && (run >= 6 || (run >= 4 && i + run === text.length))) {
      // Chuyển sang C cho đoạn số; số lẻ thì để 1 chữ số đầu ở bộ B
      if (run % 2 === 1) {
        vals.push(text.charCodeAt(i) - 32);
        i++;
      }
      vals.push(CODE_C);
      set = 'C';
    }
    if (set === 'C') {
      if (digitsFrom(i) >= 2) {
        vals.push(Number(text.slice(i, i + 2)));
        i += 2;
        continue;
      }
      vals.push(CODE_B);
      set = 'B';
    }
    vals.push(text.charCodeAt(i) - 32);
    i++;
  }
  let sum = vals[0];
  for (let k = 1; k < vals.length; k++) sum += vals[k] * k;
  vals.push(sum % 103);
  return vals;
}

/** Chuỗi mô-đun '1' (vạch) / '0' (trắng), chưa gồm vùng trắng 2 bên */
export function code128Modules(text: string): string {
  let out = '';
  for (const v of [...code128Values(text), STOP]) {
    const p = PATTERNS[v];
    for (let k = 0; k < p.length; k++) out += (k % 2 === 0 ? '1' : '0').repeat(Number(p[k]));
  }
  return out;
}

/**
 * SVG mã vạch, kích thước tính bằng mm (để máy in tem in đúng cỡ).
 * Độ rộng mỗi vạch làm tròn theo điểm in 203 dpi (0,125 mm) cho máy quét dễ đọc.
 */
export function barcodeSvg(text: string, maxWidthMm: number, heightMm: number): string {
  const mods = code128Modules(text);
  const dot = 0.125;
  // Vùng trắng 2 bên: chuẩn 10 mô-đun; tem nhỏ thì bớt còn 6 để vạch đủ dày (≥ 2 điểm in), máy quét đọc dễ hơn
  let quiet = 10;
  if (Math.floor(maxWidthMm / (mods.length + 20) / dot) < 2 && Math.floor(maxWidthMm / (mods.length + 12) / dot) >= 2) quiet = 6;
  const total = mods.length + quiet * 2;
  const module = Math.max(dot, Math.floor(maxWidthMm / total / dot) * dot);
  const w = total * module;
  let rects = '';
  let x = quiet;
  for (let k = 0; k < mods.length; ) {
    if (mods[k] === '1') {
      let n = 1;
      while (mods[k + n] === '1') n++;
      rects += `<rect x="${(x * module).toFixed(3)}" y="0" width="${(n * module).toFixed(3)}" height="${heightMm}"/>`;
      x += n;
      k += n;
    } else {
      x++;
      k++;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(3)}mm" height="${heightMm}mm" viewBox="0 0 ${w.toFixed(3)} ${heightMm}" shape-rendering="crispEdges">${rects}</svg>`;
}

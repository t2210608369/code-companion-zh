// Original vector backdrop for the timing exercise. The same seed keeps the
// ripples, pine trees and mountain edges in place when the user changes a value.
export function valley() {
  let seed = 2347;
  const random = () => ((seed = (16807 * seed) % 2147483647) - 1) / 2147483646;
  const ridge = (points, depth = 4) => {
    let ps = points;
    for (let n = 0; n < depth; n++) {
      const next = [];
      for (let i = 0; i < ps.length - 1; i++) {
        const [x, y] = ps[i],
          [a, b] = ps[i + 1];
        next.push(
          [x, y],
          [
            Math.round((x + a) / 2),
            Math.round((y + b) / 2 + (random() - 0.5) * Math.sqrt(a - x) * 1.7),
          ],
        );
      }
      ps = [...next, ps.at(-1)];
    }
    return 'M' + ps.map((v) => v.join(' ')).join(' L');
  };
  let pines = '',
    light = '',
    clouds = '';
  for (let i = 0; i < 125; i++) {
    const x = Math.floor(random() * 1100),
      d = Math.abs(x - 710);
    const y = 206 + Math.floor(random() * 103);
    const warm = Math.abs(x - 743) < (y - 192) * 1.43;
    light +=
      '<path d="M' +
      x +
      ' ' +
      y +
      'h' +
      Math.floor(5 + random() * 85) +
      '" stroke="' +
      (warm ? '#ffe7ac' : '#e39aac') +
      '" opacity="' +
      (random() * 0.32 + 0.1).toFixed(2) +
      '" stroke-width="' +
      (random() * 2 + 0.7).toFixed(1) +
      '"/>';
  }
  for (let i = 0; i < 105; i++) {
    const x = Math.round(744 + (random() - 0.5) * (35 + i * 2.1)),
      y = Math.round(197 + random() * 113);
    light +=
      '<path d="M' +
      x +
      ' ' +
      y +
      'h' +
      Math.floor(3 + random() * 52) +
      '" stroke="#fff1b3" opacity="' +
      (0.23 + random() * 0.67).toFixed(2) +
      '" stroke-width="' +
      (random() * 2 + 0.7).toFixed(1) +
      '"/>';
  }
  for (let i = 0; i < 420; i++) {
    const x = i < 280 ? random() * 452 : 991 + random() * 209;
    const base = x < 500 ? 113 + 0.33 * x : 285 - 0.61 * (x - 990);
    const h = 6 + random() * Math.max(14, x < 500 ? (480 - x) * 0.19 : (x - 940) * 0.36);
    pines +=
      '<use href="#tree" transform="translate(' +
      x.toFixed(1) +
      ' ' +
      (base + 4).toFixed(1) +
      ') scale(' +
      (h / 100).toFixed(2) +
      ')" />';
  }
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(random() * 1150),
      y = Math.floor(random() * 140),
      w = Math.floor(12 + random() * 150);
    clouds +=
      '<path d="M' +
      x +
      ' ' +
      y +
      'q' +
      Math.round(w * 0.54) +
      ' -6 ' +
      w +
      ' -3Z" fill="#ffe2b1" opacity=".21"/>';
  }
  return `<svg class="valley" aria-hidden="true" viewBox="0 0 1200 310" preserveAspectRatio="xMidYMid slice">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7169b0"/><stop offset=".33" stop-color="#dd879a"/><stop offset=".58" stop-color="#ffc08a"/><stop offset=".68" stop-color="#fc9776"/></linearGradient>
 <linearGradient id="lake" x2="0" y2="1"><stop stop-color="#f9a48c"/><stop offset="1" stop-color="#5b65ac"/></linearGradient>
 <radialGradient id="sun"><stop stop-color="#fffed2"/><stop offset=".32" stop-color="#ffd57c" stop-opacity=".86"/><stop offset="1" stop-color="#ff964b" stop-opacity="0"/></radialGradient>
 <path id="tree" d="M-3 5v-18L-19-9l10-16-8 2 10-18-8 4 10-22-6 3 7-16-4 2L0-100l7 32-3-1 8 19-6-2 10 17-8-3 10 17-7-2 9 16-17-6V5z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0H1200V310H0Z"/>
 <ellipse cx="745" cy="130" rx="330" ry="221" fill="url(#sun)"/>${clouds}
 <circle cx="745" cy="133" r="50" fill="#fff6c5"/>
 <path d="${ridge([
   [0, 128],
   [180, 49],
   [290, 83],
   [410, 115],
   [543, 89],
   [650, 151],
   [704, 154],
   [780, 174],
   [850, 131],
   [956, 87],
   [1005, 105],
   [1200, 33],
 ])}V210H0Z" fill="#bc6b83" opacity=".65"/>
 <path d="${ridge([
   [0, 45],
   [190, 90],
   [261, 77],
   [355, 155],
   [468, 134],
   [511, 105],
   [554, 139],
   [697, 181],
   [789, 184],
   [891, 133],
   [942, 148],
   [1096, 43],
   [1200, 19],
 ])}V210H0Z" fill="#785486"/>
 <path d="${ridge([
   [0, 13],
   [82, 30],
   [176, 98],
   [270, 87],
   [425, 157],
   [513, 160],
   [620, 190],
   [817, 190],
   [927, 162],
   [966, 147],
   [1077, 131],
   [1150, 66],
   [1200, 90],
 ])}V213H0Z" fill="#514674"/>
 <path d="M0 195H1200V310H0Z" fill="url(#lake)"/>${light}
 <path d="${ridge([
   [0, 0],
   [135, 31],
   [266, 141],
   [390, 164],
   [526, 182],
   [627, 212],
 ])}L466 231 285 262 0 266Z" fill="#3e4169"/>
 <path d="${ridge([
   [842, 218],
   [953, 187],
   [1038, 163],
   [1136, 96],
   [1200, 77],
 ])}V264L1034 244Z" fill="#303158"/>
 <g fill="#171e3d"><path d="M0 112 454 260 550 290 595 310H0ZM970 310 996 274 1200 147V310Z"/>${pines}</g>
 <g stroke="#322848" fill="none" stroke-linecap="round" stroke-width="2.6"><path d="M854 70q10-1 16 6 5-10 17-11"/><path d="M892 42q7 0 11 5 5-7 12-8"/><path d="M822 55q7 1 10 5 4-7 9-7"/></g>
 </svg>`;
}

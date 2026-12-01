// ==========================================
// МОДУЛЬ ВІЗУАЛЬНОЇ ГЕНЕРАЦІЇ СКЕЛЕТА (SVG)
// ==========================================

// ------------------------------------------
// 1. ГОЛОВА (1..6)
// ------------------------------------------
const HEAD_RENDERERS = {
  // 1: Людина — класичний череп, рівні зуби
  1: () => `
    <path class="bone-shape" d="M -18,-6 C -18,-20 18,-20 18,-6 C 18,3 13,7 10,10 L 10,18 L -10,18 L -10,10 C -13,7 -18,3 -18,-6 Z" />
    <ellipse cx="-6.5" cy="-3" rx="4.2" ry="4.8" fill="#16181e" />
    <ellipse cx="6.5" cy="-3" rx="4.2" ry="4.8" fill="#16181e" />
    <polygon points="0,2 -2.2,6.5 2.2,6.5" fill="#16181e" />
    <line x1="-6" y1="13" x2="6" y2="13" stroke="#16181e" stroke-width="1.5" />
    <line x1="-3" y1="11" x2="-3" y2="16" stroke="#16181e" stroke-width="1.2" />
    <line x1="0" y1="11" x2="0" y2="16" stroke="#16181e" stroke-width="1.2" />
    <line x1="3" y1="11" x2="3" y2="16" stroke="#16181e" stroke-width="1.2" />
  `,

  // 2: Звір (Жуйний) — бокові вигнуті роги, витягнута морда, пласкі зуби без ікол
  2: () => `
    <path class="bone-shape" d="M -16,-10 C -26,-14 -28,-24 -20,-28 C -23,-21 -20,-16 -14,-14 Z" />
    <path class="bone-shape" d="M 16,-10 C 26,-14 28,-24 20,-28 C 23,-21 20,-16 14,-14 Z" />
    <path class="bone-shape" d="M -16,-7 C -16,-19 16,-19 16,-7 C 16,2 11,8 8,19 L -8,19 C -11,8 -16,2 -16,-7 Z" />
    <ellipse cx="-7.5" cy="-3" rx="3.8" ry="4.5" fill="#16181e" />
    <ellipse cx="7.5" cy="-3" rx="3.8" ry="4.5" fill="#16181e" />
    <circle cx="-2.5" cy="8" r="1.5" fill="#16181e" />
    <circle cx="2.5" cy="8" r="1.5" fill="#16181e" />
    <line x1="-5" y1="15" x2="5" y2="15" stroke="#16181e" stroke-width="1.5" />
    <line x1="-2.5" y1="13" x2="-2.5" y2="17" stroke="#16181e" stroke-width="1.1" />
    <line x1="2.5" y1="13" x2="2.5" y2="17" stroke="#16181e" stroke-width="1.1" />
  `,

  // 3: Звір (Хижак) — кутасті вилиці, глибокі очниці, 4 довгі ікла
  3: () => `
    <path class="bone-shape" d="M -19,-5 C -19,-19 19,-19 19,-5 C 19,2 14,6 11,13 L -11,13 C -14,6 -19,2 -19,-5 Z" />
    <polygon points="-10,-4 -3,-6 -4,1 -10,0" fill="#16181e" />
    <polygon points="10,-4 3,-6 4,1 10,0" fill="#16181e" />
    <polygon points="0,3 -3,8 3,8" fill="#16181e" />
    <polygon class="bone-shape" points="-9,12 -5,12 -7,22" />
    <polygon class="bone-shape" points="9,12 5,12 7,22" />
    <polygon class="bone-shape" points="-3,12 -1,12 -2,17" />
    <polygon class="bone-shape" points="3,12 1,12 2,17" />
  `,

  // 4: Звір (Рептилія) — трикутний череп, широка зубаста паща, вертикальні зіниці, гребінь
  4: () => `
    <polygon class="bone-shape" points="-3,-17 0,-26 3,-17" />
    <path class="bone-shape" d="M -22,2 C -20,-17 20,-17 22,2 L 18,16 L -18,16 Z" />
    <ellipse cx="-8" cy="-4" rx="4.5" ry="4" fill="#16181e" />
    <ellipse cx="8" cy="-4" rx="4.5" ry="4" fill="#16181e" />
    <rect x="-8.7" y="-7" width="1.4" height="6" rx="0.7" fill="#d97706" />
    <rect x="7.3" y="-7" width="1.4" height="6" rx="0.7" fill="#d97706" />
    <path d="M -17,9 Q 0,13 17,9" stroke="#16181e" stroke-width="2" fill="none" />
    <polyline points="-15,9 -13,13 -11,9 -9,13 -7,9 -5,13 -3,9 -1,13 1,9 3,13 5,9 7,13 9,9 11,13 13,9 15,13"
              fill="none" stroke="#16181e" stroke-width="1.2" />
  `,

  // 5: Звір (Птах) — пір'яний чубчик, обтічний череп БЕЗ зубів, двостулковий дзьоб
  // <line x1="-5" y1="8" x2="5" y2="8" stroke="#16181e" stroke-width="1.2" />
  5: () => `
    <path class="bone-shape" d="M -4,-16 L -9,-26 L -1,-18 L 0,-28 L 3,-18 L 9,-25 L 5,-16 Z" />
    <path class="bone-shape" d="M -15,-5 C -15,-18 15,-18 15,-5 C 15,3 10,8 0,10 C -10,8 -15,3 -15,-5 Z" />
    <circle cx="-6.5" cy="-4" r="4.5" fill="#16181e" />
    <circle cx="6.5" cy="-4" r="4.5" fill="#16181e" />
    <polygon class="bone-shape" points="-4,10 4,10 0,18" />
    <polygon class="bone-shape" points="-6,1 6,1 0,14" />
    
    
  `,

  // 6: Демон — високі закручені роги, кутастий череп, багряне третє око
  6: () => `
    <path class="bone-shape" d="M -14,-13 C -22,-22 -20,-34 -11,-38 C -15,-30 -14,-22 -9,-16 Z" />
    <path class="bone-shape" d="M 14,-13 C 22,-22 20,-34 11,-38 C 15,-30 14,-22 9,-16 Z" />
    <polygon class="bone-shape" points="-17,-10 0,-18 17,-10 19,2 10,17 -10,17 -19,2" />
    <polygon points="0,-15 -2.2,-10 0,-5 2.2,-10" fill="#ef4444" />
    <polygon points="-10,-4 -3,-2 -4,2 -10,1" fill="#16181e" />
    <polygon points="10,-4 3,-2 4,2 10,1" fill="#16181e" />
    <polygon class="bone-shape" points="-7,14 -4,14 -5.5,20" />
    <polygon class="bone-shape" points="7,14 4,14 5.5,20" />
  `
};

// ------------------------------------------
// 2. ШИЯ (1..6)
// ------------------------------------------
const NECK_RENDERERS = {
  1: (w, h) => `<rect class="bone-shape" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" />`,
  2: (w, h) => `
    <rect class="bone-shape" x="${-w * 0.6}" y="${-h / 2}" width="${w * 1.2}" height="${h}" rx="4" />
    <line x1="${-w * 0.6}" y1="${-h * 0.15}" x2="${w * 0.6}" y2="${-h * 0.15}" stroke="#16181e" stroke-width="1.3" />
    <line x1="${-w * 0.6}" y1="${h * 0.15}" x2="${w * 0.6}" y2="${h * 0.15}" stroke="#16181e" stroke-width="1.3" />
  `,
  3: (w, h) => `
    <rect class="bone-shape" x="${-w * 0.55}" y="${-h / 2}" width="${w * 1.1}" height="${h}" rx="3" />
    <polygon class="bone-shape" points="${-w * 0.55},-3 ${-w * 0.95},0 ${-w * 0.55},3" />
    <polygon class="bone-shape" points="${w * 0.55},-3 ${w * 0.95},0 ${w * 0.55},3" />
  `,
  4: (w, h) => `
    <rect class="bone-shape" x="${-w * 0.45}" y="${-h / 2}" width="${w * 0.9}" height="${h}" rx="3" />
    <polygon class="bone-shape" points="-2,${-h * 0.25} 0,${-h * 0.45} 2,${-h * 0.25}" />
    <polygon class="bone-shape" points="-2,${h * 0.25} 0,${h * 0.05} 2,${h * 0.25}" />
  `,
  5: (w, h) => `
    <rect class="bone-shape" x="${-w * 0.36}" y="${-h / 2}" width="${w * 0.72}" height="${h}" rx="3" />
    <circle cx="0" cy="${-h * 0.18}" r="${w * 0.42}" class="bone-shape" />
    <circle cx="0" cy="${h * 0.18}" r="${w * 0.42}" class="bone-shape" />
  `,
  6: (w, h) => `
    <polygon class="bone-shape" points="${-w * 0.6},${-h / 2} ${w * 0.6},${-h / 2} ${w * 0.45},${h / 2} ${-w * 0.45},${h / 2}" />
    <line x1="0" y1="${-h * 0.35}" x2="0" y2="${h * 0.35}" stroke="#ef4444" stroke-width="1.5" />
  `
};

// ------------------------------------------
// 3. ТОРС (1..6)
// ------------------------------------------
const TORSO_RENDERERS = {
  // 1: Людина — симетричні округлі ребра
  1: ({ halfW, halfH, len, wid }) => {
    const spineW = Math.max(8, 14 * wid);
    const ribH = Math.max(5, 9 * len);
    return `
      <rect class="bone-shape" x="${-spineW / 2}" y="${-halfH}" width="${spineW}" height="${halfH * 2}" rx="4" />
      <rect class="bone-shape" x="${-halfW}" y="${-26 * len}" width="${halfW * 2}" height="${ribH}" rx="4" />
      <rect class="bone-shape" x="${-25 * wid}" y="${-12 * len}" width="${50 * wid}" height="${ribH}" rx="4" />
      <rect class="bone-shape" x="${-20 * wid}" y="${2 * len}" width="${40 * wid}" height="${ribH}" rx="4" />
    `;
  },

  // 2: Звір (Жуйний) — потужний загривок, широка бочкоподібна грудна клітка
  2: ({ halfW, halfH, len, wid }) => {
    const spineW = Math.max(10, 16 * wid);
    const ribH = Math.max(6, 10 * len);
    return `
      <rect class="bone-shape" x="${-spineW / 2}" y="${-halfH}" width="${spineW}" height="${halfH * 2}" rx="4" />
      <rect class="bone-shape" x="${-halfW * 0.78}" y="${-halfH - 3}" width="${halfW * 1.56}" height="7" rx="3" />
      <rect class="bone-shape" x="${-halfW * 1.06}" y="${-24 * len}" width="${halfW * 2.12}" height="${ribH}" rx="5" />
      <rect class="bone-shape" x="${-halfW * 1.02}" y="${-10 * len}" width="${halfW * 2.04}" height="${ribH}" rx="5" />
      <rect class="bone-shape" x="${-halfW * 0.88}" y="${4 * len}" width="${halfW * 1.76}" height="${ribH}" rx="5" />
    `;
  },

  // 3: Звір (Хижак) — підтягнута клітка з гострими кінцями ребер
  3: ({ halfW, halfH, len, wid }) => {
    const spineW = Math.max(8, 13 * wid);
    const ribH = Math.max(5, 8 * len);
    return `
      <rect class="bone-shape" x="${-spineW / 2}" y="${-halfH}" width="${spineW}" height="${halfH * 2}" rx="3" />
      <polygon class="bone-shape" points="${-halfW - 5},${-22 * len} ${-halfW},${-26 * len} ${halfW},${-26 * len} ${halfW + 5},${-22 * len} ${halfW},${-26 * len + ribH} ${-halfW},${-26 * len + ribH}" />
      <polygon class="bone-shape" points="${-halfW * 0.92 - 4},${-8 * len} ${-halfW * 0.92},${-12 * len} ${halfW * 0.92},${-12 * len} ${halfW * 0.92 + 4},${-8 * len} ${halfW * 0.92},${-12 * len + ribH} ${-halfW * 0.92},${-12 * len + ribH}" />
      <rect class="bone-shape" x="${-18 * wid}" y="${3 * len}" width="${36 * wid}" height="${ribH * 0.9}" rx="3" />
    `;
  },

  // 4: Звір (Рептилія) — витягнутий вузький торс із центральними спинними шипами
  4: ({ halfW, halfH, len, wid }) => {
    const spineW = Math.max(9, 14 * wid);
    const ribH = Math.max(5, 8 * len);
    return `
      <rect class="bone-shape" x="${-spineW / 2}" y="${-halfH}" width="${spineW}" height="${halfH * 2}" rx="3" />
      <rect class="bone-shape" x="${-halfW * 0.85}" y="${-25 * len}" width="${halfW * 1.7}" height="${ribH}" rx="3" />
      <rect class="bone-shape" x="${-halfW * 0.85}" y="${-11 * len}" width="${halfW * 1.7}" height="${ribH}" rx="3" />
      <rect class="bone-shape" x="${-halfW * 0.8}" y="${3 * len}" width="${halfW * 1.6}" height="${ribH}" rx="3" />
      <polygon class="bone-shape" points="-3,${-19 * len} 0,${-25 * len} 3,${-19 * len}" />
      <polygon class="bone-shape" points="-3,${-5 * len} 0,${-11 * len} 3,${-5 * len}" />
      <polygon class="bone-shape" points="-3,${9 * len} 0,${3 * len} 3,${9 * len}" />
    `;
  },

  // 5: Звір (Птах) — легка клітка з масивним кілем по центру грудини
  5: ({ halfW, halfH, len, wid }) => {
    const ribH = Math.max(4, 7 * len);
    return `
      <rect class="bone-shape" x="${-4 * wid}" y="${-halfH}" width="${8 * wid}" height="${halfH * 2}" rx="3" />
      <rect class="bone-shape" x="${-halfW * 0.88}" y="${-25 * len}" width="${halfW * 1.76}" height="${ribH}" rx="4" />
      <rect class="bone-shape" x="${-halfW * 0.78}" y="${-12 * len}" width="${halfW * 1.56}" height="${ribH}" rx="4" />
      <rect class="bone-shape" x="${-halfW * 0.62}" y="${1 * len}" width="${halfW * 1.24}" height="${ribH}" rx="4" />
      <!-- Грудинний кіль -->
      <polygon class="bone-shape" points="${-6 * wid},${-20 * len} ${6 * wid},${-20 * len} 0,${16 * len}" />
    `;
  },

  // 6: Демон — плечові шипи, масивна броньована грудина з багряним ядром
  6: ({ halfW, halfH, len, wid }) => {
    const spineW = Math.max(10, 16 * wid);
    const ribH = Math.max(6, 10 * len);
    return `
      <rect class="bone-shape" x="${-spineW / 2}" y="${-halfH}" width="${spineW}" height="${halfH * 2}" rx="3" />
      <polygon class="bone-shape" points="${-halfW + 3},${-halfH + 4} ${-halfW - 7},${-halfH - 9} ${-halfW + 12},${-halfH + 4}" />
      <polygon class="bone-shape" points="${halfW - 3},${-halfH + 4} ${halfW + 7},${-halfH - 9} ${halfW - 12},${-halfH + 4}" />
      <polygon class="bone-shape" points="${-halfW - 2},${-26 * len} ${halfW + 2},${-26 * len} ${halfW * 0.9},${-26 * len + ribH} ${-halfW * 0.9},${-26 * len + ribH}" />
      <polygon class="bone-shape" points="${-halfW * 0.9},${-11 * len} ${halfW * 0.9},${-11 * len} ${halfW * 0.75},${-11 * len + ribH} ${-halfW * 0.75},${-11 * len + ribH}" />
      <rect class="bone-shape" x="${-18 * wid}" y="${4 * len}" width="${36 * wid}" height="${ribH}" rx="3" />
      <polygon points="0,${-18 * len} ${-4 * wid},${-11 * len} 0,${-4 * len} ${4 * wid},${-11 * len}" fill="#ef4444" />
    `;
  }
};

// ------------------------------------------
// 4. РУКА (1..6) — dir = -1 (ліва) або 1 (права)
// ------------------------------------------
const ARM_RENDERERS = {
  // 1: Людина — стандартна рука та кулак
  1: ({ upperLen, foreLen, handDist, thick, foreThick, fistR, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick / 2}" width="${upperLen}" height="${thick}" rx="${thick * 0.4}" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick / 2}" width="${foreLen}" height="${foreThick}" rx="${foreThick * 0.4}" />
    <circle class="bone-shape" cx="${dir * handDist}" cy="0" r="${fistR}" />
  `,

  // 2: Звір (Жуйний) — міцна рука з невеликим копитцем на кінці
  2: ({ upperLen, foreLen, handDist, thick, foreThick, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick * 0.55}" width="${upperLen}" height="${thick * 1.1}" rx="${thick * 0.4}" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick * 0.5}" width="${foreLen}" height="${foreThick}" rx="${foreThick * 0.35}" />
    <path d="M ${dir * (handDist - 5)},${-foreThick * 0.6} L ${dir * (handDist + 5)},${-foreThick * 0.7} L ${dir * (handDist + 5)},-1 L ${dir * (handDist + 1)},0 L ${dir * (handDist + 5)},1 L ${dir * (handDist + 5)},${foreThick * 0.7} L ${dir * (handDist - 5)},${foreThick * 0.6} Z"
          fill="#6b7280" stroke="#16181e" stroke-width="1" />
  `,

  // 3: Звір (Хижак) — жилава рука з 3 довгими шаблеподібними кігтями замість кулака
  3: ({ upperLen, foreLen, handDist, thick, foreThick, fistR, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick * 0.48}" width="${upperLen}" height="${thick * 0.96}" rx="${thick * 0.4}" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick * 0.48}" width="${foreLen}" height="${foreThick * 0.96}" rx="${foreThick * 0.4}" />
    <ellipse class="bone-shape" cx="${dir * (handDist - 2)}" cy="0" rx="${fistR * 0.9}" ry="${fistR * 0.7}" />
    <line x1="${dir * handDist}" y1="-3.5" x2="${dir * (handDist + 11)}" y2="-6" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
    <line x1="${dir * handDist}" y1="0" x2="${dir * (handDist + 12)}" y2="0" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
    <line x1="${dir * handDist}" y1="3.5" x2="${dir * (handDist + 11)}" y2="6" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
  `,

  // 4: Звір (Рептилія) — шипасте передпліччя та розчепірена кігтиста лапа
  4: ({ upperLen, foreLen, handDist, thick, foreThick, fistR, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick / 2}" width="${upperLen}" height="${thick}" rx="3" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick / 2}" width="${foreLen}" height="${foreThick}" rx="3" />
    <polygon class="bone-shape" points="${dir * (upperLen + 8)},${-foreThick / 2} ${dir * (upperLen + 12)},${-foreThick / 2 - 5} ${dir * (upperLen + 16)},${-foreThick / 2}" />
    <polygon class="bone-shape" points="${dir * (upperLen + 20)},${-foreThick / 2} ${dir * (upperLen + 24)},${-foreThick / 2 - 5} ${dir * (upperLen + 28)},${-foreThick / 2}" />
    <circle class="bone-shape" cx="${dir * (handDist - 2)}" cy="0" r="${fistR * 0.85}" />
    <line x1="${dir * handDist}" y1="-4" x2="${dir * (handDist + 8)}" y2="-7" stroke="#e5e7eb" stroke-width="1.6" stroke-linecap="round" />
    <line x1="${dir * handDist}" y1="-1.5" x2="${dir * (handDist + 9)}" y2="-2" stroke="#e5e7eb" stroke-width="1.6" stroke-linecap="round" />
    <line x1="${dir * handDist}" y1="1.5" x2="${dir * (handDist + 9)}" y2="2" stroke="#e5e7eb" stroke-width="1.6" stroke-linecap="round" />
    <line x1="${dir * handDist}" y1="4" x2="${dir * (handDist + 8)}" y2="7" stroke="#e5e7eb" stroke-width="1.6" stroke-linecap="round" />
  `,

  // 5: Звір (Птах) — крилоподібна кістка з каркасом махового пір'я та кігтиком на згині
  5: ({ upperLen, foreLen, handDist, thick, foreThick, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick * 0.38}" width="${upperLen}" height="${thick * 0.76}" rx="4" />
    <polygon class="bone-shape" points="${dir * upperLen},${-foreThick * 0.35} ${dir * (upperLen + 3)},${-foreThick * 0.35 - 5} ${dir * (upperLen + 6)},${-foreThick * 0.35}" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick * 0.35}" width="${foreLen}" height="${foreThick * 0.7}" rx="3" />
    <!-- Махові пір'їни -->
    <line x1="${dir * (upperLen + 6)}" y1="3" x2="${dir * (upperLen + 2)}" y2="15" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" />
    <line x1="${dir * (upperLen + 14)}" y1="3" x2="${dir * (upperLen + 10)}" y2="16" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" />
    <line x1="${dir * (upperLen + 22)}" y1="3" x2="${dir * (upperLen + 18)}" y2="15" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" />
    <line x1="${dir * (upperLen + 30)}" y1="3" x2="${dir * (upperLen + 26)}" y2="12" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" />
    <!-- Загострена кисть-крило -->
    <polygon class="bone-shape" points="${dir * (handDist - 6)},-2.5 ${dir * (handDist + 7)},0 ${dir * (handDist - 6)},2.5" />
  `,

  // 6: Демон — шип на лікті, багряна прожилка, кігтиста демонічна лапа
  6: ({ upperLen, foreLen, handDist, thick, foreThick, fistR, dir }) => `
    <rect class="bone-shape" x="${dir < 0 ? -upperLen : 0}" y="${-thick * 0.52}" width="${upperLen}" height="${thick * 1.04}" rx="3" />
    <line x1="${dir * 6}" y1="0" x2="${dir * (upperLen - 6)}" y2="0" stroke="#ef4444" stroke-width="1.5" />
    <polygon class="bone-shape" points="${dir * (upperLen - 3)},${-thick * 0.45} ${dir * upperLen},${-thick * 0.45 - 8} ${dir * (upperLen + 4)},${-thick * 0.45}" />
    <rect class="bone-shape" x="${dir < 0 ? -upperLen - foreLen - 2 : upperLen + 2}" y="${-foreThick * 0.5}" width="${foreLen}" height="${foreThick}" rx="3" />
    <polygon class="bone-shape" points="${dir * (handDist - 6)},${-fistR * 0.8} ${dir * (handDist + 4)},${-fistR * 0.6} ${dir * (handDist + 4)},${fistR * 0.6} ${dir * (handDist - 6)},${fistR * 0.8}" />
    <line x1="${dir * (handDist + 4)}" y1="-3" x2="${dir * (handDist + 11)}" y2="-4.5" stroke="#ef4444" stroke-width="1.8" stroke-linecap="round" />
    <line x1="${dir * (handDist + 4)}" y1="0" x2="${dir * (handDist + 12)}" y2="0" stroke="#ef4444" stroke-width="1.8" stroke-linecap="round" />
    <line x1="${dir * (handDist + 4)}" y1="3" x2="${dir * (handDist + 11)}" y2="4.5" stroke="#ef4444" stroke-width="1.8" stroke-linecap="round" />
  `
};

// ------------------------------------------
// 5. ТАЗ (1..6)
// ------------------------------------------
const PELVIS_RENDERERS = {
  1: () => `<path class="bone-shape" d="M -24,-10 L 24,-10 L 18,11 L 0,5 L -18,11 Z" />`,
  2: () => `<path class="bone-shape" d="M -27,-11 L 27,-11 L 21,12 L 0,7 L -21,12 Z" />`,
  3: () => `<path class="bone-shape" d="M -22,-10 L 22,-10 L 15,11 L 0,4 L -15,11 Z" />`,
  4: () => `
    <path class="bone-shape" d="M -25,-10 L 25,-10 L 19,11 L 0,6 L -19,11 Z" />
    <polygon class="bone-shape" points="-3,6 0,18 3,6" />
  `,
  5: () => `<path class="bone-shape" d="M -20,-10 L 20,-10 L 14,13 L 0,4 L -14,13 Z" />`,
  6: () => `
    <path class="bone-shape" d="M -26,-11 L 26,-11 L 20,12 L 0,5 L -20,12 Z" />
    <polygon class="bone-shape" points="-26,-11 -31,-16 -22,-11" />
    <polygon class="bone-shape" points="26,-11 31,-16 22,-11" />
  `
};

// ------------------------------------------
// 6. НОГА (1..6) — dir = -1 (ліва) або 1 (права)
// ------------------------------------------
const LEG_RENDERERS = {
  // 1: Людина — пряма нога + плоска стопа
  1: ({ thighLen, shinLen, thighW, shinW, kneeR, footW, len, dir }) => `
    <rect class="bone-shape" x="${-thighW / 2}" y="0" width="${thighW}" height="${thighLen}" rx="${thighW * 0.4}" />
    <g transform="translate(0, ${thighLen})">
      <circle class="bone-shape" cx="0" cy="0" r="${kneeR}" />
      <rect class="bone-shape" x="${-shinW / 2}" y="2" width="${shinW}" height="${shinLen}" rx="${shinW * 0.4}" />
      <rect class="bone-shape" x="${dir < 0 ? -footW + shinW * 0.4 : -shinW * 0.4}" y="${shinLen}" width="${footW}" height="${Math.max(6, 8 * len)}" rx="3" />
    </g>
  `,

  // 2: Звір (Жуйний) — ТІЛЬКИ роздвоєне копито (без стопи!)
  2: ({ thighLen, shinLen, thighW, shinW, kneeR, len }) => {
    const hoofW = Math.max(12, shinW * 1.45);
    const hoofH = Math.max(8, 9 * len);
    return `
      <rect class="bone-shape" x="${-thighW * 0.55}" y="0" width="${thighW * 1.1}" height="${thighLen}" rx="${thighW * 0.4}" />
      <g transform="translate(0, ${thighLen})">
        <circle class="bone-shape" cx="0" cy="0" r="${kneeR}" />
        <rect class="bone-shape" x="${-shinW * 0.4}" y="2" width="${shinW * 0.8}" height="${shinLen}" rx="3" />
        <path d="M ${-hoofW / 2},${shinLen} L ${hoofW / 2},${shinLen} L ${hoofW * 0.58},${shinLen + hoofH} L 1,${shinLen + hoofH} L 0,${shinLen + hoofH * 0.45} L -1,${shinLen + hoofH} L ${-hoofW * 0.58},${shinLen + hoofH} Z"
              fill="#6b7280" stroke="#16181e" stroke-width="1" />
      </g>
    `;
  },

  // 3: Звір (Хижак) — пальцеходяча лапа з кігтями (без пласкої стопи)
  3: ({ thighLen, shinLen, thighW, shinW, kneeR, footW, len, dir }) => `
    <rect class="bone-shape" x="${-thighW / 2}" y="0" width="${thighW}" height="${thighLen}" rx="${thighW * 0.4}" />
    <g transform="translate(0, ${thighLen})">
      <circle class="bone-shape" cx="0" cy="0" r="${kneeR}" />
      <rect class="bone-shape" x="${-shinW * 0.45}" y="2" width="${shinW * 0.9}" height="${shinLen}" rx="${shinW * 0.35}" />
      <ellipse class="bone-shape" cx="${dir * (footW * 0.25)}" cy="${shinLen + 3}" rx="${footW * 0.45}" ry="${Math.max(4, 4.5 * len)}" />
      <line x1="${dir * (footW * 0.55)}" y1="${shinLen + 1}" x2="${dir * (footW * 0.95)}" y2="${shinLen + 4}" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
      <line x1="${dir * (footW * 0.55)}" y1="${shinLen + 4}" x2="${dir * (footW * 0.95)}" y2="${shinLen + 7}" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
    </g>
  `,

  // 4: Звір (Рептилія) — шип на коліні + широка трипала кігтиста лапа
  4: ({ thighLen, shinLen, thighW, shinW, kneeR, footW, len, dir }) => `
    <rect class="bone-shape" x="${-thighW * 0.55}" y="0" width="${thighW * 1.1}" height="${thighLen}" rx="4" />
    <g transform="translate(0, ${thighLen})">
      <circle class="bone-shape" cx="0" cy="0" r="${kneeR}" />
      <polygon class="bone-shape" points="${dir * (kneeR * 0.7)},-3 ${dir * (kneeR + 6)},0 ${dir * (kneeR * 0.7)},3" />
      <rect class="bone-shape" x="${-shinW / 2}" y="2" width="${shinW}" height="${shinLen}" rx="3" />
      <rect class="bone-shape" x="${dir < 0 ? -footW * 0.85 : -shinW * 0.35}" y="${shinLen}" width="${footW * 0.85}" height="${Math.max(5, 6 * len)}" rx="2" />
      <line x1="${dir * (footW * 0.65)}" y1="${shinLen + 2}" x2="${dir * (footW + 4)}" y2="${shinLen + 3}" stroke="#e5e7eb" stroke-width="1.7" stroke-linecap="round" />
      <line x1="${dir * (footW * 0.65)}" y1="${shinLen + 5}" x2="${dir * (footW + 4)}" y2="${shinLen + 7}" stroke="#e5e7eb" stroke-width="1.7" stroke-linecap="round" />
    </g>
  `,

  // 5: Звір (Птах) — тонка цівка + 3 пазурі вперед і 1 шпора назад (без стопи!)
  5: ({ thighLen, shinLen, thighW, shinW, kneeR, dir }) => `
    <rect class="bone-shape" x="${-thighW * 0.38}" y="0" width="${thighW * 0.76}" height="${thighLen}" rx="4" />
    <g transform="translate(0, ${thighLen})">
      <circle class="bone-shape" cx="0" cy="0" r="${kneeR * 0.85}" />
      <rect class="bone-shape" x="${-shinW * 0.28}" y="2" width="${shinW * 0.56}" height="${shinLen}" rx="2" />
      <line x1="0" y1="${shinLen + 1}" x2="${dir * 14}" y2="${shinLen + 5}" stroke="#e5e7eb" stroke-width="2" stroke-linecap="round" />
      <line x1="0" y1="${shinLen + 1}" x2="${dir * 12}" y2="${shinLen + 8}" stroke="#e5e7eb" stroke-width="2" stroke-linecap="round" />
      <line x1="0" y1="${shinLen + 1}" x2="${-dir * 9}" y2="${shinLen + 6}" stroke="#e5e7eb" stroke-width="1.8" stroke-linecap="round" />
    </g>
  `,

  // 6: Демон — шип на коліні, багряна прожилка, роздвоєне кігтисте копито
  6: ({ thighLen, shinLen, thighW, shinW, kneeR, len, dir }) => {
    const hoofW = Math.max(13, shinW * 1.4);
    const hoofH = Math.max(9, 10 * len);
    return `
      <rect class="bone-shape" x="${-thighW * 0.55}" y="0" width="${thighW * 1.1}" height="${thighLen}" rx="4" />
      <line x1="0" y1="6" x2="0" y2="${thighLen - 6}" stroke="#ef4444" stroke-width="1.5" />
      <g transform="translate(0, ${thighLen})">
        <circle class="bone-shape" cx="0" cy="0" r="${kneeR}" />
        <polygon class="bone-shape" points="${dir * (kneeR * 0.7)},-4 ${dir * (kneeR + 7)},-2 ${dir * (kneeR * 0.7)},3" />
        <rect class="bone-shape" x="${-shinW * 0.45}" y="2" width="${shinW * 0.9}" height="${shinLen}" rx="3" />
        <path d="M ${-hoofW / 2},${shinLen} L ${hoofW / 2},${shinLen} L ${hoofW * 0.65},${shinLen + hoofH} L 1.5,${shinLen + hoofH - 2} L 0,${shinLen + hoofH * 0.4} L -1.5,${shinLen + hoofH - 2} L ${-hoofW * 0.65},${shinLen + hoofH} Z"
              fill="#7f1d1d" stroke="#ef4444" stroke-width="1" />
      </g>
    `;
  }
};

// ==========================================
// ПУБЛІЧНІ ФУНКЦІЇ ЗБІРКИ SVG
// ==========================================

export function buildHeadSvg(head) {
  const renderer = HEAD_RENDERERS[head.sourceId] || HEAD_RENDERERS[1];
  return renderer();
}

export function buildNeckSvg(neck, neckW, neckH) {
  const renderer = NECK_RENDERERS[neck.sourceId] || NECK_RENDERERS[1];
  return renderer(neckW, neckH);
}

export function buildTorsoSvg(torso, metrics) {
  const renderer = TORSO_RENDERERS[torso.sourceId] || TORSO_RENDERERS[1];
  return renderer(metrics);
}

export function buildArmSvg(arm, metrics) {
  const renderer = ARM_RENDERERS[arm.sourceId] || ARM_RENDERERS[1];
  return renderer(metrics);
}

export function buildPelvisSvg(pelvis) {
  const renderer = PELVIS_RENDERERS[pelvis.sourceId] || PELVIS_RENDERERS[1];
  return renderer();
}

export function buildLegSvg(leg, metrics) {
  const renderer = LEG_RENDERERS[leg.sourceId] || LEG_RENDERERS[1];
  return renderer(metrics);
}
// ==========================================
// МОДУЛЬ SVG-ГРАФІКИ ЗБРОЇ ТА ЩИТІВ (1..23)
// ==========================================

const WEAPON_RENDERERS = {
  // 1: Кинжал
  1: () => `
    <rect x="-2" y="-7" width="4" height="14" rx="1" fill="#8b6b43" />
    <rect x="-8" y="-9" width="16" height="3" rx="1" fill="#c89d54" />
    <polygon points="-3,-9 3,-9 0,-34" fill="#d1d5db" stroke="#16181e" stroke-width="0.8" />
  `,

  // 2: Довбня
  2: () => `
    <path d="M -2.5,10 L -2,-15 L -7,-45 C -7,-52 7,-52 7,-45 L 2,-15 L 2.5,10 Z" fill="#78553a" stroke="#16181e" stroke-width="1" />
    <circle cx="-3" cy="-36" r="1.5" fill="#9ca3af" />
    <circle cx="3" cy="-42" r="1.5" fill="#9ca3af" />
  `,

  // 3: Молот
  3: () => `
    <rect x="-2" y="-44" width="4" height="54" rx="1.5" fill="#8b6b43" />
    <rect x="-11" y="-46" width="22" height="11" rx="2" fill="#9ca3af" stroke="#16181e" stroke-width="1" />
  `,

  // 4: Кувалда (2H)
  4: () => `
    <rect x="-2.5" y="-58" width="5" height="72" rx="1.5" fill="#78553a" />
    <rect x="-16" y="-62" width="32" height="16" rx="2.5" fill="#6b7280" stroke="#16181e" stroke-width="1.2" />
    <line x1="-10" y1="-62" x2="-10" y2="-46" stroke="#374151" stroke-width="1.5" />
    <line x1="10" y1="-62" x2="10" y2="-46" stroke="#374151" stroke-width="1.5" />
  `,

  // 5: Меч
  5: () => `
    <rect x="-2.5" y="-10" width="5" height="20" rx="1.5" fill="#8b6b43" />
    <circle cx="0" cy="11" r="3.5" fill="#c89d54" />
    <rect x="-11" y="-13" width="22" height="4" rx="1.5" fill="#c89d54" />
    <rect x="-3" y="-60" width="6" height="47" rx="1" fill="#d1d5db" />
    <polygon points="-4.5,-60 4.5,-60 0,-74" fill="#f3f4f6" />
  `,

  // 6: Дворучний меч (2H)
  6: () => `
    <rect x="-3" y="-12" width="6" height="26" rx="2" fill="#78553a" />
    <circle cx="0" cy="15" r="4.5" fill="#c89d54" />
    <rect x="-16" y="-16" width="32" height="5" rx="2" fill="#c89d54" />
    <rect x="-4.5" y="-82" width="9" height="66" rx="1.5" fill="#d1d5db" />
    <line x1="0" y1="-16" x2="0" y2="-78" stroke="#9ca3af" stroke-width="1.5" />
    <polygon points="-6,-82 6,-82 0,-98" fill="#f9fafb" />
  `,

  // 7: Спис
  7: () => `
    <rect x="-1.8" y="-56" width="3.6" height="76" rx="1.5" fill="#8b6b43" />
    <polygon points="-4.5,-56 4.5,-56 0,-74" fill="#e5e7eb" stroke="#16181e" stroke-width="0.8" />
  `,

  // 8: Довгий спис (2H)
  8: () => `
    <rect x="-2" y="-76" width="4" height="102" rx="1.5" fill="#78553a" />
    <polygon points="-5,-76 5,-76 0,-98" fill="#e5e7eb" stroke="#16181e" stroke-width="0.8" />
    <rect x="-4" y="-76" width="8" height="3" fill="#c89d54" />
  `,

  // 9: Послід гуля
  9: () => `
    <path d="M -8,4 C -10,-4 -4,-10 0,-12 C 4,-10 10,-4 8,4 C 6,9 -6,9 -8,4 Z" fill="#5c4033" stroke="#2d1e17" stroke-width="1" />
    <path d="M -5,-2 C -4,-7 4,-7 5,-2" fill="none" stroke="#3e2723" stroke-width="1.5" />
    <path d="M -4,-15 Q -6,-21 -3,-26 M 3,-14 Q 5,-20 2,-25" fill="none" stroke="#84cc16" stroke-width="1.3" stroke-linecap="round" />
  `,

  // 10: Стовбур ковбаси
  10: () => `
    <path d="M -6,10 C -9,-10 -8,-32 -3,-48 C 0,-52 6,-50 7,-45 C 3,-28 2,-8 4,10 Z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.2" />
    <circle cx="-1" cy="-22" r="1.5" fill="#fca5a5" />
    <circle cx="2" cy="-35" r="1.3" fill="#fca5a5" />
    <circle cx="-2" cy="-8" r="1.4" fill="#fca5a5" />
    <line x1="-5" y1="10" x2="3" y2="10" stroke="#fde047" stroke-width="2" />
  `,

  // 11: Кіт у мішку
  11: () => `
    <path d="M -11,8 C -14,-6 -10,-22 -4,-26 L 4,-26 C 10,-22 14,-6 11,8 Z" fill="#a88b68" stroke="#5c4934" stroke-width="1.2" />
    <line x1="-5" y1="-26" x2="5" y2="-26" stroke="#dc2626" stroke-width="2.5" />
    <!-- Вушка кота, що стирчать з мішка -->
    <polygon points="-6,-26 -9,-35 -2,-28" fill="#374151" />
    <polygon points="6,-26 9,-35 2,-28" fill="#374151" />
    <circle cx="-3" cy="-16" r="1.5" fill="#facc15" />
    <circle cx="3" cy="-16" r="1.5" fill="#facc15" />
  `,

  // 12: Крис на палиці
  12: () => `
    <rect x="-2" y="-44" width="4" height="56" rx="1.5" fill="#8b6b43" />
    <!-- Тушка криси -->
    <ellipse cx="0" cy="-46" rx="7" ry="11" fill="#6b7280" stroke="#374151" stroke-width="1" />
    <polygon points="-5,-54 -8,-60 -2,-56" fill="#9ca3af" />
    <polygon points="5,-54 8,-60 2,-56" fill="#9ca3af" />
    <circle cx="-2.5" cy="-51" r="1.2" fill="#ef4444" />
    <circle cx="2.5" cy="-51" r="1.2" fill="#ef4444" />
    <path d="M 0,-35 Q 8,-28 4,-20" fill="none" stroke="#f472b6" stroke-width="1.5" />
  `,

  // 13: Вантуз на ланцюгу (2H)
  13: () => `
    <rect x="-2.5" y="-34" width="5" height="46" rx="1.5" fill="#8b6b43" />
    <!-- Ланцюг -->
    <line x1="0" y1="-34" x2="0" y2="-56" stroke="#9ca3af" stroke-width="2.2" stroke-dasharray="3 2" />
    <!-- Ручка і гумова чаша вантуза -->
    <rect x="-1.8" y="-68" width="3.6" height="14" fill="#a16207" />
    <path d="M -11,-68 C -11,-78 11,-78 11,-68 L 13,-64 L -13,-64 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1" />
  `,

  // 14: Скручений мокрий рушник
  14: () => `
    <path d="M -2,8 C -5,-6 4,-20 -3,-36 C -6,-44 2,-52 0,-60" fill="none" stroke="#e0f2fe" stroke-width="5.5" stroke-linecap="round" />
    <path d="M -2,8 C -5,-6 4,-20 -3,-36 C -6,-44 2,-52 0,-60" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 4" />
    <circle cx="-2" cy="-63" r="1.5" fill="#38bdf8" />
    <circle cx="3" cy="-58" r="1.3" fill="#38bdf8" />
  `,

  // 15: Надувний молоток
  15: () => `
    <rect x="-2.5" y="-36" width="5" height="46" rx="2" fill="#facc15" stroke="#ca8a04" stroke-width="0.8" />
    <rect x="-13" y="-48" width="26" height="14" rx="6" fill="#ec4899" stroke="#be185d" stroke-width="1" />
    <ellipse cx="-13" cy="-41" rx="2.5" ry="6" fill="#38bdf8" />
    <ellipse cx="13" cy="-41" rx="2.5" ry="6" fill="#38bdf8" />
  `,

  // 16: Ескалібур (2H)
  16: () => `
    <rect x="-3" y="-12" width="6" height="26" rx="2" fill="#1e3a8a" />
    <circle cx="0" cy="15" r="4.5" fill="#facc15" />
    <path d="M -18,-14 Q 0,-20 18,-14 L 15,-11 Q 0,-15 -15,-11 Z" fill="#facc15" />
    <rect x="-4.5" y="-86" width="9" height="71" rx="1.5" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.2" />
    <line x1="0" y1="-16" x2="0" y2="-82" stroke="#facc15" stroke-width="1.8" />
    <polygon points="-6,-86 6,-86 0,-104" fill="#ffffff" stroke="#38bdf8" stroke-width="1.2" />
  `,

  // 17: Рулька
  17: () => `
    <rect x="-2.5" y="-16" width="5" height="26" rx="2" fill="#f3f4f6" />
    <circle cx="-2.5" cy="10" r="3" fill="#f3f4f6" />
    <circle cx="2.5" cy="10" r="3" fill="#f3f4f6" />
    <ellipse cx="0" cy="-32" rx="10" ry="18" fill="#b45309" stroke="#78350f" stroke-width="1.2" />
    <path d="M -7,-36 Q 0,-32 7,-36 M -8,-26 Q 0,-22 8,-26" fill="none" stroke="#fde68a" stroke-width="1.3" />
  `,

  // 18: Чарівна паличка
  18: () => `
    <line x1="0" y1="8" x2="0" y2="-32" stroke="#92400e" stroke-width="3" stroke-linecap="round" />
    <polygon points="0,-40 2,-34 8,-34 3,-30 5,-24 0,-28 -5,-24 -3,-30 -8,-34 -2,-34" fill="#facc15" />
  `,

  // 19: Посох мага (2H)
  19: () => `
    <path d="M -2,22 L -2.5,-66 L 2.5,-66 L 2,22 Z" fill="#6b4423" />
    <path d="M -7,-66 C -9,-76 0,-84 0,-84 C 0,-84 9,-76 7,-66" fill="none" stroke="#6b4423" stroke-width="3" />
    <circle cx="0" cy="-73" r="5" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.2" />
  `,

  // 20: Тапок
  20: () => `
    <ellipse cx="0" cy="-12" rx="8" ry="17" fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.2" />
    <path d="M -7.5,-10 Q 0,-18 7.5,-10 L 7.5,-3 Q 0,-10 -7.5,-3 Z" fill="#93c5fd" />
  `,

  // 21: Мухобойка
  21: () => `
    <line x1="0" y1="10" x2="0" y2="-30" stroke="#9ca3af" stroke-width="2" />
    <rect x="-10" y="-48" width="20" height="18" rx="3" fill="#22c55e" stroke="#15803d" stroke-width="1" />
    <line x1="-6" y1="-48" x2="-6" y2="-30" stroke="#15803d" stroke-width="0.9" />
    <line x1="0" y1="-48" x2="0" y2="-30" stroke="#15803d" stroke-width="0.9" />
    <line x1="6" y1="-48" x2="6" y2="-30" stroke="#15803d" stroke-width="0.9" />
    <line x1="-10" y1="-42" x2="10" y2="-42" stroke="#15803d" stroke-width="0.9" />
    <line x1="-10" y1="-36" x2="10" y2="-36" stroke="#15803d" stroke-width="0.9" />
  `,

  // 22: Кут тумбочки (2H)
  22: () => `
    <polygon points="0,-72 24,-40 0,-22 -24,-40" fill="#92400e" stroke="#451a03" stroke-width="1.5" />
    <polygon points="0,-22 24,-40 24,-14 0,6" fill="#78350f" stroke="#451a03" stroke-width="1.5" />
    <polygon points="0,-22 -24,-40 -24,-14 0,6" fill="#b45309" stroke="#451a03" stroke-width="1.5" />
    <!-- Болісний акцент на гострому куті -->
    <polygon points="0,-78 2,-73 7,-73 3,-70 4,-65 0,-68 -4,-65 -3,-70 -7,-73 -2,-73" fill="#ef4444" />
  `,

  // 23: Чарівний жезл
  23: () => `
    <rect x="-2.2" y="-36" width="4.4" height="46" rx="1.5" fill="#c89d54" />
    <polygon points="0,-46 6,-38 0,-30 -6,-38" fill="#a855f7" stroke="#f3e8ff" stroke-width="1" />
  `
};

/**
 * Повертає SVG-елемент зброї або щита для основної руки.
 * Якщо зброя займає >= 2 рук, вона пропорційно збільшується.
 */
export function buildWeaponSvg(item, x, y, isLeft, angleDeg = null) {
  if (!item) return '';

  const isShield = item.category === 'armor' && item.equipSlot === 'hand';
  if (isShield) {
    return `
      <g class="svg-shield" transform="translate(${x}, ${y})">
        <path d="M -14,-18 L 14,-18 L 14,4 C 14,16 0,24 0,24 C 0,24 -14,16 -14,4 Z" />
        <circle cx="0" cy="-2" r="4" fill="#c89d54" />
      </g>
    `;
  }

  const hands = Math.max(1, Number(item.handsRequired || 1));
  const scale = hands >= 2 ? (1 + (hands - 1) * 0.14) : 1;
  const angle = angleDeg !== null ? angleDeg : (isLeft ? -28 : 28);
  const renderer = WEAPON_RENDERERS[item.typeId] || WEAPON_RENDERERS[5];

  return `
    <g class="svg-weapon" transform="translate(${x}, ${y}) rotate(${angle}) scale(${scale.toFixed(2)})">
      ${renderer()}
    </g>
  `;
}

/**
 * Повертає візуальне з'єднання для додаткових рук, які зарезервовані
 * під багаторучну зброю (дворучну або модифіковану на 2+ руки).
 */
/**
 * 1. Фоновий шар (ЗА кістками): пунктирні лінії зв'язку між основною та допоміжними руками
 */
export function buildMultiHandGripLines(primaryAnchor, supportAnchors) {
  if (!primaryAnchor || !supportAnchors || supportAnchors.length === 0) return '';

  return supportAnchors.map(anchor => `
    <line class="svg-weapon-grip-line"
          x1="${anchor.x}" y1="${anchor.y}"
          x2="${primaryAnchor.x}" y2="${primaryAnchor.y}"
          stroke="#c89d54" stroke-width="2" stroke-dasharray="4 3" opacity="0.85"
          pointer-events="none" />
  `).join('');
}

/**
 * 2. Верхній шар (НАД кістками): позначка хвату на допоміжній кисті
 */
export function buildMultiHandGripMarkers(supportAnchors) {
  if (!supportAnchors || supportAnchors.length === 0) return '';

  return supportAnchors.map(anchor => `
    <g class="svg-weapon-grip-marker" pointer-events="none">
      <circle cx="${anchor.x}" cy="${anchor.y}" r="5.5" fill="#1f2430" stroke="#c89d54" stroke-width="1.8" />
      <circle cx="${anchor.x}" cy="${anchor.y}" r="2" fill="#c89d54" />
    </g>
  `).join('');
}
export function getFighterPortraitSvg(fighter) {
  const { primary, secondary, accent, trim, skin } = fighter.palette;
  const sil = fighter.silhouette;

  let headgear = '';
  let weapon = '';

  if (sil === 'striker') {
    headgear = `
      <polygon points="10,20 16,6 28,12 36,4 40,20" fill="#151c36" stroke="#090d16" stroke-width="2"/>
      <rect x="11" y="16" width="26" height="6" rx="1" fill="${secondary}" stroke="#090d16" stroke-width="1.8"/>
      <path d="M11 19 Q3 14 2 24" stroke="${secondary}" stroke-width="4" fill="none" stroke-linecap="round"/>
    `;
    weapon = `<polygon points="35,34 45,30 46,38 35,41" fill="${secondary}" stroke="#090d16" stroke-width="1.6"/>`;
  } else if (sil === 'rusher') {
    headgear = `
      <path d="M12 20 Q24 4 38 18 L14 18 Z" fill="${trim}" stroke="#090d16" stroke-width="2"/>
      <path d="M13 14 Q3 8 2 22 L10 23 Z" fill="${trim}" stroke="#090d16" stroke-width="1.6"/>
      <polygon points="18,26 36,26 33,38 16,36" fill="${primary}"/>
    `;
    weapon = `<path d="M36 42 Q40 28 45 14 Q43 28 39 42 Z" fill="#f8fafc" stroke="#090d16" stroke-width="1.6"/>`;
  } else if (sil === 'bruiser') {
    headgear = `
      <polygon points="10,18 6,6 18,12 24,3 30,12 42,6 38,18" fill="${secondary}" stroke="#090d16" stroke-width="2"/>
      <circle cx="24" cy="13" r="3" fill="${accent}"/>
    `;
    weapon = `<rect x="33" y="30" width="12" height="14" rx="3" fill="${secondary}" stroke="#090d16" stroke-width="1.8"/>`;
  } else {
    headgear = `
      <polygon points="3,19 24,4 45,19" fill="${secondary}" stroke="#090d16" stroke-width="2.2"/>
      <rect x="12" y="17" width="24" height="3" fill="${primary}"/>
    `;
    weapon = `<path d="M40 44 L40 12" stroke="${secondary}" stroke-width="3.5" stroke-linecap="round"/><path d="M36 10 A6 6 0 1 1 44 10" stroke="${accent}" stroke-width="2.5" fill="none"/>`;
  }

  return `<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="bg-${fighter.id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="${trim}"/>
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="7" fill="url(#bg-${fighter.id})"/>
    <path d="M8 48 L14 34 L34 34 L40 48 Z" fill="${primary}" stroke="#090d16" stroke-width="2"/>
    <path d="M16 34 L24 44 L32 34" fill="none" stroke="${secondary}" stroke-width="3"/>
    <polygon points="15,18 24,12 34,18 35,28 28,35 18,34" fill="${skin}" stroke="#090d16" stroke-width="2"/>
    <rect x="24" y="21" width="7" height="3" rx="1" fill="#090d16"/>
    <rect x="26" y="21.5" width="4" height="1.8" fill="${accent}"/>
    ${headgear}
    ${weapon}
  </svg>`;
}

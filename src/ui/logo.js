// The title logo: Jeremy's head before a snowy peak, his name, and a ribbon. An SVG string.
const HEAD = `
  <path d="M-0.2 3.4 Q-3.5 9.2 -8.6 8.4 Q-4.6 7.6 -2.8 2.6 Z" fill="#25211d"/>
  <g fill="#4a4339" stroke="#4a4339" stroke-width="0.7" stroke-linejoin="round">
    <path d="M4.5 -3.5 Q4.6 -9 1.6 -12.5 Q0.4 -9.5 -0.6 -11 Q-1.6 -6 -1.5 -2.5 Z"/>
    <ellipse cx="0" cy="0" rx="5.6" ry="4.2"/><ellipse cx="5" cy="-1.4" rx="4.3" ry="2.9"/>
  </g>
  <g fill="#f7f4ec">
    <path d="M4.5 -3.5 Q4.6 -9 1.6 -12.5 Q0.4 -9.5 -0.6 -11 Q-1.6 -6 -1.5 -2.5 Z"/>
    <ellipse cx="0" cy="0" rx="5.6" ry="4.2"/><ellipse cx="5" cy="-1.4" rx="4.3" ry="2.9"/>
  </g>
  <ellipse cx="-4.2" cy="1.5" rx="3" ry="1.3" transform="rotate(20 -4.2 1.5)" fill="#e6dfd0"/>
  <ellipse cx="8.9" cy="-1.2" rx="1.1" ry="1.3" fill="#2b2622"/>
  <circle cx="1.8" cy="1.4" r="1" fill="#2b2622"/><circle cx="2.1" cy="1.8" r="0.35" fill="#fff" opacity="0.8"/>`;

export const LOGO = `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 190" role="img" aria-label="Jeremy, The Mountain Goat">
  <defs><linearGradient id="lg-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8378"/><stop offset="1" stop-color="#5f5950"/></linearGradient></defs>
  <path d="M0 150 L70 62 L102 98 L150 30 L215 120 L250 92 L300 150 Z" fill="url(#lg-rock)"/>
  <path d="M70 62 L84 80 L76 77 L66 83 L60 75 Z M150 30 L170 58 L158 52 L148 62 L138 52 L130 57 Z" fill="#f4f8fc"/>
  <g class="lg-head" transform="translate(120 96) scale(7 -7)">${HEAD}</g>
  <g font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="900" text-anchor="middle">
    <text x="372" y="112" font-size="96" textLength="316" lengthAdjust="spacingAndGlyphs" fill="#fff" stroke="#23303b" stroke-width="12" stroke-linejoin="round" paint-order="stroke">JEREMY</text>
    <path d="M214 128 H530 L516 146 L530 164 H214 L228 146 Z" fill="#d23b2e" stroke="#23303b" stroke-width="4" stroke-linejoin="round"/>
    <text x="372" y="155" font-size="24" textLength="262" lengthAdjust="spacingAndGlyphs" fill="#fff">THE MOUNTAIN GOAT</text>
  </g>
</svg>`;

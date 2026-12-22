// Flat mockups of the gym merch, drawn as SVG. Design only: nothing here
// exists in Fourthwall yet.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TEE = 'M70 30 L105 18 Q120 34 135 18 L170 30 L205 70 L180 92 L165 80 L165 210 L75 210 L75 80 L60 92 L35 70 Z';
const HOODIE = 'M78 34 Q120 6 162 34 L205 64 L198 205 L172 205 L170 92 L166 210 L74 210 L70 92 L68 205 L42 205 L35 64 Z';

export function merchArt(m, print) {
  const shape = m.look === 'hoodie' ? HOODIE : TEE;
  const dark = m.garment.toLowerCase() < '#888888';
  const shade = dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)';
  const hood = m.look === 'hoodie'
    ? `<path d="M90 36 Q120 64 150 36" fill="none" stroke="${shade}" stroke-width="4"/><path d="M100 128 L140 128 L146 166 L94 166 Z" fill="${shade}"/>`
    : `<path d="M105 18 Q120 34 135 18" fill="none" stroke="${shade}" stroke-width="5"/>`;
  const y = m.look === 'hoodie' ? 84 : 92;
  const size = print.length > 10 ? 15 : 19;
  return `<svg viewBox="0 0 240 230" role="img" aria-label="${esc(m.name)} mockup">
    <path d="${shape}" fill="${m.garment}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>
    ${hood}
    <text x="120" y="${y}" text-anchor="middle" font-family="'Noto Sans Thai','Thonburi','Leelawadee UI',Tahoma,sans-serif" font-weight="700" font-size="22" fill="${m.ink}">มวยไทย</text>
    <text x="120" y="${y + 24}" text-anchor="middle" font-family="Impact,'Arial Narrow Bold',sans-serif" font-size="${size}" letter-spacing="1.5" fill="${m.ink}">${esc(print)}</text>
    <rect x="96" y="${y + 32}" width="48" height="3" fill="${m.ink}" opacity=".8"/>
  </svg>`;
}

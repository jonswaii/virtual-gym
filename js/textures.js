// All surfaces are painted in code on canvases. No image files, no CDN.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, repeatX = 1, repeatY = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function grime(g, w, h, n, color, maxR) {
  for (let i = 0; i < n; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(maxR * 0.2, maxR);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function speckle(g, w, h, n, light) {
  for (let i = 0; i < n; i++) {
    const v = light ? rnd(180, 255) : rnd(0, 60);
    g.fillStyle = `rgba(${v},${v},${v},${rnd(0.03, 0.12)})`;
    g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3));
  }
}

export function brick() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#4a3a30'; g.fillRect(0, 0, 512, 512); // mortar
  const bw = 64, bh = 28, gap = 4;
  for (let row = 0; row * (bh + gap) < 512; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < 512 + bw; x += bw + gap) {
      const r = rnd(88, 128), gg = rnd(38, 56), b = rnd(30, 44);
      const dark = Math.random() < 0.12 ? 0.7 : 1;
      g.fillStyle = `rgb(${r * dark | 0},${gg * dark | 0},${b * dark | 0})`;
      const bx = x + off, by = row * (bh + gap);
      g.fillRect(bx, by, bw, bh);
      // chipped face
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(bx, by + bh - 4, bw, 4);
      g.fillStyle = 'rgba(255,220,190,0.06)';
      g.fillRect(bx, by, bw, 3);
    }
  }
  speckle(g, 512, 512, 5000, false);
  speckle(g, 512, 512, 2000, true);
  grime(g, 512, 512, 26, 'rgba(18,10,6,0.45)', 130);
  grime(g, 512, 512, 6, 'rgba(230,225,215,0.12)', 90); // old whitewash
  return tex(c);
}

export function concrete() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#56524c'; g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 9000, false);
  speckle(g, 512, 512, 4000, true);
  grime(g, 512, 512, 25, 'rgba(15,12,10,0.25)', 140);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
  return tex(c);
}

// Worn interlocking mats. color = base hex.
export function mat(base = '#1d3d6b', seams = 4) {
  const [c, g] = canvas(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  grime(g, 512, 512, 55, 'rgba(0,0,0,0.32)', 120);       // foot traffic
  grime(g, 512, 512, 14, 'rgba(255,255,255,0.07)', 80);   // chalk + sweat salt
  speckle(g, 512, 512, 6000, false);
  speckle(g, 512, 512, 2500, true);
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 3;
  const s = 512 / seams;
  for (let i = 0; i <= seams; i++) {
    g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke();
  }
  // duct tape repairs
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(rnd(40, 470), rnd(40, 470)); g.rotate(rnd(-0.4, 0.4));
    g.fillStyle = 'rgba(70,70,72,0.5)'; g.fillRect(-40, -9, 80, 18);
    g.restore();
  }
  return tex(c);
}

export function canvasFloor() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, 512, 512);
  grime(g, 512, 512, 50, 'rgba(90,70,50,0.18)', 120);
  grime(g, 512, 512, 10, 'rgba(120,20,15,0.12)', 30);
  speckle(g, 512, 512, 6000, false);
  g.strokeStyle = 'rgba(120,20,15,0.35)'; g.lineWidth = 14;
  g.strokeRect(14, 14, 484, 484);
  g.fillStyle = 'rgba(120,20,15,0.22)';
  g.font = 'bold 64px Impact, "Arial Black", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('มวยไทย', 256, 256);
  return tex(c);
}

export function wood(tone = '#5a3d26') {
  const [c, g] = canvas(256, 512);
  g.fillStyle = tone; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${rnd(0, 40)},${rnd(0, 25)},0,${rnd(0.1, 0.35)})`;
    g.lineWidth = rnd(1, 3);
    const x = rnd(0, 256);
    g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + rnd(-20, 20), 170, x + rnd(-20, 20), 340, x + rnd(-10, 10), 512);
    g.stroke();
  }
  speckle(g, 256, 512, 1500, false);
  return tex(c);
}

export function leather(base = '#7a1410', label = '', labelColor = '#e9e1cf') {
  const [c, g] = canvas(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  grime(g, 512, 512, 60, 'rgba(0,0,0,0.25)', 90);
  grime(g, 512, 512, 25, 'rgba(255,230,210,0.06)', 70); // shiny wear
  for (let i = 0; i < 400; i++) { // creases
    g.strokeStyle = `rgba(0,0,0,${rnd(0.05, 0.2)})`; g.lineWidth = 1;
    const x = rnd(0, 512), y = rnd(0, 512);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-14, 14), y + rnd(-4, 4)); g.stroke();
  }
  // seams
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3;
  for (const y of [120, 392]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.setLineDash([6, 6]); g.strokeStyle = 'rgba(230,220,200,0.35)'; g.lineWidth = 2;
  for (const y of [112, 128, 384, 400]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.setLineDash([]);
  if (label) {
    g.fillStyle = labelColor;
    g.font = 'bold 54px Impact, "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.globalAlpha = 0.85;
    g.fillText(label, 128, 256);
    g.fillText(label, 384, 256);
    g.globalAlpha = 1;
  }
  return tex(c, 1, 1);
}

// Chalk writing: draw text several times with jitter and low alpha.
function chalkText(g, text, x, y, size, opts = {}) {
  g.font = `${opts.weight || 600} ${size}px ${opts.family || '"Comic Sans MS","Chalkboard SE","Marker Felt",cursive'}`;
  g.textAlign = opts.align || 'left';
  g.textBaseline = 'alphabetic';
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `rgba(240,240,230,${0.22 + Math.random() * 0.18})`;
    g.fillText(text, x + rnd(-1.2, 1.2), y + rnd(-1.2, 1.2));
  }
}

export function chalkboard(title, lines) {
  const [c, g] = canvas(1024, 640);
  g.fillStyle = '#1f2a24'; g.fillRect(0, 0, 1024, 640);
  grime(g, 1024, 640, 30, 'rgba(220,230,220,0.06)', 200); // old erasing
  speckle(g, 1024, 640, 4000, true);
  chalkText(g, title, 512, 92, 70, { align: 'center', weight: 800, family: 'Impact,"Arial Black",sans-serif' });
  g.strokeStyle = 'rgba(240,240,230,0.35)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(240, 118); g.lineTo(784, 112); g.stroke();
  lines.forEach((ln, i) => chalkText(g, ln, 120, 200 + i * 74, 46));
  return tex(c);
}

export function lingoPoster(terms) {
  const [c, g] = canvas(512, 768);
  g.fillStyle = '#e8dfc8'; g.fillRect(0, 0, 512, 768);
  grime(g, 512, 768, 25, 'rgba(120,90,40,0.15)', 140);
  speckle(g, 512, 768, 3000, false);
  g.fillStyle = '#9e1a12';
  g.font = 'bold 64px Impact,"Arial Black",sans-serif';
  g.textAlign = 'center';
  g.fillText('THE LINGO', 256, 80);
  g.fillStyle = '#1b1712';
  g.font = '600 26px Georgia,serif';
  g.textAlign = 'left';
  terms.slice(0, 15).forEach((t, i) => g.fillText('\u2022 ' + t, 46, 140 + i * 40));
  g.font = 'italic 22px Georgia,serif';
  g.fillText('\u2026and more. Tap the poster.', 46, 744);
  return tex(c);
}

export function banner() {
  const [c, g] = canvas(1024, 256);
  g.fillStyle = '#8f140e'; g.fillRect(0, 0, 1024, 256);
  grime(g, 1024, 256, 30, 'rgba(0,0,0,0.2)', 120);
  g.strokeStyle = '#d4a63a'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = '#e8bc4a';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 120px "Noto Sans Thai","Thonburi","Leelawadee UI","Leelawadee",Tahoma,sans-serif';
  g.fillText('มวยไทย', 512, 112);
  g.font = 'bold 46px Impact,"Arial Black",sans-serif';
  g.fillText('VIRTUAL GYM', 512, 204);
  return tex(c);
}

export function sign(text, sub = '', bg = '#141414', fg = '#efe7d6', accent = '#d8261b') {
  const [c, g] = canvas(512, 192);
  g.fillStyle = bg; g.fillRect(0, 0, 512, 192);
  grime(g, 512, 192, 10, 'rgba(255,255,255,0.05)', 80);
  g.fillStyle = accent; g.fillRect(0, 0, 512, 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 72;
  do { g.font = `bold ${size}px Impact,"Arial Black",sans-serif`; size -= 4; } while (g.measureText(text).width > 470 && size > 20);
  g.fillText(text, 256, sub ? 82 : 100);
  if (sub) { g.font = '600 30px system-ui,sans-serif'; g.globalAlpha = 0.75; g.fillText(sub, 256, 150); g.globalAlpha = 1; }
  return tex(c);
}

export function paperSheet(lines) {
  const [c, g] = canvas(384, 512);
  g.fillStyle = '#f1ede2'; g.fillRect(0, 0, 384, 512);
  g.strokeStyle = 'rgba(60,90,160,0.35)'; g.lineWidth = 2;
  for (let y = 90; y < 512; y += 34) { g.beginPath(); g.moveTo(16, y); g.lineTo(368, y); g.stroke(); }
  g.fillStyle = '#1b1712'; g.font = 'bold 40px Impact,"Arial Black",sans-serif'; g.textAlign = 'center';
  g.fillText(lines[0], 192, 62);
  g.font = '600 24px "Comic Sans MS","Marker Felt",cursive'; g.textAlign = 'left';
  lines.slice(1).forEach((l, i) => g.fillText(l, 30, 118 + i * 34));
  return tex(c);
}

// Seven-segment-ish timer face. Returns {texture, draw(text, color)}.
export function timerFace() {
  const [c, g] = canvas(512, 192);
  const t = tex(c);
  function draw(text, label, color = '#ff3b2e') {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, 512, 192);
    g.fillStyle = '#1a1a1a'; g.fillRect(10, 10, 492, 172);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 120px "Courier New",monospace';
    g.fillStyle = 'rgba(255,60,40,0.08)'; g.fillText('88:88', 256, 92);
    g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 18;
    g.fillText(text, 256, 92);
    g.shadowBlur = 0;
    g.font = 'bold 30px system-ui,sans-serif'; g.fillStyle = '#d8d2c4';
    g.fillText(label, 256, 160);
    t.needsUpdate = true;
  }
  draw('3:00', 'ROUND TIMER');
  return { texture: t, draw };
}

export function windowGlow() {
  const [c, g] = canvas(256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#fff2d6'); gr.addColorStop(1, '#f1c88a');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#2a2622';
  g.fillRect(124, 0, 8, 256); g.fillRect(0, 124, 256, 8);
  g.strokeStyle = '#2a2622'; g.lineWidth = 14; g.strokeRect(0, 0, 256, 256);
  grime(g, 256, 256, 12, 'rgba(90,70,40,0.25)', 60);
  return tex(c);
}

export function dustSprite() {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,248,230,1)');
  gr.addColorStop(1, 'rgba(255,248,230,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c);
}

export function beamGradient() {
  const [c, g] = canvas(64, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,236,200,0.55)');
  gr.addColorStop(1, 'rgba(255,236,200,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  return tex(c);
}

// Striped gym towel, a bit grubby.
export function towel() {
  const [c, g] = canvas(128, 256);
  g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#9e1510'; g.fillRect(0, 22, 128, 10); g.fillRect(0, 224, 128, 10);
  grime(g, 128, 256, 18, 'rgba(90,70,50,0.12)', 40);
  return tex(c);
}

// Dark worn patch for the floor where people work.
export function scuff() {
  const [c, g] = canvas(256, 256);
  for (let i = 0; i < 26; i++) {
    const x = 128 + (Math.random() - 0.5) * 120, y = 128 + (Math.random() - 0.5) * 120, r = 30 + Math.random() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(10,7,5,0.16)'); gr.addColorStop(1, 'rgba(10,7,5,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  return tex(c);
}

// Ink on a tee: two lines on a clear background.
export function printText(top, bottom, ink) {
  const [c, g] = canvas(256, 128);
  g.textAlign = 'center'; g.fillStyle = ink;
  g.font = 'bold 44px "Noto Sans Thai","Thonburi","Leelawadee UI",Tahoma,sans-serif'; g.fillText(top, 128, 54);
  g.font = '34px Impact,"Arial Black",sans-serif'; g.fillText(bottom, 128, 104);
  return tex(c);
}

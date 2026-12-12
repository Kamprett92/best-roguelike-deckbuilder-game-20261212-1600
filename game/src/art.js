// Canvas art for REMPAH: painted sky/sea, islands, the player's brig,
// enemy portraits and the fanned hand of cards. All vector, no assets.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function skySea(ctx, W, H, t, mood = 'day') {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (mood === 'boss') { sky.addColorStop(0, '#2b0f1e'); sky.addColorStop(0.6, '#7a1f2b'); sky.addColorStop(1, '#e2603a'); }
  else if (mood === 'dusk') { sky.addColorStop(0, '#27406e'); sky.addColorStop(0.6, '#b45a7a'); sky.addColorStop(1, '#f2a65a'); }
  else { sky.addColorStop(0, '#7fd4e8'); sky.addColorStop(0.6, '#bfeef2'); sky.addColorStop(1, '#fdf3d8'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.62);
  // sun / moon
  ctx.fillStyle = mood === 'day' ? '#fff3b0' : '#ffd9a0';
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,190,.35)';
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 68, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = mood === 'boss' ? 'rgba(60,20,30,.55)' : 'rgba(255,255,255,.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 240)) - 120;
    const cy = 46 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-36, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // distant volcano islands
  island(ctx, W * 0.14, H * 0.60, 210, mood);
  island(ctx, W * 0.90, H * 0.60, 150, mood);
  island(ctx, W * 0.55, H * 0.605, 110, mood);
  // sea
  const sea = ctx.createLinearGradient(0, H * 0.60, 0, H);
  if (mood === 'boss') { sea.addColorStop(0, '#5c2438'); sea.addColorStop(1, '#1d0f24'); }
  else { sea.addColorStop(0, '#1f9db4'); sea.addColorStop(0.5, '#14708f'); sea.addColorStop(1, '#0b4a68'); }
  ctx.fillStyle = sea; ctx.fillRect(0, H * 0.60, W, H * 0.40);
  // wave sparkles
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = H * 0.63 + ((i * 37) % (H * 0.34));
    const x = ((i * 173 + t * (18 + (i % 5) * 7)) % (W + 80)) - 40;
    const len = 16 + (i % 4) * 9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 4, x + len, y); ctx.stroke();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,50,70,.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 311 + t * 22) % (W + 100)) - 50;
    const by = 90 + (i % 3) * 44 + Math.sin(t * 2 + i) * 5;
    const f = Math.sin(t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + f); ctx.quadraticCurveTo(bx, by - 6, bx, by);
    ctx.quadraticCurveTo(bx, by - 6, bx + 11, by + f); ctx.stroke();
  }
}

function island(ctx, x, baseY, w, mood) {
  const h = w * 0.52;
  ctx.fillStyle = mood === 'boss' ? '#3a1626' : '#2e7d6b';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, baseY);
  ctx.quadraticCurveTo(x - w * 0.18, baseY - h, x, baseY - h);
  ctx.quadraticCurveTo(x + w * 0.2, baseY - h * 0.92, x + w / 2, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mood === 'boss' ? '#571f2e' : '#3f9d7f';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.3, baseY);
  ctx.quadraticCurveTo(x - w * 0.1, baseY - h * 0.8, x + w * 0.05, baseY - h * 0.86);
  ctx.quadraticCurveTo(x + w * 0.24, baseY - h * 0.5, x + w * 0.34, baseY);
  ctx.closePath(); ctx.fill();
  // palm silhouettes
  ctx.strokeStyle = mood === 'boss' ? '#2a0f1c' : '#1d5c4a'; ctx.lineWidth = 3;
  for (const s of [-0.32, 0.26]) {
    const px = x + w * s, py = baseY - h * 0.34;
    ctx.beginPath(); ctx.moveTo(px, py + 26); ctx.quadraticCurveTo(px + 4, py + 8, px + 9, py); ctx.stroke();
    for (let a = 0; a < 5; a++) {
      const ang = Math.PI * (0.08 + a * 0.21);
      ctx.beginPath(); ctx.moveTo(px + 9, py);
      ctx.quadraticCurveTo(px + 9 + Math.cos(ang) * 20, py - Math.sin(ang) * 16,
        px + 9 + Math.cos(ang) * 30, py - Math.sin(ang) * 8 + 7); ctx.stroke();
    }
  }
}

export function ship(ctx, x, y, s, t, hurt = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 4); ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 1.3) * 0.02 + hurt * 0.05);
  // hull
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-86, 0); ctx.lineTo(92, 0); ctx.lineTo(66, 38); ctx.quadraticCurveTo(0, 52, -58, 38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96602f'; ctx.fillRect(-86, -8, 178, 10);
  ctx.fillStyle = '#5d3719';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-52 + i * 27, 16, 6, 0, 7); ctx.fill(); }
  // spice cargo
  const sacks = ['#d94f30', '#e9a13b', '#7fb069', '#bc4749'];
  sacks.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(-58 + i * 24, -16, 13, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(-58 + i * 24, -22, 7, 4, 0, 0, 7); ctx.fill();
  });
  // masts + sails
  for (const [mx, mh] of [[-26, 128], [34, 104]]) {
    ctx.strokeStyle = '#5d3719'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(mx, -6); ctx.lineTo(mx, -mh); ctx.stroke();
    const billow = 16 + Math.sin(t * 2.2 + mx) * 4;
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath();
    ctx.moveTo(mx + 4, -mh + 6);
    ctx.quadraticCurveTo(mx + 44 + billow, -mh * 0.62, mx + 4, -26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(160,120,70,.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#d94f30';
    ctx.beginPath(); ctx.moveTo(mx, -mh); ctx.lineTo(mx + 30, -mh + 8); ctx.lineTo(mx, -mh + 17); ctx.closePath(); ctx.fill();
  }
  // captain
  ctx.font = '34px serif'; ctx.textAlign = 'center';
  ctx.fillText('🧕', 66, -18);
  ctx.restore();
}

export function enemyFigure(ctx, e, x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + e.seed) * 5); ctx.scale(s, s);
  if (e.flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 34 * e.flash; }
  // raft / rock base
  ctx.fillStyle = 'rgba(20,40,60,.35)';
  ctx.beginPath(); ctx.ellipse(0, 58, 74, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `hsl(${e.hue} 45% 34%)`;
  ctx.beginPath(); ctx.ellipse(0, 48, 62, 17, 0, 0, 7); ctx.fill();
  // body disc behind the portrait
  const g = ctx.createRadialGradient(-18, -34, 12, 0, 0, 78);
  g.addColorStop(0, `hsl(${e.hue} 78% 72%)`);
  g.addColorStop(1, `hsl(${e.hue} 62% 42%)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -6, 62, 0, 7); ctx.fill();
  ctx.strokeStyle = `hsl(${e.hue} 70% 26%)`; ctx.lineWidth = 4; ctx.stroke();
  ctx.font = '86px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(e.icon, 0, -4);
  ctx.restore();
}

const RARITY = { starter: '#8a94a6', common: '#e8e3d5', uncommon: '#57b8d6', rare: '#f2b33d' };
const TYPE_ICON = { attack: '⚔', skill: '✦', power: '♛' };

export function cardFace(ctx, card, x, y, w, h, opts = {}) {
  const { hover = false, playable = true, upgraded = false } = opts;
  ctx.save(); ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = hover ? 26 : 12; ctx.shadowOffsetY = hover ? 12 : 6;
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(1, '#f3e2c2');
  ctx.fillStyle = body; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = RARITY[card.rarity] || '#999'; ctx.lineWidth = hover ? 5 : 3.5;
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();
  if (!playable) { ctx.fillStyle = 'rgba(40,40,60,.42)'; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill(); }
  // art window
  const art = ctx.createLinearGradient(0, -h / 2 + 34, 0, 6);
  art.addColorStop(0, `hsl(${card.hue} 72% 74%)`); art.addColorStop(1, `hsl(${card.hue} 66% 46%)`);
  ctx.fillStyle = art; rr(ctx, -w / 2 + 9, -h / 2 + 36, w - 18, h * 0.34, 9); ctx.fill();
  ctx.font = `${Math.round(w * 0.42)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(card.icon, 0, -h / 2 + 36 + h * 0.17);
  // name
  ctx.fillStyle = '#33241a';
  ctx.font = `bold ${Math.max(13, w * 0.105)}px Georgia, serif`;
  wrapText(ctx, card.name + (upgraded ? '+' : ''), 0, -h / 2 + 19, w - 34, w * 0.115, 1);
  // cost orb
  ctx.fillStyle = '#1f7a8c'; ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, 17, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(String(card.cost), -w / 2 + 4, -h / 2 + 5);
  // type ribbon
  ctx.fillStyle = card.type === 'attack' ? '#bc4749' : card.type === 'power' ? '#7b5ea7' : '#2a9d8f';
  rr(ctx, -w * 0.30, 8, w * 0.60, 19, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(10, w * 0.075)}px Georgia, serif`;
  ctx.fillText(`${TYPE_ICON[card.type]} ${card.type.toUpperCase()}`, 0, 18);
  // rules text
  ctx.fillStyle = '#4a3423'; ctx.font = `${Math.max(12, w * 0.092)}px Georgia, serif`;
  wrapText(ctx, card.text, 0, 46, w - 20, w * 0.115, 4);
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 6) {
  const words = String(text).split(' ');
  const lines = []; let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return Math.min(lines.length, maxLines);
}

export function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10,20,30,.72)'; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) { rr(ctx, x - w / 2 + 2, y - h / 2 + 2, fw, h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = `bold ${h - 3}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
}

// Stormpier Tournament — painting. Poster-bright storm: deep teal sky,
// coral and amber against cream, hard shapes and thick outlines so every
// frame reads at a glance, even shrunk to a thumbnail.

export const W = 1280;
export const H = 720;
export const SEA_Y = 452;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(8,32,48,0.82)') {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,243,214,0.35)';
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = '#fff3d6', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawSky(ctx, t, flash) {
  const g = ctx.createLinearGradient(0, 0, 0, SEA_Y);
  g.addColorStop(0, '#123a5c');
  g.addColorStop(0.55, '#1b5e7a');
  g.addColorStop(1, '#2a9d8f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SEA_Y);
  // bruised storm clouds, drifting with the gust
  ctx.fillStyle = 'rgba(10,34,56,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 230 + t * 14) % (W + 320)) - 160;
    const cy = 38 + (i % 3) * 34;
    blob(ctx, cx, cy, 120 - (i % 3) * 18);
  }
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  ctx.beginPath(); ctx.arc(1138, 92, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,214,0.25)';
  ctx.beginPath(); ctx.arc(1138, 92, 52, 0, Math.PI * 2); ctx.fill();
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,250,220,${flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#fff7ae';
    ctx.lineWidth = 4;
    ctx.beginPath();
    let lx = 980, ly = 40;
    ctx.moveTo(lx, ly);
    for (let i = 0; i < 6; i++) { lx += (i % 2 ? -26 : 30); ly += 52; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  drawLighthouse(ctx, t);
}

function blob(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y + 8, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x - r * 0.5, y + 10, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLighthouse(ctx, t) {
  const x = 1196, base = SEA_Y + 6;
  ctx.fillStyle = '#0d2b40';
  ctx.beginPath();
  ctx.moveTo(x - 70, base); ctx.lineTo(x - 30, base - 46); ctx.lineTo(x + 44, base - 40);
  ctx.lineTo(x + 84, base); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f4f1de' : '#e63946';
    const wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, y = base - 44 - i * 34;
    ctx.beginPath();
    ctx.moveTo(x - wBot, y); ctx.lineTo(x + wBot, y);
    ctx.lineTo(x + wTop, y - 34); ctx.lineTo(x - wTop, y - 34);
    ctx.closePath(); ctx.fill();
  }
  const lampY = base - 44 - 5 * 34;
  ctx.fillStyle = '#123a5c';
  ctx.fillRect(x - 14, lampY - 26, 28, 26);
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.arc(x, lampY - 13, 8, 0, Math.PI * 2); ctx.fill();
  const sweep = Math.sin(t * 0.45) * 0.5;
  const grad = ctx.createLinearGradient(x, lampY - 13, x - 420, lampY + 60 + sweep * 90);
  grad.addColorStop(0, 'rgba(255,228,94,0.35)');
  grad.addColorStop(1, 'rgba(255,228,94,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, lampY - 13);
  ctx.lineTo(x - 430, lampY + 20 + sweep * 90);
  ctx.lineTo(x - 430, lampY + 110 + sweep * 90);
  ctx.closePath(); ctx.fill();
}

export function drawSea(ctx, t, zones) {
  const g = ctx.createLinearGradient(0, SEA_Y, 0, H);
  g.addColorStop(0, '#17708c');
  g.addColorStop(0.4, '#0f5570');
  g.addColorStop(1, '#08344d');
  ctx.fillStyle = g;
  ctx.fillRect(0, SEA_Y, W, H - SEA_Y);
  // zone bands on the water
  for (const z of zones) {
    ctx.fillStyle = z.color + '22';
    ctx.fillRect(z.x0, SEA_Y, z.x1 - z.x0, 196);
    ctx.strokeStyle = z.color + '88';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(z.x0, SEA_Y + 4); ctx.lineTo(z.x0, SEA_Y + 196); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, z.name, (z.x0 + z.x1) / 2, SEA_Y + 20, 15, z.color, 'center', 900);
  }
  // rolling wave crests
  for (let row = 0; row < 5; row++) {
    const y = SEA_Y + 16 + row * 52;
    ctx.strokeStyle = `rgba(190,240,250,${0.5 - row * 0.08})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * (1.6 + row * 0.3) + row * 2) * 5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // foam flecks
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + Math.sin(t + i) * 9) % W;
    const y = SEA_Y + 24 + ((i * 67) % 220);
    ctx.fillRect(x, y, 12 + (i % 4) * 5, 3);
  }
}

export function drawPier(ctx, t, crowdHeat) {
  // deck
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(0, 408, 452, 26);
  ctx.fillStyle = '#a06a42';
  for (let x = 6; x < 452; x += 42) ctx.fillRect(x, 408, 34, 26);
  ctx.fillStyle = '#6e452a';
  ctx.fillRect(0, 430, 452, 8);
  for (const px of [36, 150, 264, 378]) {
    ctx.fillStyle = '#5d3a22';
    ctx.fillRect(px, 434, 20, 190);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(px - 6, 560 + Math.sin(t * 2 + px) * 4, 32, 5);
  }
  // railing + bunting in the gust
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 344); ctx.lineTo(452, 344); ctx.stroke();
  for (let x = 10; x < 452; x += 64) { ctx.beginPath(); ctx.moveTo(x, 344); ctx.lineTo(x, 408); ctx.stroke(); }
  const flagColors = ['#ff6b6b', '#ffd166', '#2ec4b6', '#f4f1de', '#ff9f1c'];
  for (let i = 0; i < 13; i++) {
    const x = 18 + i * 34;
    const sway = Math.sin(t * 6 + i * 1.3) * (4 + crowdHeat * 5);
    ctx.fillStyle = flagColors[i % flagColors.length];
    ctx.beginPath();
    ctx.moveTo(x, 346); ctx.lineTo(x + 22, 346); ctx.lineTo(x + 11 + sway, 370);
    ctx.closePath(); ctx.fill();
  }
  drawCrowd(ctx, t, crowdHeat);
}

function drawCrowd(ctx, t, heat) {
  // the pier crowd: rows of bobbing silhouettes with scarves and umbrellas
  const coats = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#9b5de5', '#f15bb5', '#00bbf9'];
  for (let i = 0; i < 15; i++) {
    const x = 18 + i * 30;
    const bounce = Math.abs(Math.sin(t * (2.2 + heat * 4) + i * 1.7)) * (3 + heat * 9);
    const y = 404 - bounce;
    ctx.fillStyle = coats[i % coats.length];
    rr(ctx, x - 8, y - 20, 16, 24, 7); ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(x, y - 27, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = coats[(i + 3) % coats.length];
    ctx.fillRect(x - 8, y - 36, 16, 6);
    if (heat > 0.45) {
      ctx.strokeStyle = coats[i % coats.length];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 16); ctx.lineTo(x - 14, y - 34 - bounce);
      ctx.moveTo(x + 7, y - 16); ctx.lineTo(x + 14, y - 34 - bounce);
      ctx.stroke();
    }
  }
  // tournament banner
  ctx.save();
  ctx.translate(606, 208);
  ctx.rotate(Math.sin(t * 1.4) * 0.02);
  rr(ctx, -210, -32, 420, 64, 10);
  ctx.fillStyle = '#fff3d6'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#e63946'; ctx.stroke();
  text(ctx, 'STORMPIER TOURNAMENT', 0, -6, 27, '#123a5c', 'center', 900);
  text(ctx, 'five rounds · three rivals · one pier', 0, 17, 14, '#c73e54', 'center', 700);
  ctx.restore();
}

export function drawRain(ctx, t, wind) {
  ctx.strokeStyle = 'rgba(200,235,250,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const speed = 620 + (i % 5) * 90;
    const x = ((i * 149 + t * wind * 90) % (W + 120)) - 60;
    const y = (i * 211 + t * speed) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - wind * 7, y + 17);
  }
  ctx.stroke();
}

// One angler on the pier. pose: 'idle' | 'charge' | 'cast' | 'reel' | 'cheer'
// Returns the rod tip so the caller can draw the line from it.
export function drawAngler(ctx, x, y, coat, skin, pose, t, rodBend = 0, isYou = false) {
  const bob = Math.sin(t * 2.4 + x) * 2;
  const lean = pose === 'reel' ? -7 : pose === 'charge' ? 6 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  // boots and legs
  ctx.fillStyle = '#243447';
  ctx.fillRect(-13, -34, 10, 34);
  ctx.fillRect(4, -34, 10, 34);
  ctx.fillStyle = '#101c28';
  ctx.fillRect(-16, -5, 15, 6);
  ctx.fillRect(3, -5, 15, 6);
  // raincoat body
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17 + lean, 0);
  ctx.lineTo(-13 + lean, -72);
  ctx.quadraticCurveTo(0 + lean, -82, 14 + lean, -72);
  ctx.lineTo(18 + lean, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-3 + lean, -74, 5, 72);
  // head + sou'wester hat
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2 + lean, -88, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(2 + lean, -97, 21, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2 + lean, -98, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#123a5c';
  ctx.beginPath(); ctx.arc(8 + lean, -87, 2.2, 0, Math.PI * 2); ctx.fill();
  if (isYou) {
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(-6 + lean, -72); ctx.lineTo(12 + lean, -72); ctx.lineTo(3 + lean, -58);
    ctx.closePath(); ctx.fill();
  }
  // arms + rod
  const handX = 20 + lean, handY = pose === 'charge' ? -66 : -56;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8 + lean, -66); ctx.lineTo(handX, handY); ctx.stroke();
  let tipX, tipY;
  if (pose === 'cheer') {
    ctx.beginPath(); ctx.moveTo(-8 + lean, -66); ctx.lineTo(-24, -98); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10 + lean, -66); ctx.lineTo(28, -100); ctx.stroke();
    tipX = handX + 40; tipY = handY - 90;
  } else {
    const ang = pose === 'charge' ? -2.25 : pose === 'cast' ? -0.7 : -0.95;
    const len = 118;
    tipX = handX + Math.cos(ang) * len;
    tipY = handY + Math.sin(ang) * len + rodBend * 46;
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX - 14, handY + 10);
    ctx.quadraticCurveTo(handX + Math.cos(ang) * len * 0.55, handY + Math.sin(ang) * len * 0.55,
      tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(handX + 4, handY + 8, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { x: x + tipX, y: y + bob + tipY, handX: x + handX, handY: y + bob + handY };
}

// A fish with its species' shape and markings. flip = -1 faces left.
export function drawFish(ctx, s, x, y, size, flip = 1, wiggle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.08);
  const L = size, Hh = size * 0.42;
  if (s.shape === 'squid') {
    ctx.fillStyle = s.body;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh, L * 0.42, -Hh * 0.25);
    ctx.quadraticCurveTo(L * 0.55, 0, L * 0.42, Hh * 0.25);
    ctx.quadraticCurveTo(-L * 0.1, Hh, -L * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = s.fin; ctx.lineWidth = size * 0.07; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.48, -Hh * 0.3 + i * Hh * 0.16);
      ctx.quadraticCurveTo(-L * 0.75, -Hh * 0.5 + i * Hh * 0.3 + Math.sin(wiggle + i) * 6,
        -L * 0.92, -Hh * 0.2 + i * Hh * 0.22);
      ctx.stroke();
    }
  } else if (s.shape === 'ray') {
    ctx.fillStyle = s.body;
    const flap = Math.sin(wiggle * 1.4) * Hh * 0.35;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(0, -Hh - flap, -L * 0.55, -Hh * 0.2);
    ctx.quadraticCurveTo(-L * 0.2, Hh * 0.5, L * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = s.fin; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.9, Hh * 0.4, -L * 1.05, -Hh * 0.3); ctx.stroke();
  } else if (s.shape === 'eel') {
    ctx.strokeStyle = s.body;
    ctx.lineWidth = Hh * 0.62; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = L * 0.55 - (i / 20) * L * 1.25;
      const py = Math.sin(wiggle * 2 + i * 0.55) * Hh * 0.4;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = s.fin;
    ctx.beginPath();
    ctx.moveTo(L * 0.62, -Hh * 0.18); ctx.lineTo(L * 0.4, 0); ctx.lineTo(L * 0.62, Hh * 0.18);
    ctx.closePath(); ctx.fill();
  } else {
    // classic fish body; marlin and whale stretch it
    const stretch = s.shape === 'marlin' ? 1.35 : s.shape === 'whale' ? 1.15 : 1;
    const tailSway = Math.sin(wiggle * 2.2) * Hh * 0.3;
    ctx.fillStyle = s.fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42 * stretch, 0);
    ctx.lineTo(-L * 0.72 * stretch, -Hh * 0.75 + tailSway);
    ctx.lineTo(-L * 0.64 * stretch, 0);
    ctx.lineTo(-L * 0.72 * stretch, Hh * 0.75 + tailSway);
    ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, -Hh, 0, Hh);
    g.addColorStop(0, s.body);
    g.addColorStop(0.62, s.body);
    g.addColorStop(1, s.belly);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5 * stretch, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh, L * 0.34 * stretch, -Hh * 0.42);
    ctx.quadraticCurveTo(L * 0.58 * stretch, 0, L * 0.34 * stretch, Hh * 0.42);
    ctx.quadraticCurveTo(-L * 0.1, Hh, -L * 0.5 * stretch, 0);
    ctx.fill();
    // dorsal + pectoral fins
    ctx.fillStyle = s.fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -Hh * 0.72);
    ctx.quadraticCurveTo(L * 0.02, -Hh * 1.25, L * 0.2, -Hh * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.08, Hh * 0.3);
    ctx.quadraticCurveTo(-L * 0.08, Hh * 0.95, -L * 0.22, Hh * 0.42);
    ctx.closePath(); ctx.fill();
    if (s.shape === 'marlin') {
      ctx.strokeStyle = s.fin; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L * 0.55 * stretch, -2); ctx.lineTo(L * 1.05 * stretch, -Hh * 0.2); ctx.stroke();
    }
    drawMarkings(ctx, s, L, Hh, stretch);
  }
  // eye + mouth
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.34, -Hh * 0.18, Math.max(3, size * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222f';
  ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.18, Math.max(1.8, size * 0.03), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,47,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(L * 0.46, Hh * 0.08, size * 0.07, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawMarkings(ctx, s, L, Hh, stretch) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-L * 0.5 * stretch, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh, L * 0.34 * stretch, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.58 * stretch, 0, L * 0.34 * stretch, Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.1, Hh, -L * 0.5 * stretch, 0);
  ctx.clip();
  ctx.fillStyle = s.fin;
  ctx.strokeStyle = s.fin;
  if (s.mark === 'stripe') {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-L * 0.5 * stretch, -Hh * 0.16, L * 1.1 * stretch, Hh * 0.3);
  } else if (s.mark === 'bars') {
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.34 + i * L * 0.2, -Hh, L * 0.09, Hh * 2);
  } else if (s.mark === 'dots' || s.mark === 'spot') {
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.32 + (i % 4) * L * 0.2, -Hh * 0.4 + Math.floor(i / 4) * Hh * 0.7, L * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.mark === 'patch') {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.ellipse(-L * 0.05, -Hh * 0.25, L * 0.2, Hh * 0.42, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L * 0.3, Hh * 0.3, L * 0.13, Hh * 0.3, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (s.mark === 'zigzag') {
    ctx.lineWidth = Hh * 0.22;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = -L * 0.45 + i * L * 0.16;
      const py = (i % 2 ? -1 : 1) * Hh * 0.34;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (s.mark === 'moon') {
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(0, -Hh * 0.2, L * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.body;
    ctx.beginPath(); ctx.arc(L * 0.06, -Hh * 0.28, L * 0.11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawBobber(ctx, x, y, t, biteDip = 0) {
  const bobY = y + Math.sin(t * 3 + x * 0.05) * 3 + biteDip;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 20 + Math.sin(t * 2.4) * 4, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(x, bobY, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(x, bobY, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#123a5c';
  ctx.fillRect(x - 1.5, bobY - 17, 3, 9);
  return bobY - 12;
}

export function splash(ctx, x, y, strength, t) {
  ctx.strokeStyle = 'rgba(230,250,255,0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y, (16 + i * 15) * strength + Math.sin(t * 5 + i) * 3, 5 + i * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,252,255,0.9)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI - Math.PI;
    const d = strength * (26 + (i % 4) * 9);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

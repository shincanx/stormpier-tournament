// Stormpier Tournament — a five-round pier fishing tournament in a storm.
// You against three rival anglers, live standings, a quest species with a
// combo multiplier, gusts that own your cast, and a crowd that roars for
// rare fish. Hold-release casting, a perfect-hook timing ring, and a
// tension reel where the fish surges and the line can snap.
//
// Controls: mouse or SPACE hold/release to cast, hook and reel;
// arrow keys or mouse aim; 1-3 draft; P pause, M mute, H help.

import { SPECIES, RIVALS, UPGRADES, ROUND_NAMES, ZONES, RARITY_COLOR, pickSpecies, zoneOf } from './species.js';
import { Sfx } from './sound.js';
import {
  W, H, SEA_Y, rr, panel, text, drawSky, drawSea, drawPier, drawRain,
  drawAngler, drawFish, drawBobber, splash,
} from './paint.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7);
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const rand = (a, b) => a + rng() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const YOU = { name: 'YOU', color: '#2ec4b6', coat: '#177e89', x: 424 };
const G = {
  phase: 'title', t: 0, round: 1, roundTime: 40, paused: false, help: false,
  score: 0, combo: 0, crowd: 0.25, crowdSurge: false, catches: [], best: null,
  quest: SPECIES[5], wind: 0.4, windTarget: 0.4, windTimer: 5, gust: 0,
  upgrades: {}, draftChoices: [], flash: 0, lightningTimer: 7,
  state: 'aim', stateT: 0, power: 0, aim: 0, lure: null, bobberX: 760,
  biteIn: 0, nibble: 0, ring: 0, fish: null, fishKg: 0, distance: 100,
  tension: 0, surge: 0, surgeWarn: 0, holding: false, hookQuality: '',
  message: '', messageT: 0, banner: '', bannerT: 0, caughtCard: null,
  rivals: RIVALS.map((r, i) => ({
    ...r, x: [246, 308, 366][i], score: 0, cycle: rand(2, 6), pose: 'idle',
    bubble: '', bubbleT: 0, bobberX: [560, 830, 1060][i], best: 0,
  })),
  particles: [], floaters: [], mouseX: 800, mouseY: 300,
  bestScore: Number(localStorage.getItem('stormpier-best') || 0),
};

function say(msg, dur = 2.2) { G.message = msg; G.messageT = dur; }
function banner(msg, dur = 2.4) { G.banner = msg; G.bannerT = dur; }
function up(id) { return G.upgrades[id] || 0; }

function newQuest() {
  const pool = SPECIES.filter((s) => s.rarity !== 'common');
  G.quest = pool[Math.floor(rng() * pool.length)];
}

function startTournament() {
  G.score = 0; G.combo = 0; G.crowd = 0.25; G.crowdSurge = false;
  G.catches = []; G.best = null; G.upgrades = {}; G.round = 1;
  for (const r of G.rivals) { r.score = 0; r.cycle = rand(2.5, 6); r.best = 0; }
  startRound();
}

function startRound() {
  G.phase = 'play';
  G.roundTime = 40;
  G.state = 'aim'; G.stateT = 0; G.fish = null; G.caughtCard = null;
  newQuest();
  banner(`ROUND ${G.round} — ${ROUND_NAMES[G.round - 1]}`, 2.6);
  say(`Quest: catch a ${G.quest.name} for combo points!`, 3.4);
}

function endRound() {
  if (G.round >= 5) {
    G.phase = 'podium';
    sfx.fanfare(); sfx.crowd();
    if (G.score > G.bestScore) {
      G.bestScore = G.score;
      localStorage.setItem('stormpier-best', String(G.score));
    }
    confetti(160);
    return;
  }
  const pool = [...UPGRADES];
  G.draftChoices = [];
  for (let i = 0; i < 3; i++) G.draftChoices.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  G.phase = 'draft';
  sfx.draft();
}

function pickDraft(i) {
  const u = G.draftChoices[i];
  if (!u) return;
  G.upgrades[u.id] = up(u.id) + 1;
  G.round++;
  startRound();
  say(`${u.name} equipped!`, 2.6);
}

function standings() {
  return [{ name: 'YOU', score: G.score, color: YOU.color },
    ...G.rivals.map((r) => ({ name: r.name, score: r.score, color: r.color }))]
    .sort((a, b) => b.score - a.score);
}

// ---------- the fishing loop ----------

function releaseCast() {
  const p = G.power;
  const ang = -0.72 + G.aim * 0.35;
  const speed = 330 + p * 430;
  G.lure = {
    x: YOU.x + 92, y: 300,
    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
  };
  G.state = 'cast'; G.stateT = 0;
  sfx.cast();
}

function lureLands() {
  G.bobberX = clamp(G.lure.x, 462, 1252);
  G.lure = null;
  G.state = 'wait'; G.stateT = 0;
  const zone = zoneOf(G.bobberX);
  G.biteIn = rand(1.4, 3.4) / (1 + up('speed') * 0.35) * (zone === 2 ? 1.25 : 1);
  G.nibble = 0;
  sfx.splash(zone === 2);
  burst(G.bobberX, SEA_Y + 8, 14, '#dff6ff');
  say(`${ZONES[zone].name} water. Watch the bobber…`, 1.8);
}

function startBite() {
  G.state = 'bite'; G.stateT = 0; G.ring = 1;
  const zone = zoneOf(G.bobberX);
  G.fish = pickSpecies(rng, zone, up('luck') * 0.5, up('bait') ? G.quest.id : null);
  if (up('bait') && rng() < 0.3) G.fish = G.quest;
  G.fishKg = rand(G.fish.kg[0], G.fish.kg[1]);
  sfx.bite();
}

function hook(quality) {
  G.hookQuality = quality;
  G.state = 'reel'; G.stateT = 0;
  G.distance = quality === 'PERFECT' ? 72 : 100;
  G.tension = quality === 'PERFECT' ? 18 : 32;
  G.surge = 0; G.surgeWarn = rand(1.2, 2.4);
  if (quality === 'PERFECT') { sfx.perfect(); banner('PERFECT HOOK!', 1.4); addCrowd(0.16); }
  else say('Hooked! Hold to reel — ease off on a SURGE.', 2.4);
}

function fishEscapes(why) {
  G.state = 'aim'; G.stateT = 0; G.fish = null; G.combo = 0;
  say(why, 2.4);
}

function landCatch() {
  const s = G.fish;
  const weightBonus = 0.7 + (G.fishKg - s.kg[0]) / Math.max(0.01, s.kg[1] - s.kg[0]) * 0.8;
  let pts = Math.round(s.points * weightBonus);
  const isQuest = s.id === G.quest.id;
  if (isQuest) { G.combo++; pts = Math.round(pts * (1 + G.combo * 0.5)); }
  else G.combo = 0;
  if (G.hookQuality === 'PERFECT') pts = Math.round(pts * 1.25);
  if (G.crowdSurge) { pts *= 2; G.crowdSurge = false; banner('CROWD SURGE ×2!', 1.8); }
  G.score += pts;
  const entry = { name: s.name, kg: G.fishKg, pts, rarity: s.rarity, quest: isQuest };
  G.catches.unshift(entry);
  if (!G.best || pts > G.best.pts) G.best = entry;
  G.caughtCard = { species: s, kg: G.fishKg, pts, quest: isQuest, combo: G.combo };
  G.state = 'caught'; G.stateT = 0;
  const rare = ['rare', 'epic', 'legendary'].includes(s.rarity);
  sfx.catchJingle(rare);
  sfx.splash(true);
  addCrowd({ common: 0.05, uncommon: 0.1, rare: 0.24, epic: 0.4, legendary: 0.65 }[s.rarity]);
  if (rare) { confetti(90); sfx.crowd(); }
  floater(YOU.x + 120, 250, `+${pts}`, RARITY_COLOR[s.rarity], 34);
  G.fish = null;
}

function addCrowd(amount) {
  G.crowd = clamp(G.crowd + amount * (1 + up('crowd')), 0, 1);
  if (G.crowd >= 1 && !G.crowdSurge) {
    G.crowdSurge = true; G.crowd = 0.35;
    banner('THE CROWD IS ROARING — NEXT CATCH ×2!', 2.4);
    sfx.crowd(); confetti(70);
  }
}

function burst(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: rand(-90, 90), vy: rand(-190, -40), life: rand(0.4, 0.9),
      color, size: rand(2, 5), grav: 520,
    });
  }
}

function confetti(n) {
  const colors = ['#ff6b6b', '#ffd166', '#2ec4b6', '#f4f1de', '#ff9f1c', '#6ec3ff'];
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: rand(0, 700), y: rand(-30, 240), vx: rand(-40, 130), vy: rand(30, 150),
      life: rand(1.2, 2.6), color: colors[i % colors.length], size: rand(3, 7), grav: 130,
    });
  }
}

function floater(x, y, str, color, size = 24) {
  G.floaters.push({ x, y, str, color, size, life: 1.6 });
}

// ---------- rivals ----------

function updateRivals(dt) {
  for (const r of G.rivals) {
    r.cycle -= dt * r.pace;
    r.bubbleT = Math.max(0, r.bubbleT - dt);
    if (r.cycle > 4.2) r.pose = 'charge';
    else if (r.cycle > 3.4) r.pose = 'cast';
    else if (r.cycle > 1.1) r.pose = 'idle';
    else r.pose = 'reel';
    if (r.cycle <= 0) {
      r.cycle = rand(5.5, 9);
      r.bobberX = rand(520, 1180);
      if (rng() < r.skill + 0.25) {
        const s = pickSpecies(rng, zoneOf(r.bobberX), 0.15, null);
        const pts = Math.round(s.points * rand(0.7, 1.4));
        r.score += pts;
        r.best = Math.max(r.best, pts);
        r.pose = 'cheer';
        r.bubble = `${s.name} +${pts}`;
        r.bubbleT = 2.6;
        burst(r.bobberX, SEA_Y + 6, 10, '#dff6ff');
        if (pts > 400) { r.bubble = r.lines[Math.floor(rng() * r.lines.length)]; sfx.crowd(); }
      } else {
        r.bubble = rng() < 0.5 ? 'It slipped off!' : r.lines[Math.floor(rng() * r.lines.length)];
        r.bubbleT = 2.2;
      }
    }
  }
}

// ---------- update ----------

function update(dt) {
  G.t += dt;
  G.flash = Math.max(0, G.flash - dt * 3);
  G.lightningTimer -= dt;
  if (G.lightningTimer <= 0) {
    G.lightningTimer = rand(6, 14);
    G.flash = 1;
    if (G.phase === 'play') sfx.thunder();
  }
  G.messageT = Math.max(0, G.messageT - dt);
  G.bannerT = Math.max(0, G.bannerT - dt);
  for (const p of G.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const f of G.floaters) { f.life -= dt; f.y -= 42 * dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);
  if (SHOT || G.paused) return;

  // wind wanders; sometimes a gust shoves it hard
  G.windTimer -= dt;
  if (G.windTimer <= 0) {
    G.windTimer = rand(4, 7);
    G.windTarget = rand(-1, 1);
    if (rng() < 0.3) {
      G.windTarget = (rng() < 0.5 ? -1 : 1) * rand(0.75, 1);
      G.gust = 2.2;
      if (G.phase === 'play') banner(G.windTarget > 0 ? 'GUST → pushing casts right!' : '← GUST pushing casts left!', 1.8);
    }
  }
  G.gust = Math.max(0, G.gust - dt);
  G.wind += (G.windTarget - G.wind) * dt * 0.8;

  if (G.phase !== 'play') return;
  G.roundTime -= dt;
  if (G.roundTime <= 0) { endRound(); return; }
  updateRivals(dt);
  G.stateT += dt;

  if (G.state === 'charge') {
    G.power = clamp(G.power + dt / (1.15 / (1 + up('speed') * 0.3)), 0, 1);
  } else if (G.state === 'cast' && G.lure) {
    const l = G.lure;
    l.vy += 760 * dt;
    l.vx += G.wind * 260 * dt;
    l.x += l.vx * dt; l.y += l.vy * dt;
    if (l.y >= SEA_Y + 10) lureLands();
  } else if (G.state === 'wait') {
    G.biteIn -= dt;
    G.nibble = Math.max(0, G.nibble - dt * 3);
    if (G.biteIn < 0.9 && rng() < dt * 2.2) { G.nibble = 1; sfx.tone(900, 0.06, 'sine', 0.05); }
    if (G.biteIn <= 0) startBite();
  } else if (G.state === 'bite') {
    G.ring -= dt / 1.05;
    if (G.ring <= 0) fishEscapes('Too slow — it spat the hook!');
  } else if (G.state === 'reel' && G.fish) {
    const fight = G.fish.fight;
    G.surgeWarn -= dt;
    if (G.surgeWarn <= 0 && G.surge <= 0) {
      G.surge = rand(0.9, 1.5);
      G.surgeWarn = rand(1.6, 3.2) / fight;
      sfx.surge();
    }
    G.surge = Math.max(0, G.surge - dt);
    const surging = G.surge > 0;
    if (G.holding) {
      G.distance -= dt * 15 * (1 + up('rod') * 0.3) * (surging ? 0.25 : 1);
      G.tension += dt * (surging ? 46 * fight : 13) / (1 + up('rod') * 0.25 + up('line') * 0.3);
      if (rng() < dt * 14) sfx.reelTick();
    } else {
      G.tension -= dt * (26 + up('line') * 16);
      G.distance += dt * (surging ? 7 * fight : 1.6);
    }
    G.tension = clamp(G.tension, 0, 104);
    G.distance = clamp(G.distance, 0, 118);
    if (G.tension >= 100) {
      sfx.snap();
      banner('LINE SNAPPED!', 1.8);
      fishEscapes('The line snapped under the surge!');
    } else if (G.distance >= 116) {
      fishEscapes('It ran for the storm line and shook free!');
    } else if (G.distance <= 0) {
      landCatch();
    }
  } else if (G.state === 'caught') {
    if (G.stateT > 2.6) { G.state = 'aim'; G.caughtCard = null; }
  }
}

function press() {
  sfx.wake();
  if (G.phase === 'title') { startTournament(); return; }
  if (G.phase === 'podium') { G.phase = 'title'; return; }
  if (G.phase !== 'play' || G.paused) return;
  G.holding = true;
  if (G.state === 'aim') { G.state = 'charge'; G.power = 0; G.stateT = 0; }
  else if (G.state === 'bite') {
    if (G.ring > 0.34 && G.ring < 0.58) hook('PERFECT');
    else if (G.ring <= 0.9) hook('GOOD');
    else fishEscapes('Struck too early — gone!');
  } else if (G.state === 'caught') {
    G.state = 'aim'; G.caughtCard = null;
  }
}

function release() {
  G.holding = false;
  if (G.phase === 'play' && G.state === 'charge' && !G.paused) releaseCast();
}

// ---------- drawing ----------

function drawScene() {
  drawSky(ctx, G.t, G.flash);
  drawSea(ctx, G.t, ZONES);
  drawPier(ctx, G.t, G.crowd);
  // rival bobbers and lines
  for (const r of G.rivals) {
    if (G.phase === 'play' && r.pose !== 'cheer') {
      const tip = { x: r.x + 74, y: 322 };
      ctx.strokeStyle = 'rgba(255,243,214,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + r.bobberX) / 2, SEA_Y - 30, r.bobberX, SEA_Y + 6);
      ctx.stroke();
      drawBobber(ctx, r.bobberX, SEA_Y + 8, G.t + r.x);
    }
  }
  for (const r of G.rivals) {
    drawAngler(ctx, r.x, 408, r.coat, '#e8b08a', G.phase === 'play' ? r.pose : 'idle', G.t + r.x, r.pose === 'reel' ? 0.5 : 0);
    text(ctx, r.name, r.x, 428, 13, r.color, 'center');
    if (r.bubbleT > 0) {
      const w = Math.max(110, r.bubble.length * 7.4);
      panel(ctx, r.x - w / 2 + 20, 238, w, 34, 'rgba(255,243,214,0.95)');
      text(ctx, r.bubble, r.x + 20, 256, 14, '#123a5c', 'center', 700);
    }
  }
  const pose = G.state === 'charge' ? 'charge'
    : G.state === 'cast' ? 'cast'
    : G.state === 'reel' ? 'reel'
    : G.state === 'caught' ? 'cheer' : 'idle';
  const bend = G.state === 'reel' ? G.tension / 130 : G.state === 'charge' ? G.power * 0.4 : 0;
  const tip = drawAngler(ctx, YOU.x, 408, YOU.coat, '#f2c49b', pose, G.t, bend, true);
  text(ctx, 'YOU', YOU.x, 428, 14, '#2ec4b6', 'center', 900);
  drawPlayerLine(tip);
  drawRain(ctx, G.t, G.wind);
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.str, f.x, f.y, f.size, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
}

function drawPlayerLine(tip) {
  ctx.strokeStyle = 'rgba(255,250,230,0.9)';
  ctx.lineWidth = 2;
  if (G.state === 'charge') {
    // dotted trajectory preview, wind drift included
    const ang = -0.72 + G.aim * 0.35;
    const speed = 330 + G.power * 430;
    let x = YOU.x + 92, y = 300, vx = Math.cos(ang) * speed, vy = Math.sin(ang) * speed;
    ctx.fillStyle = 'rgba(255,209,102,0.95)';
    for (let i = 0; i < 80; i++) {
      vy += 760 * 0.028; vx += G.wind * 260 * 0.028;
      x += vx * 0.028; y += vy * 0.028;
      if (y > SEA_Y + 10) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, SEA_Y + 12, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    text(ctx, ZONES[zoneOf(x)].name, x, SEA_Y + 36, 15, ZONES[zoneOf(x)].color, 'center', 900);
  } else if (G.state === 'cast' && G.lure) {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(G.lure.x, G.lure.y); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(G.lure.x, G.lure.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(G.lure.x, G.lure.y - 5, 4, 0, Math.PI * 2); ctx.fill();
  } else if (['wait', 'bite'].includes(G.state)) {
    const dip = G.state === 'bite' ? 14 : G.nibble * 7;
    const top = drawBobber(ctx, G.bobberX, SEA_Y + 8, G.t, dip);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobberX) / 2, SEA_Y - 46, G.bobberX, top);
    ctx.stroke();
    // fish shadow closing in under the bobber
    const shadow = SPECIES[3];
    ctx.globalAlpha = 0.4;
    drawFish(ctx, { ...shadow, body: '#0a2e44', belly: '#0a2e44', fin: '#0a2e44' },
      G.bobberX - 60 + Math.sin(G.t * 1.6) * 34, SEA_Y + 62, 92, 1, G.t * 3);
    ctx.globalAlpha = 1;
    if (G.state === 'bite') drawHookRing();
  } else if (G.state === 'reel' && G.fish) {
    const frac = G.distance / 100;
    const fx = 452 + frac * (G.bobberX - 452);
    const leap = Math.max(0, Math.sin(G.t * 2.6)) ** 3;
    const fy = SEA_Y + 26 - leap * 120;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) - 24, fx + 34, fy - 8);
    ctx.stroke();
    if (leap < 0.25) splash(ctx, fx, SEA_Y + 12, 1.1, G.t);
    drawFish(ctx, G.fish, fx, fy, 66 + G.fishKg * 7, -1, G.t * 7);
    if (G.surge > 0) {
      text(ctx, 'SURGE — EASE OFF!', fx, fy - 74, 26, '#ff6b6b', 'center', 900);
    } else if (G.surgeWarn < 0.55) {
      text(ctx, 'it is gathering…', fx, fy - 66, 18, '#ffd166', 'center', 800);
    }
  } else if (G.state === 'caught' && G.caughtCard) {
    const s = G.caughtCard.species;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(YOU.x + 118, 286); ctx.stroke();
    drawFish(ctx, s, YOU.x + 150, 306, Math.min(150, 84 + G.caughtCard.kg * 4), -1, G.t * 9);
  }
}

function drawHookRing() {
  const x = G.bobberX, y = SEA_Y - 66;
  text(ctx, 'STRIKE!', x, y - 74, 30, '#ffd166', 'center', 900);
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,243,214,0.85)';
  ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2ec4b6';
  ctx.beginPath(); ctx.arc(x, y, 46 * 0.46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ff6b6b';
  ctx.beginPath(); ctx.arc(x, y, Math.max(4, 46 * G.ring), 0, Math.PI * 2); ctx.stroke();
}

function bar(x, y, w, h, frac, color, label, labelColor = '#fff3d6') {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(6,26,40,0.75)'; ctx.fill();
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
    ctx.fillStyle = color; ctx.fill();
  }
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 1, 14, labelColor, 'center', 900);
}

function drawHud() {
  panel(ctx, 0, 0, W, 58, 'rgba(8,32,48,0.88)');
  text(ctx, 'STORMPIER', 18, 29, 24, '#ffd166', 'left', 900);
  text(ctx, `ROUND ${G.round}/5 · ${ROUND_NAMES[G.round - 1]}`, 196, 29, 18, '#fff3d6');
  bar(470, 17, 240, 24, G.roundTime / 40, G.roundTime < 8 ? '#ff6b6b' : '#2ec4b6',
    `${Math.ceil(G.roundTime)}s`);
  text(ctx, `SCORE ${G.score}`, 742, 29, 22, '#fff3d6', 'left', 900);
  if (G.combo > 0) text(ctx, `COMBO ×${(1 + G.combo * 0.5).toFixed(1)}`, 902, 29, 16, '#ffd166', 'left', 900);
  // wind gauge
  text(ctx, 'WIND', 1064, 20, 13, '#bfe6f2', 'center');
  rr(ctx, 1014, 30, 100, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  ctx.fillStyle = Math.abs(G.wind) > 0.7 ? '#ff6b6b' : '#ffd166';
  const wx = 1064 + G.wind * 42;
  ctx.beginPath();
  ctx.moveTo(wx, 30); ctx.lineTo(wx + (G.wind >= 0 ? 12 : -12), 37); ctx.lineTo(wx, 44);
  ctx.closePath(); ctx.fill();
  // crowd meter
  text(ctx, G.crowdSurge ? 'CROWD ×2 READY' : 'CROWD', 1186, 18, 13, '#ffb3c1', 'center', 900);
  bar(1116, 28, 140, 16, G.crowdSurge ? 1 : G.crowd, '#ff6b9d');

  // standings
  panel(ctx, 14, 68, 208, 148);
  text(ctx, 'STANDINGS', 30, 90, 16, '#ffd166', 'left', 900);
  standings().forEach((s, i) => {
    const y = 118 + i * 26;
    text(ctx, `${i + 1}.`, 30, y, 17, '#bfe6f2');
    text(ctx, s.name, 56, y, 17, s.color, 'left', s.name === 'YOU' ? 900 : 700);
    text(ctx, String(s.score), 204, y, 17, '#fff3d6', 'right', 800);
  });
  // quest card
  panel(ctx, 14, 226, 208, 104);
  text(ctx, 'QUEST SPECIES', 30, 246, 14, '#ffd166', 'left', 900);
  drawFish(ctx, G.quest, 68, 284, 62, 1, G.t * 4);
  text(ctx, G.quest.name, 116, 272, 15, '#fff3d6', 'left', 800);
  text(ctx, `${G.quest.points} pts · combo`, 116, 294, 13, RARITY_COLOR[G.quest.rarity]);
  text(ctx, G.combo ? `streak ${G.combo} — keep it!` : 'catch it back-to-back', 30, 316, 13, '#bfe6f2');
  // upgrades owned
  const owned = UPGRADES.filter((u) => up(u.id) > 0);
  if (owned.length) {
    panel(ctx, 14, 340, 208, 34 + owned.length * 20);
    text(ctx, 'YOUR GEAR', 30, 358, 13, '#ffd166', 'left', 900);
    owned.forEach((u, i) => text(ctx, `${u.icon} ×${up(u.id)}`, 30, 380 + i * 20, 13, '#fff3d6'));
  }
  drawCatchLog();
  if (G.phase === 'play') drawActionPrompt();
  if (G.messageT > 0) {
    panel(ctx, 390, 646, 500, 40);
    text(ctx, G.message, 640, 667, 18, '#fff3d6', 'center', 700);
  }
  if (G.bannerT > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(G.bannerT, 0, 1);
    text(ctx, G.banner, 640, 128, 40, '#ffd166', 'center', 900);
    ctx.restore();
  }
}

function drawCatchLog() {
  const total = G.catches.reduce((a, c) => a + c.pts, 0);
  panel(ctx, 972, 548, 294, 158);
  text(ctx, 'CATCH LOG', 990, 570, 16, '#ffd166', 'left', 900);
  text(ctx, `${G.catches.length} fish · ${total} pts`, 1248, 570, 14, '#bfe6f2', 'right');
  if (!G.catches.length) text(ctx, 'nothing yet — cast!', 990, 602, 15, '#bfe6f2');
  G.catches.slice(0, 4).forEach((c, i) => {
    const y = 600 + i * 26;
    ctx.fillStyle = RARITY_COLOR[c.rarity];
    ctx.beginPath(); ctx.arc(1000, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${c.name}${c.quest ? ' ★' : ''}`, 1016, y, 15, '#fff3d6');
    text(ctx, `${c.kg.toFixed(1)}kg  +${c.pts}`, 1248, y, 15, '#ffd166', 'right', 800);
  });
}

function drawActionPrompt() {
  // a slim hint strip so the controls are never a mystery mid-round
  text(ctx, 'SPACE hold/release · ←→ aim · P pause · M mute · H help',
    640, 706, 13, 'rgba(191,230,242,0.75)', 'center', 600);
  if (G.state === 'aim') {
    panel(ctx, 440, 596, 400, 42);
    text(ctx, 'HOLD SPACE / MOUSE — charge your cast', 640, 618, 19, '#fff3d6', 'center', 800);
  } else if (G.state === 'charge') {
    text(ctx, 'RELEASE TO CAST!', 640, 566, 24, '#ffd166', 'center', 900);
    bar(440, 586, 400, 30, G.power, G.power > 0.85 ? '#ff6b6b' : '#ffb703',
      `POWER ${Math.round(G.power * 100)}%`);
  } else if (G.state === 'reel' && G.fish) {
    panel(ctx, 440, 548, 400, 92);
    text(ctx, `${G.fish.name} · ${G.fishKg.toFixed(1)} kg`, 640, 568, 18,
      RARITY_COLOR[G.fish.rarity], 'center', 900);
    bar(460, 584, 360, 20, G.tension / 100,
      G.tension > 75 ? '#ff6b6b' : G.tension > 45 ? '#ffb703' : '#2ec4b6',
      `LINE TENSION ${Math.round(G.tension)}%`);
    bar(460, 610, 360, 16, 1 - G.distance / 100, '#6ec3ff');
    text(ctx, G.surge > 0 ? 'SURGE! RELEASE!' : 'HOLD TO REEL', 640, 619, 13, '#08344d', 'center', 900);
  } else if (G.state === 'caught' && G.caughtCard) {
    const c = G.caughtCard;
    panel(ctx, 800, 150, 330, 168, 'rgba(8,32,48,0.92)');
    text(ctx, c.quest ? `QUEST CATCH! COMBO ×${(1 + c.combo * 0.5).toFixed(1)}` : 'CAUGHT!',
      965, 178, 19, '#ffd166', 'center', 900);
    drawFish(ctx, c.species, 965, 234, 118, 1, G.t * 6);
    text(ctx, `${c.species.name} · ${c.kg.toFixed(1)} kg`, 965, 272, 20, '#fff3d6', 'center', 900);
    text(ctx, `${c.species.rarity.toUpperCase()} · +${c.pts} PTS`, 965, 298, 17,
      RARITY_COLOR[c.species.rarity], 'center', 900);
  }
}

function drawTitle() {
  ctx.fillStyle = 'rgba(6,26,40,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 640, 84, 596, 520, 'rgba(8,32,48,0.9)');
  text(ctx, 'STORMPIER', 938, 140, 58, '#ffd166', 'center', 900);
  text(ctx, 'T O U R N A M E N T', 938, 186, 30, '#2ec4b6', 'center', 900);
  text(ctx, 'Five 40-second rounds on a storm-lashed pier.', 938, 226, 18, '#fff3d6', 'center');
  text(ctx, 'Beat Mara, Jun and Old Petr. Feed the crowd.', 938, 252, 18, '#fff3d6', 'center');
  const steps = [
    ['1  CAST', 'Hold to charge, release to cast. Gusts shove the lure — far water, rarer fish.'],
    ['2  HOOK', 'When it bites, strike as the red ring meets the teal ring: PERFECT.'],
    ['3  REEL', 'Hold to reel. Ease off when the fish SURGES or the line snaps.'],
    ['4  DRAFT', 'Between rounds pick 1 upgrade card: rod, bait, luck, speed…'],
  ];
  steps.forEach(([head, body], i) => {
    const y = 300 + i * 52;
    text(ctx, head, 688, y, 19, '#ffd166', 'left', 900);
    text(ctx, body, 688, y + 24, 15, '#dff3f7');
  });
  rr(ctx, 798, 516, 280, 54, 27);
  ctx.fillStyle = '#ff6b6b'; ctx.fill();
  text(ctx, 'CAST OFF  (SPACE)', 938, 544, 22, '#fff3d6', 'center', 900);
  if (G.bestScore) text(ctx, `your best tournament: ${G.bestScore} pts`, 938, 588, 15, '#bfe6f2', 'center');
}

function drawDraft() {
  ctx.fillStyle = 'rgba(6,26,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `ROUND ${G.round} DONE — DRAFT ONE UPGRADE`, 640, 120, 38, '#ffd166', 'center', 900);
  const table = standings();
  text(ctx, table.map((s, i) => `${i + 1}. ${s.name} ${s.score}`).join('    '),
    640, 164, 20, '#fff3d6', 'center', 800);
  G.draftChoices.forEach((u, i) => {
    const x = 250 + i * 280, y = 216;
    const hover = G.mouseX > x && G.mouseX < x + 240 && G.mouseY > y && G.mouseY < y + 300;
    panel(ctx, x, y, 240, 300, hover ? 'rgba(23,80,110,0.96)' : 'rgba(8,32,48,0.92)');
    ctx.strokeStyle = hover ? '#ffd166' : 'rgba(255,243,214,0.35)';
    ctx.lineWidth = hover ? 4 : 2;
    rr(ctx, x, y, 240, 300, 14); ctx.stroke();
    rr(ctx, x + 62, y + 30, 116, 44, 22);
    ctx.fillStyle = '#ff6b6b'; ctx.fill();
    text(ctx, u.icon, x + 120, y + 53, 20, '#fff3d6', 'center', 900);
    text(ctx, u.name, x + 120, y + 112, 21, '#ffd166', 'center', 900);
    wrapText(u.text, x + 120, y + 152, 196, 17, '#dff3f7');
    if (up(u.id)) text(ctx, `owned ×${up(u.id)} — stacks!`, x + 120, y + 232, 15, '#8be0a4', 'center', 800);
    text(ctx, `press ${i + 1} or click`, x + 120, y + 268, 15, '#bfe6f2', 'center');
  });
}

function wrapText(str, cx, y, maxW, size, color) {
  ctx.font = `700 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) {
      text(ctx, line, cx, ly, size, color, 'center', 700);
      line = w; ly += size + 7;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) text(ctx, line, cx, ly, size, color, 'center', 700);
}

function drawPodium() {
  ctx.fillStyle = 'rgba(6,26,40,0.5)';
  ctx.fillRect(0, 0, W, H);
  const table = standings();
  text(ctx, 'FINAL STANDINGS', 640, 96, 44, '#ffd166', 'center', 900);
  const place = table.findIndex((s) => s.name === 'YOU') + 1;
  text(ctx, place === 1 ? 'CHAMPION OF THE STORMPIER!' : `You finished ${place}${['st', 'nd', 'rd', 'th'][place - 1]} of 4`,
    640, 140, 24, '#2ec4b6', 'center', 900);
  const heights = [190, 140, 105, 70];
  const order = [1, 0, 2, 3];
  order.forEach((rank, slot) => {
    const s = table[rank];
    const x = 400 + slot * 150, base = 560, h = heights[rank];
    ctx.fillStyle = ['#ffd166', '#cfd8dc', '#e0a370', '#5b7a8c'][rank];
    rr(ctx, x - 62, base - h, 124, h, 8); ctx.fill();
    text(ctx, String(rank + 1), x, base - h + 34, 40, '#123a5c', 'center', 900);
    const rival = G.rivals.find((r) => r.name === s.name);
    drawAngler(ctx, x, base - h, rival ? rival.coat : YOU.coat, '#f2c49b',
      rank === 0 ? 'cheer' : 'idle', G.t + slot, 0, s.name === 'YOU');
    text(ctx, s.name, x, base + 24, 19, s.color, 'center', 900);
    text(ctx, `${s.score} pts`, x, base + 50, 17, '#fff3d6', 'center', 800);
  });
  if (G.best) {
    panel(ctx, 880, 196, 330, 150);
    text(ctx, 'YOUR BEST CATCH', 1045, 222, 16, '#ffd166', 'center', 900);
    const sp = SPECIES.find((s) => s.name === G.best.name);
    if (sp) drawFish(ctx, sp, 1045, 268, 110, 1, G.t * 5);
    text(ctx, `${G.best.name} · ${G.best.kg.toFixed(1)} kg · +${G.best.pts}`, 1045, 318, 16, '#fff3d6', 'center', 800);
  }
  panel(ctx, 70, 196, 300, 150);
  text(ctx, 'THE DAY ON THE PIER', 220, 222, 16, '#ffd166', 'center', 900);
  text(ctx, `${G.catches.length} fish landed`, 220, 254, 18, '#fff3d6', 'center');
  text(ctx, `${G.catches.filter((c) => ['rare', 'epic', 'legendary'].includes(c.rarity)).length} rare or better`, 220, 284, 18, '#fff3d6', 'center');
  text(ctx, `best tournament ${Math.max(G.bestScore, G.score)} pts`, 220, 314, 16, '#bfe6f2', 'center');
  text(ctx, 'SPACE — back to the pier', 640, 664, 20, '#fff3d6', 'center', 800);
}

function drawHelp() {
  ctx.fillStyle = 'rgba(6,26,40,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 130, 600, 440);
  text(ctx, 'HOW TO FISH THE STORMPIER', 640, 172, 28, '#ffd166', 'center', 900);
  const lines = [
    'HOLD Space / mouse — charge the cast, release to throw.',
    '← → or mouse — aim. The gust arrow shows wind drift.',
    'Far STORM LINE water holds epic fish; the PILES are safe.',
    'On a bite, strike when the red ring meets the teal ring.',
    'HOLD to reel; RELEASE through a SURGE or the line snaps.',
    'Quest species back-to-back builds your combo multiplier.',
    'Rare fish roar the crowd up: a full meter doubles a catch.',
    'Between rounds, draft 1 of 3 upgrade cards (keys 1-3).',
    'P pause · M mute · H help',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 224 + i * 36, 18, '#dff3f7', 'center', 600));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawScene();
  if (G.phase === 'play' || G.phase === 'draft') drawHud();
  if (G.phase === 'title') drawTitle();
  if (G.phase === 'draft') drawDraft();
  if (G.phase === 'podium') drawPodium();
  if (G.help) drawHelp();
  if (G.paused && G.phase === 'play') {
    ctx.fillStyle = 'rgba(6,26,40,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — P to resume', 640, 360, 36, '#ffd166', 'center', 900);
  }
}

// ---------- staged scenes for screenshots (real game state, frozen) ----------

function stageShot(name) {
  G.phase = 'play'; G.round = 2; G.roundTime = 27;
  G.score = 1480; G.combo = 2; G.crowd = 0.72;
  G.quest = SPECIES.find((s) => s.id === 'koi');
  G.wind = 0.82; G.gust = 2;
  G.rivals[0].score = 1320; G.rivals[1].score = 1690; G.rivals[2].score = 1180;
  G.rivals[1].bubble = 'Storm line or nothing!'; G.rivals[1].bubbleT = 99;
  G.catches = [
    { name: 'Ember Koi', kg: 3.4, pts: 780, rarity: 'rare', quest: true },
    { name: 'Breakwater Bass', kg: 2.9, pts: 260, rarity: 'uncommon', quest: false },
    { name: 'Lantern Bream', kg: 1.8, pts: 190, rarity: 'uncommon', quest: false },
    { name: 'Gale Mackerel', kg: 0.9, pts: 80, rarity: 'common', quest: false },
  ];
  G.best = G.catches[0];
  G.upgrades = { rod: 1 };
  if (name === 'reel') {
    G.state = 'reel';
    G.fish = SPECIES.find((s) => s.id === 'tuna');
    G.fishKg = 8.6; G.distance = 46; G.tension = 68; G.surge = 0.8; G.bobberX = 1010;
    say('Hold to reel — ease off on a SURGE.', 99);
  } else if (name === 'cast') {
    G.state = 'charge'; G.power = 0.78; G.aim = 0.2;
    banner('GUST → pushing casts right!', 99);
  } else if (name === 'rare') {
    G.state = 'caught'; G.crowd = 0.96; G.score = 2430; G.combo = 3;
    const marlin = SPECIES.find((s) => s.id === 'marlin');
    G.caughtCard = { species: marlin, kg: 18.2, pts: 1425, quest: false, combo: 0 };
    G.catches.unshift({ name: 'Crown Marlin', kg: 18.2, pts: 1425, rarity: 'epic', quest: false });
    confetti(110);
    banner('EPIC CATCH!', 99);
  } else if (name === 'draft') {
    G.phase = 'draft'; G.round = 2;
    G.draftChoices = [UPGRADES[0], UPGRADES[2], UPGRADES[3]];
    G.mouseX = 640; G.mouseY = 360;
  } else if (name === 'podium') {
    G.phase = 'podium'; G.score = 3910;
    G.rivals[0].score = 3420; G.rivals[1].score = 3680; G.rivals[2].score = 3150;
    confetti(120);
  }
}

// ---------- input ----------

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * W / rect.width;
  const y = (e.clientY - rect.top) * H / rect.height;
  if (G.phase === 'draft') {
    for (let i = 0; i < 3; i++) {
      const cx = 250 + i * 280;
      if (x > cx && x < cx + 240 && y > 216 && y < 516) { pickDraft(i); return; }
    }
    return;
  }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  G.mouseX = (e.clientX - rect.left) * W / rect.width;
  G.mouseY = (e.clientY - rect.top) * H / rect.height;
  G.aim = clamp((G.mouseX - 760) / 520, -1, 1);
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.code === 'ArrowLeft') G.aim = clamp(G.aim - 0.18, -1, 1);
  else if (e.code === 'ArrowRight') G.aim = clamp(G.aim + 0.18, -1, 1);
  else if (e.code === 'KeyP' || e.code === 'Escape') G.paused = !G.paused;
  else if (e.code === 'KeyM') { sfx.wake(); say(sfx.toggleMute() ? 'Sound off' : 'Sound on', 1.4); }
  else if (e.code === 'KeyH') G.help = !G.help;
  else if (G.phase === 'draft' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    pickDraft(Number(e.code.slice(-1)) - 1);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
});

if (SHOT) stageShot(SHOT);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

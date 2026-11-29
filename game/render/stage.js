import { ARENA_HEIGHT, ARENA_WIDTH, FLOOR_Y } from '../engine/combat.js';

const AMBIENT_MOTES = Array.from({ length: 28 }, (_, idx) => ({
  x: ((idx * 137) % ARENA_WIDTH),
  y: 120 + ((idx * 89) % (FLOOR_Y - 160)),
  r: 1.6 + (idx % 3) * 1.0,
  speedX: 0.22 + (idx % 4) * 0.08,
  speedY: -0.15 - (idx % 3) * 0.06,
  phase: idx * 0.7,
}));

export function renderStage(ctx, stage, tickCount) {
  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  skyGrad.addColorStop(0, stage.skyTop);
  skyGrad.addColorStop(0.58, stage.skyMid);
  skyGrad.addColorStop(1, stage.skyLow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, ARENA_WIDTH, FLOOR_Y);

  // 2. Celestial disc (Sun / Dawn Orb) with soft halo
  const sunX = ARENA_WIDTH * 0.5;
  const sunY = 230;
  const glowGrad = ctx.createRadialGradient(sunX, sunY, 34, sunX, sunY, 260);
  glowGrad.addColorStop(0, stage.sunGlow);
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 260, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = stage.sunColor;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 3. Distant volcanic ridge
  ctx.fillStyle = stage.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 465);
  ctx.lineTo(185, 392);
  ctx.lineTo(360, 456);
  ctx.lineTo(540, 368);
  ctx.lineTo(640, 344);
  ctx.lineTo(740, 368);
  ctx.lineTo(930, 448);
  ctx.lineTo(1110, 386);
  ctx.lineTo(ARENA_WIDTH, 454);
  ctx.lineTo(ARENA_WIDTH, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // 4. Layered Nusantara architecture silhouette (Pendopo vs Candi Bentar)
  ctx.fillStyle = stage.mountainNear;
  if (stage.templeStyle === 'candi') {
    // Split Candi Bentar gateways & stepped stupa silhouette
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(0, 520);
    ctx.lineTo(160, 520);
    ctx.lineTo(190, 430);
    ctx.lineTo(235, 430);
    ctx.lineTo(255, 520);
    ctx.lineTo(510, 520);
    ctx.lineTo(540, 470);
    ctx.lineTo(590, 470);
    ctx.lineTo(640, 405);
    ctx.lineTo(690, 470);
    ctx.lineTo(740, 470);
    ctx.lineTo(770, 520);
    ctx.lineTo(1025, 520);
    ctx.lineTo(1045, 430);
    ctx.lineTo(1090, 430);
    ctx.lineTo(1120, 520);
    ctx.lineTo(ARENA_WIDTH, 520);
    ctx.lineTo(ARENA_WIDTH, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  } else {
    // Joglo / Pendopo stepped pavilion roof silhouette
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(0, 522);
    ctx.lineTo(220, 522);
    ctx.lineTo(260, 492);
    ctx.lineTo(430, 492);
    ctx.lineTo(480, 456);
    ctx.lineTo(580, 456);
    ctx.lineTo(640, 402);
    ctx.lineTo(700, 456);
    ctx.lineTo(800, 456);
    ctx.lineTo(850, 492);
    ctx.lineTo(1020, 492);
    ctx.lineTo(1060, 522);
    ctx.lineTo(ARENA_WIDTH, 522);
    ctx.lineTo(ARENA_WIDTH, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Carved framing pillars + warm glowing lanterns
  drawPillar(ctx, 42, stage, tickCount);
  drawPillar(ctx, ARENA_WIDTH - 42, stage, tickCount);

  // 6. Clean arena stone floor with perspective distance markers
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, ARENA_HEIGHT);
  floorGrad.addColorStop(0, stage.floorTop);
  floorGrad.addColorStop(1, stage.floorBottom);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, ARENA_WIDTH, ARENA_HEIGHT - FLOOR_Y);

  ctx.fillStyle = stage.floorEdge;
  ctx.fillRect(0, FLOOR_Y - 3, ARENA_WIDTH, 4);

  ctx.strokeStyle = stage.floorLine;
  ctx.lineWidth = 1.5;
  const centerX = ARENA_WIDTH * 0.5;
  for (let i = -6; i <= 6; i += 1) {
    const topX = centerX + i * 96;
    const botX = centerX + i * 144;
    ctx.beginPath();
    ctx.moveTo(topX, FLOOR_Y + 2);
    ctx.lineTo(botX, ARENA_HEIGHT);
    ctx.stroke();
  }
  for (let row = 1; row <= 3; row += 1) {
    const y = FLOOR_Y + row * 34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
    ctx.stroke();
  }

  ctx.strokeStyle = stage.floorEdge;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(centerX, FLOOR_Y + 34, 112, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 7. Floating embers / ambient motes
  ctx.fillStyle = stage.ambientColor;
  for (const mote of AMBIENT_MOTES) {
    const x = (mote.x + tickCount * mote.speedX) % ARENA_WIDTH;
    const y = 100 + ((mote.y + tickCount * mote.speedY + 560) % (FLOOR_Y - 120));
    const pulse = 0.28 + 0.34 * Math.sin(tickCount * 0.04 + mote.phase);
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(x, y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPillar(ctx, x, stage, tickCount) {
  ctx.fillStyle = stage.pillarColor;
  ctx.fillRect(x - 24, 150, 48, FLOOR_Y - 150);

  ctx.fillStyle = stage.pillarTrim;
  ctx.fillRect(x - 29, 180, 58, 8);
  ctx.fillRect(x - 29, 206, 58, 4);
  ctx.fillRect(x - 29, FLOOR_Y - 26, 58, 10);

  const lanternX = x < ARENA_WIDTH / 2 ? x + 42 : x - 42;
  const sway = Math.sin(tickCount * 0.03 + x) * 3;
  const lx = lanternX + sway;
  const ly = 258;

  ctx.strokeStyle = stage.pillarTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 198);
  ctx.lineTo(lanternX, 198);
  ctx.lineTo(lx, ly - 16);
  ctx.stroke();

  const lanternGlow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 64);
  lanternGlow.addColorStop(0, stage.lanternColor);
  lanternGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.36;
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(lx, ly, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = stage.lanternColor;
  ctx.beginPath();
  ctx.roundRect(lx - 9, ly - 14, 18, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#12131f';
  ctx.lineWidth = 2;
  ctx.stroke();
}

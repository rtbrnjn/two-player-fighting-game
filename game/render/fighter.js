import { FLOOR_Y, getActiveHitbox, getHurtbox } from '../engine/combat.js';

const OUTLINE = '#0a0e18';

export function renderFighter(ctx, fighter, showHitboxes = false) {
  const pal = fighter.config.palette;

  // 1. Sharp ground contact shadow
  const heightAboveFloor = Math.max(0, FLOOR_Y - fighter.y);
  const shadowScale = Math.max(0.42, 1 - heightAboveFloor / 360);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 15, 0.62)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, FLOOR_Y + 6, 58 * shadowScale, 13 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Surya Aura when Special is ready (meter >= 50)
  if (fighter.meter >= 50 && fighter.state !== 'ko') {
    drawSuryaAura(ctx, fighter);
  }

  // 3. Tactical Ground Range Wedge & Reach Indicator during attacks
  if (fighter.state === 'attack' && fighter.activeMove) {
    drawGroundRangeWedge(ctx, fighter);
  }

  // 4. Dash / Special afterimages
  for (const ghost of fighter.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.44;
    drawLayeredFighter(ctx, fighter, ghost.x, ghost.y, ghost.facing, true);
    ctx.restore();
  }

  // 5. Main layered vector fighter
  ctx.save();
  drawLayeredFighter(ctx, fighter, fighter.x, fighter.y, fighter.facing, false);
  ctx.restore();

  // 6. Multi-layer crescent slash / kinetic weapon arc
  if (fighter.state === 'attack' && fighter.activeMove) {
    drawAttackArc(ctx, fighter);
  }

  // 7. Crystalline Guard / Parry barrier
  if (fighter.state === 'guard' || fighter.state === 'blockstun' || fighter.guardFlash > 0) {
    drawGuardShield(ctx, fighter);
  }

  // 8. Optional hitbox & hurtbox overlay
  if (showHitboxes) {
    const hurt = getHurtbox(fighter);
    ctx.save();
    ctx.strokeStyle = 'rgba(80, 220, 255, 0.9)';
    ctx.fillStyle = 'rgba(80, 220, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
    ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

    const hit = getActiveHitbox(fighter);
    if (hit) {
      ctx.strokeStyle = 'rgba(255, 82, 82, 0.95)';
      ctx.fillStyle = 'rgba(255, 82, 82, 0.25)';
      ctx.fillRect(hit.x, hit.y, hit.w, hit.h);
      ctx.strokeRect(hit.x, hit.y, hit.w, hit.h);
    }
    ctx.restore();
  }
}

function drawSuryaAura(ctx, fighter) {
  const pal = fighter.config.palette;
  const full = fighter.meter >= 100;
  const t = fighter.sashPhase;
  const pulse = 1 + Math.sin(t * 1.6) * 0.08;

  ctx.save();
  // Ground energy ring
  ctx.strokeStyle = pal.spark;
  ctx.globalAlpha = full ? 0.55 : 0.32;
  ctx.lineWidth = full ? 3 : 2;
  ctx.beginPath();
  ctx.ellipse(fighter.x, FLOOR_Y + 4, 66 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rising aura flame wisps behind fighter
  const auraGrad = ctx.createRadialGradient(fighter.x, fighter.y - 95, 16, fighter.x, fighter.y - 95, 108 * pulse);
  auraGrad.addColorStop(0, pal.glow);
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = full ? 0.45 : 0.24;
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(fighter.x, fighter.y - 95, 68 * pulse, 108 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundRangeWedge(ctx, fighter) {
  const m = fighter.activeMove;
  if (fighter.moveFrame < m.startup - 1 || fighter.moveFrame > m.startup + m.active + 6) return;

  const pal = fighter.config.palette;
  const startX = fighter.x + fighter.facing * 14;
  const endX = startX + fighter.facing * m.reach;

  ctx.save();
  const grad = ctx.createLinearGradient(startX, FLOOR_Y, endX, FLOOR_Y);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(0.75, pal.glow);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.22)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(startX, FLOOR_Y - 2);
  ctx.lineTo(endX, FLOOR_Y - 8);
  ctx.lineTo(endX + fighter.facing * 8, FLOOR_Y + 4);
  ctx.lineTo(endX, FLOOR_Y + 14);
  ctx.lineTo(startX, FLOOR_Y + 7);
  ctx.closePath();
  ctx.fill();

  // Crisp tip range arc + subtle reach tag
  ctx.strokeStyle = pal.spark;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(endX, FLOOR_Y - 10);
  ctx.lineTo(endX + fighter.facing * 7, FLOOR_Y + 3);
  ctx.lineTo(endX, FLOOR_Y + 15);
  ctx.stroke();

  ctx.font = '800 11px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.globalAlpha = 0.85;
  ctx.fillText(`${m.tag} · ${m.reach}px`, (startX + endX) * 0.5, FLOOR_Y + 23);
  ctx.restore();
}

function getPose(fighter) {
  const t = fighter.stateFrame;
  const breath = Math.sin(t * 0.11) * 3;
  const sil = fighter.config.silhouette;
  const bodyScale = sil === 'bruiser' ? 1.24 : sil === 'rusher' ? 1.07 : sil === 'zoner' ? 1.09 : 1.14;

  let crouchDrop = fighter.crouching ? 42 : 0;
  let torsoLean = 0.12;
  let bodyTilt = 0;
  let frontArm = { x: 46, y: -102 + breath };
  let backArm = { x: -24, y: -96 + breath };
  let frontFoot = { x: 32, y: 0 };
  let backFoot = { x: -32, y: 0 };

  if (fighter.state === 'walk') {
    const stride = Math.sin(t * 0.28) * 26;
    frontFoot.x = 26 + stride;
    backFoot.x = -26 - stride;
    torsoLean = 0.18;
  } else if (fighter.state === 'dash') {
    torsoLean = 0.42;
    frontFoot.x = 40;
    backFoot.x = -48;
    frontArm = { x: 54, y: -94 };
    backArm = { x: -48, y: -88 };
  } else if (fighter.state === 'jump') {
    frontFoot = { x: 24, y: -24 };
    backFoot = { x: -28, y: -14 };
    frontArm = { x: 44, y: -124 };
    backArm = { x: -32, y: -116 };
  } else if (fighter.state === 'guard' || fighter.state === 'blockstun') {
    torsoLean = -0.14;
    frontArm = { x: 38, y: -118 + crouchDrop * 0.6 };
    backArm = { x: 24, y: -102 + crouchDrop * 0.6 };
    frontFoot.x = 24;
    backFoot.x = -34;
  } else if (fighter.state === 'hitstun') {
    torsoLean = -0.36;
    frontArm = { x: 16, y: -112 };
    backArm = { x: -40, y: -104 };
    frontFoot.x = 18;
    backFoot.x = -38;
  } else if (fighter.state === 'knockdown' || fighter.state === 'ko') {
    bodyTilt = -1.3;
    crouchDrop = 82;
    frontArm = { x: 42, y: -64 };
    backArm = { x: -36, y: -56 };
    frontFoot = { x: 48, y: -6 };
    backFoot = { x: -38, y: -2 };
  } else if (fighter.state === 'victory') {
    torsoLean = -0.04;
    frontArm = { x: 26, y: -186 };
    backArm = { x: -34, y: -110 };
    frontFoot.x = 28;
    backFoot.x = -26;
  } else if (fighter.state === 'attack' && fighter.activeMove) {
    const m = fighter.activeMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;

    if (isStartup) {
      torsoLean = -0.24;
      frontArm = { x: -24, y: -110 };
      backArm = { x: -36, y: -96 };
    } else if (fighter.activeMoveKey === 'jab') {
      torsoLean = isActive ? 0.3 : 0.16;
      frontArm = { x: isActive ? 92 : 60, y: -106 };
      backArm = { x: -26, y: -96 };
    } else if (fighter.activeMoveKey === 'heavy') {
      torsoLean = isActive ? 0.36 : 0.18;
      if (sil === 'striker') {
        frontFoot = { x: isActive ? 102 : 58, y: isActive ? -92 : -44 };
        backFoot = { x: -22, y: 0 };
        frontArm = { x: -16, y: -114 };
      } else {
        frontArm = { x: isActive ? 108 : 70, y: -104 };
        backArm = { x: -34, y: -94 };
        frontFoot.x = 46;
      }
    } else if (fighter.activeMoveKey === 'sweep') {
      crouchDrop = 54;
      torsoLean = -0.22;
      frontFoot = { x: isActive ? 104 : 62, y: -14 };
      backFoot = { x: -32, y: 0 };
      frontArm = { x: -18, y: -56 };
    } else if (fighter.activeMoveKey === 'antiair') {
      torsoLean = -0.1;
      frontArm = { x: isActive ? 54 : 36, y: isActive ? -194 : -148 };
      backArm = { x: -24, y: -98 };
      frontFoot = { x: 26, y: isActive ? -18 : 0 };
    } else if (fighter.activeMoveKey === 'special') {
      torsoLean = isActive ? 0.44 : 0.22;
      frontArm = { x: isActive ? 116 : 76, y: -112 };
      backArm = { x: isActive ? 74 : -26, y: -104 };
      frontFoot.x = 54;
      backFoot.x = -44;
    }
  }

  return { bodyScale, crouchDrop, torsoLean, bodyTilt, frontArm, backArm, frontFoot, backFoot, breath };
}

function drawContouredLimb(ctx, x1, y1, x2, y2, wStart, wEnd, fillColor, highlightColor) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const bulge = (wStart + wEnd) * 0.56;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * wStart * 0.46, y1 + ny * wStart * 0.46);
  ctx.quadraticCurveTo(midX + nx * bulge * 0.55, midY + ny * bulge * 0.55, x2 + nx * wEnd * 0.46, y2 + ny * wEnd * 0.46);
  ctx.quadraticCurveTo(x2 + (dx / len) * 4, y2 + (dy / len) * 4, x2 - nx * wEnd * 0.46, y2 - ny * wEnd * 0.46);
  ctx.quadraticCurveTo(midX - nx * bulge * 0.5, midY - ny * bulge * 0.5, x1 - nx * wStart * 0.46, y1 - ny * wStart * 0.46);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  if (highlightColor) {
    ctx.beginPath();
    ctx.moveTo(x1 + nx * wStart * 0.18, y1 + ny * wStart * 0.18);
    ctx.quadraticCurveTo(midX + nx * bulge * 0.22, midY + ny * bulge * 0.22, x2 + nx * wEnd * 0.18, y2 + ny * wEnd * 0.18);
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawLayeredFighter(ctx, fighter, x, y, facing, isGhost) {
  const pal = fighter.config.palette;
  const sil = fighter.config.silhouette;
  const pose = getPose(fighter);
  const flash = !isGhost && fighter.hitFlash > 0 && fighter.hitFlash % 2 === 1;

  const primary = isGhost ? pal.accent : flash ? '#ffffff' : pal.primary;
  const secondary = isGhost ? pal.spark : flash ? '#ffffff' : pal.secondary;
  const trim = isGhost ? pal.primary : flash ? '#ffe8b6' : pal.trim;
  const skin = isGhost ? pal.accent : flash ? '#ffffff' : pal.skin;
  const accent = isGhost ? '#ffffff' : pal.accent;

  ctx.translate(x, y);
  ctx.scale(facing * pose.bodyScale, pose.bodyScale);
  if (pose.bodyTilt !== 0) {
    ctx.translate(0, -42);
    ctx.rotate(pose.bodyTilt);
    ctx.translate(0, 42);
  }

  const hipY = -74 + pose.crouchDrop;
  const shoulderY = -134 + pose.crouchDrop + pose.breath;
  const shoulderX = pose.torsoLean * 38;
  const headX = shoulderX + pose.torsoLean * 12;
  const headY = shoulderY - 26;

  // Flowing multi-ribbon sash / selendang behind fighter
  if (!isGhost) {
    const w1 = Math.sin(fighter.sashPhase) * 14;
    const w2 = Math.cos(fighter.sashPhase * 1.25) * 20;
    ctx.beginPath();
    ctx.moveTo(-8, hipY + 2);
    ctx.quadraticCurveTo(-44, hipY + 14 + w1, -86, hipY + 36 + w2);
    ctx.lineTo(-78, hipY + 46 + w2);
    ctx.quadraticCurveTo(-38, hipY + 24 + w1, -6, hipY + 12);
    ctx.closePath();
    ctx.fillStyle = secondary;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // Back leg
  const backKneeX = (pose.backFoot.x - 6) * 0.56 - 9;
  const backKneeY = (hipY + pose.backFoot.y) * 0.52;
  const legW = sil === 'bruiser' ? 24 : 18;
  drawContouredLimb(ctx, -6, hipY, backKneeX, backKneeY, legW, legW * 0.78, trim);
  drawContouredLimb(ctx, backKneeX, backKneeY, pose.backFoot.x, pose.backFoot.y - 5, legW * 0.82, legW * 0.6, trim);

  // Back arm + secondary weapon
  const armW = sil === 'bruiser' ? 22 : 15;
  const backElbowX = (shoulderX - 10 + pose.backArm.x) * 0.5 - 6;
  const backElbowY = (shoulderY + 6 + pose.backArm.y) * 0.5 + 8;
  drawContouredLimb(ctx, shoulderX - 10, shoulderY + 6, backElbowX, backElbowY, armW, armW * 0.82, primary);
  drawContouredLimb(ctx, backElbowX, backElbowY, pose.backArm.x, pose.backArm.y, armW * 0.82, armW * 0.68, skin);
  if (sil === 'rusher' && !isGhost) {
    drawKerisBlade(ctx, pose.backArm.x, pose.backArm.y, 34, -0.35);
  }

  // Smooth anatomical V-tapered torso
  const torsoTopW = sil === 'bruiser' ? 35 : sil === 'rusher' ? 25 : 27;
  const torsoBotW = sil === 'bruiser' ? 22 : 15;
  ctx.beginPath();
  ctx.moveTo(shoulderX - torsoTopW, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 12, shoulderX + torsoTopW, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX + torsoTopW * 0.78, (shoulderY + hipY) * 0.52, torsoBotW, hipY + 8);
  ctx.lineTo(-torsoBotW, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - torsoTopW * 0.78, (shoulderY + hipY) * 0.52, shoulderX - torsoTopW, shoulderY - 4);
  ctx.closePath();
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Curved chest vest / Nusantara lapel trim
  ctx.beginPath();
  ctx.moveTo(shoulderX - torsoTopW * 0.55, shoulderY - 5);
  ctx.quadraticCurveTo(shoulderX - 4, shoulderY + 20, shoulderX + 4, shoulderY + 34);
  ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 20, shoulderX + torsoTopW * 0.55, shoulderY - 5);
  ctx.lineTo(shoulderX + torsoTopW * 0.35, shoulderY - 5);
  ctx.quadraticCurveTo(shoulderX + 8, shoulderY + 14, shoulderX + 4, shoulderY + 21);
  ctx.quadraticCurveTo(shoulderX, shoulderY + 14, shoulderX - torsoTopW * 0.35, shoulderY - 5);
  ctx.closePath();
  ctx.fillStyle = secondary;
  ctx.fill();

  // Waist armor tasset & belt
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-torsoBotW - 3, hipY - 5);
  ctx.lineTo(torsoBotW + 3, hipY - 5);
  ctx.quadraticCurveTo(torsoBotW + 8, hipY + 6, torsoBotW + 6, hipY + 14);
  ctx.lineTo(-torsoBotW - 6, hipY + 14);
  ctx.quadraticCurveTo(-torsoBotW - 8, hipY + 6, -torsoBotW - 3, hipY - 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.roundRect(-torsoBotW - 1, hipY - 6, (torsoBotW + 1) * 2, 9, 3);
  ctx.fill();
  ctx.stroke();

  // Front leg + greave
  const frontKneeX = (pose.frontFoot.x + 8) * 0.56 + 11;
  const frontKneeY = (hipY + pose.frontFoot.y) * 0.52;
  drawContouredLimb(ctx, 8, hipY, frontKneeX, frontKneeY, legW * 1.05, legW * 0.82, primary, accent);
  drawContouredLimb(ctx, frontKneeX, frontKneeY, pose.frontFoot.x, pose.frontFoot.y - 5, legW * 0.84, legW * 0.62, trim, secondary);

  // Armored boot
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(pose.frontFoot.x - 10, pose.frontFoot.y - 9);
  ctx.quadraticCurveTo(pose.frontFoot.x + 12, pose.frontFoot.y - 8, pose.frontFoot.x + 18, pose.frontFoot.y - 2);
  ctx.lineTo(pose.frontFoot.x + 15, pose.frontFoot.y + 2);
  ctx.lineTo(pose.frontFoot.x - 11, pose.frontFoot.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Smooth sculpted head & jawline
  const hr = sil === 'bruiser' ? 18.5 : 16.5;
  ctx.beginPath();
  ctx.moveTo(headX - hr * 0.78, headY - hr * 0.5);
  ctx.quadraticCurveTo(headX, headY - hr * 1.15, headX + hr * 0.85, headY - hr * 0.52);
  ctx.quadraticCurveTo(headX + hr * 1.04, headY - hr * 0.05, headX + hr * 0.88, headY + hr * 0.42);
  ctx.quadraticCurveTo(headX + hr * 0.52, headY + hr * 0.96, headX + hr * 0.12, headY + hr * 0.96);
  ctx.quadraticCurveTo(headX - hr * 0.58, headY + hr * 0.82, headX - hr * 0.78, headY + hr * 0.25);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Character-specific headgear / hair / crest
  drawHeadgear(ctx, sil, headX, headY, primary, secondary, trim, accent, fighter.sashPhase, isGhost);

  // Expressive angled brow & glowing martial eye
  if (!isGhost) {
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(headX + 3, headY - 5);
    ctx.lineTo(headX + 15, headY - 8);
    ctx.lineTo(headX + 13, headY - 1);
    ctx.lineTo(headX + 4, headY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(headX + 9.5, headY - 3.5, 3, 1.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front arm (contoured bicep + forearm)
  const frontElbowX = (shoulderX + 8 + pose.frontArm.x) * 0.5 - 4;
  const frontElbowY = (shoulderY + 6 + pose.frontArm.y) * 0.5 + 9;
  drawContouredLimb(ctx, shoulderX + 8, shoulderY + 6, frontElbowX, frontElbowY, armW * 1.05, armW * 0.85, primary, accent);
  drawContouredLimb(ctx, frontElbowX, frontElbowY, pose.frontArm.x, pose.frontArm.y, armW * 0.88, armW * 0.72, secondary);

  // Curved shoulder pauldron
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 10, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 10, shoulderY - 16, shoulderX + 24, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 10, shoulderX + 4, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX - 6, shoulderY + 8, shoulderX - 10, shoulderY - 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Signature weapon / gauntlet
  drawSignatureWeapon(ctx, sil, pose.frontArm, pose.backArm, primary, secondary, accent, fighter, isGhost);
}

function drawHeadgear(ctx, sil, hx, hy, primary, secondary, trim, accent, phase, isGhost) {
  const wave = Math.sin(phase * 1.35) * 9;
  if (sil === 'striker') {
    ctx.fillStyle = '#151c36';
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 8);
    ctx.quadraticCurveTo(hx - 20, hy - 22, hx - 22, hy - 27);
    ctx.lineTo(hx - 4, hy - 21);
    ctx.lineTo(hx + 6, hy - 31);
    ctx.quadraticCurveTo(hx + 14, hy - 22, hx + 15, hy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.roundRect(hx - 17, hy - 14, 34, 7.5, 2);
    ctx.fill();
    ctx.stroke();
    if (!isGhost) {
      ctx.beginPath();
      ctx.moveTo(hx - 16, hy - 10);
      ctx.quadraticCurveTo(hx - 42, hy - 16 + wave, hx - 62, hy - 2 - wave);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (sil === 'rusher') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + 1);
    ctx.lineTo(hx + 16, hy + 1);
    ctx.quadraticCurveTo(hx + 12, hy + 14, hx + 4, hy + 16);
    ctx.quadraticCurveTo(hx - 6, hy + 15, hx - 10, hy + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy - 4);
    ctx.quadraticCurveTo(hx - 1, hy - 27, hx + 16, hy - 10);
    ctx.lineTo(hx - 13, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    if (!isGhost) {
      ctx.beginPath();
      ctx.moveTo(hx - 13, hy - 12);
      ctx.quadraticCurveTo(hx - 39, hy - 24 + wave * 0.6, hx - 53, hy - 4 - wave * 0.5);
      ctx.lineTo(hx - 37, hy + 2 - wave * 0.4);
      ctx.closePath();
      ctx.fillStyle = trim;
      ctx.fill();
      ctx.stroke();
    }
  } else if (sil === 'bruiser') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(hx - 19, hy - 8);
    ctx.lineTo(hx - 24, hy - 25);
    ctx.lineTo(hx - 9, hy - 18);
    ctx.lineTo(hx, hy - 33);
    ctx.lineTo(hx + 11, hy - 18);
    ctx.lineTo(hx + 21, hy - 24);
    ctx.lineTo(hx + 17, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(hx + 2, hy - 16, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (sil === 'zoner') {
    if (!isGhost) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy - 6);
      ctx.quadraticCurveTo(hx - 34, hy + 8 + wave * 0.4, hx - 42, hy + 24);
      ctx.lineTo(hx - 24, hy + 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(hx - 34, hy - 8);
    ctx.quadraticCurveTo(hx + 1, hy - 34, hx + 34, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.fillRect(hx - 22, hy - 11, 44, 4);
  }
}

function drawKerisBlade(ctx, x, y, len, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.quadraticCurveTo(len * 0.35, -10, len * 0.65, -2);
  ctx.quadraticCurveTo(len * 0.85, 5, len, -2);
  ctx.quadraticCurveTo(len * 0.72, 9, len * 0.4, 3);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function drawSignatureWeapon(ctx, sil, frontArm, backArm, primary, secondary, accent, fighter, isGhost) {
  if (sil === 'zoner') {
    const isAttacking = fighter.state === 'attack';
    const extend = isAttacking ? 132 : 78;
    const tipX = frontArm.x + extend;
    const tipY = frontArm.y - (isAttacking ? 2 : 18);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(backArm.x - 28, backArm.y + 20);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 6.5;
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(tipX + 6, tipY, 12, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (sil === 'rusher') {
    const bladeLen = fighter.state === 'attack' ? 58 : 42;
    drawKerisBlade(ctx, frontArm.x, frontArm.y, bladeLen, fighter.state === 'attack' ? 0.08 : -0.25);
    return;
  }

  if (sil === 'bruiser') {
    ctx.save();
    ctx.translate(frontArm.x, frontArm.y);
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 30, 28, 8);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (!isGhost) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(4, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(frontArm.x, frontArm.y);
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-8, -9);
  ctx.quadraticCurveTo(10, -10, 28, 0);
  ctx.quadraticCurveTo(10, 10, -8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

function drawAttackArc(ctx, fighter) {
  const m = fighter.activeMove;
  if (fighter.moveFrame < m.startup - 1 || fighter.moveFrame > m.startup + m.active + 6) {
    return;
  }

  const pal = fighter.config.palette;
  const progress = (fighter.moveFrame - (m.startup - 1)) / (m.active + 7);
  const alpha = Math.max(0, 1 - Math.abs(progress - 0.42) * 1.4);
  const reach = m.reach;

  ctx.save();
  ctx.translate(fighter.x, fighter.y + m.offsetY);
  ctx.scale(fighter.facing, 1);
  ctx.globalAlpha = Math.min(0.96, alpha + 0.22);

  if (m.arcStyle === 'solarArc' || m.arcStyle === 'crimsonVortex' || m.arcStyle === 'jadeQuake' || m.arcStyle === 'windVortex') {
    const grad = ctx.createLinearGradient(12, 0, reach + 32, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, pal.spark);
    grad.addColorStop(1, '#ffffff');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(18, -m.height * 0.56);
    ctx.quadraticCurveTo(reach * 0.78, -m.height * 0.82, reach + 26, 0);
    ctx.quadraticCurveTo(reach * 0.78, m.height * 0.82, 18, m.height * 0.56);
    ctx.quadraticCurveTo(reach * 0.46, 0, 18, -m.height * 0.56);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(reach * 0.44, 0, reach * 0.58, -0.82, 0.82);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(reach * 0.48, 0, reach * 0.56, -0.72, 0.72);
    ctx.stroke();
  } else if (m.arcStyle === 'upper') {
    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, 24, reach * 0.8, -Math.PI * 0.78, -Math.PI * 0.06);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(24, 24, reach * 0.8, -Math.PI * 0.72, -Math.PI * 0.12);
    ctx.stroke();
  } else if (m.arcStyle === 'sweep') {
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.ellipse(reach * 0.54, 4, reach * 0.52, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 10);
    ctx.quadraticCurveTo(reach * 0.65, -12, reach + 8, 4);
    ctx.stroke();
  } else {
    const isHeavy = fighter.activeMoveKey === 'heavy';
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.moveTo(20, -m.height * 0.46);
    ctx.quadraticCurveTo(reach * 0.92, -m.height * 0.2, reach + 12, 0);
    ctx.quadraticCurveTo(reach * 0.88, m.height * 0.24, 20, m.height * 0.42);
    ctx.quadraticCurveTo(reach * 0.54, 0, 20, -m.height * 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = isHeavy ? 14 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, -m.height * 0.34);
    ctx.quadraticCurveTo(reach * 0.88, -m.height * 0.1, reach + 12, 0);
    ctx.quadraticCurveTo(reach * 0.84, m.height * 0.16, 26, m.height * 0.3);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = isHeavy ? 5 : 2.8;
    ctx.beginPath();
    ctx.moveTo(42, -m.height * 0.14);
    ctx.quadraticCurveTo(reach * 0.9, 0, reach + 10, 0);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGuardShield(ctx, fighter) {
  const shieldX = fighter.x + fighter.facing * 50;
  const shieldY = fighter.y - (fighter.crouching ? 62 : 108);
  const pulse = fighter.guardFlash > 0 ? 1.24 : 1.0;

  ctx.save();
  ctx.translate(shieldX, shieldY);
  ctx.scale(fighter.facing, 1);

  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 68 * pulse);
  grad.addColorStop(0, fighter.guardFlash > 0 ? 'rgba(224, 249, 255, 0.88)' : 'rgba(94, 234, 255, 0.4)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28 * pulse, 68 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = fighter.guardFlash > 0 ? '#ffffff' : '#67e8f9';
  ctx.lineWidth = fighter.guardFlash > 0 ? 5.5 : 3.2;
  ctx.beginPath();
  ctx.arc(-14, 0, 60 * pulse, -1.0, 1.0);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-20, 0, 44 * pulse, -0.82, 0.82);
  ctx.stroke();

  ctx.restore();
}

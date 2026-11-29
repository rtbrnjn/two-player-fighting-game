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

  // 2. Subtle ground range guide when attacking (makes move reach readable)
  if (fighter.state === 'attack' && fighter.activeMove) {
    const m = fighter.activeMove;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active + 4;
    if (isActive) {
      ctx.save();
      const startX = fighter.x + fighter.facing * 14;
      const endX = startX + fighter.facing * m.reach;
      const grad = ctx.createLinearGradient(startX, FLOOR_Y, endX, FLOOR_Y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.6, pal.glow);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(startX, FLOOR_Y - 3);
      ctx.lineTo(endX, FLOOR_Y - 3);
      ctx.lineTo(endX - fighter.facing * 10, FLOOR_Y + 8);
      ctx.lineTo(startX, FLOOR_Y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Dash / Special afterimages
  for (const ghost of fighter.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.44;
    drawLayeredFighter(ctx, fighter, ghost.x, ghost.y, ghost.facing, true);
    ctx.restore();
  }

  // 4. Main layered vector fighter
  ctx.save();
  drawLayeredFighter(ctx, fighter, fighter.x, fighter.y, fighter.facing, false);
  ctx.restore();

  // 5. Multi-layer crescent slash / kinetic weapon arc
  if (fighter.state === 'attack' && fighter.activeMove) {
    drawAttackArc(ctx, fighter);
  }

  // 6. Crystalline Guard / Parry barrier
  if (fighter.state === 'guard' || fighter.state === 'blockstun' || fighter.guardFlash > 0) {
    drawGuardShield(ctx, fighter);
  }

  // 7. Optional hitbox & hurtbox overlay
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

function drawTaperedLimb(ctx, x1, y1, x2, y2, wStart, wEnd, fillColor, highlightColor) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * wStart * 0.5, y1 + ny * wStart * 0.5);
  ctx.lineTo(x2 + nx * wEnd * 0.5, y2 + ny * wEnd * 0.5);
  ctx.lineTo(x2 - nx * wEnd * 0.5, y2 - ny * wEnd * 0.5);
  ctx.lineTo(x1 - nx * wStart * 0.5, y1 - ny * wStart * 0.5);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  if (highlightColor) {
    ctx.beginPath();
    ctx.moveTo(x1 + nx * wStart * 0.2, y1 + ny * wStart * 0.2);
    ctx.lineTo(x2 + nx * wEnd * 0.2, y2 + ny * wEnd * 0.2);
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2.2;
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
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }

  // Back leg (thigh + shin + shin guard)
  const backKneeX = (pose.backFoot.x - 6) * 0.56 - 9;
  const backKneeY = (hipY + pose.backFoot.y) * 0.52;
  const legW = sil === 'bruiser' ? 24 : 18;
  drawTaperedLimb(ctx, -6, hipY, backKneeX, backKneeY, legW, legW * 0.78, trim);
  drawTaperedLimb(ctx, backKneeX, backKneeY, pose.backFoot.x, pose.backFoot.y - 5, legW * 0.82, legW * 0.6, trim);

  // Back arm + secondary weapon (for Ratu's off-hand keris)
  const armW = sil === 'bruiser' ? 22 : 15;
  const backElbowX = (shoulderX - 10 + pose.backArm.x) * 0.5 - 6;
  const backElbowY = (shoulderY + 6 + pose.backArm.y) * 0.5 + 8;
  drawTaperedLimb(ctx, shoulderX - 10, shoulderY + 6, backElbowX, backElbowY, armW, armW * 0.82, primary);
  drawTaperedLimb(ctx, backElbowX, backElbowY, pose.backArm.x, pose.backArm.y, armW * 0.82, armW * 0.68, skin);
  if (sil === 'rusher' && !isGhost) {
    drawKerisBlade(ctx, pose.backArm.x, pose.backArm.y, 34, -0.35, accent);
  }

  // Layered armored torso
  const torsoTopW = sil === 'bruiser' ? 34 : sil === 'rusher' ? 24 : 26;
  const torsoBotW = sil === 'bruiser' ? 23 : 16;
  ctx.beginPath();
  ctx.moveTo(shoulderX - torsoTopW, shoulderY - 6);
  ctx.lineTo(shoulderX + torsoTopW, shoulderY - 6);
  ctx.lineTo(torsoBotW, hipY + 8);
  ctx.lineTo(-torsoBotW, hipY + 8);
  ctx.closePath();
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Inner chest plate / vest V-cut + Nusantara gold/trim motif
  ctx.beginPath();
  ctx.moveTo(shoulderX - torsoTopW * 0.55, shoulderY - 4);
  ctx.lineTo(shoulderX + 4, shoulderY + 34);
  ctx.lineTo(shoulderX + torsoTopW * 0.55, shoulderY - 4);
  ctx.lineTo(shoulderX + torsoTopW * 0.35, shoulderY - 4);
  ctx.lineTo(shoulderX + 4, shoulderY + 20);
  ctx.lineTo(shoulderX - torsoTopW * 0.35, shoulderY - 4);
  ctx.closePath();
  ctx.fillStyle = secondary;
  ctx.fill();

  // Waist armor tasset & belt
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-torsoBotW - 3, hipY - 5);
  ctx.lineTo(torsoBotW + 3, hipY - 5);
  ctx.lineTo(torsoBotW + 7, hipY + 14);
  ctx.lineTo(-torsoBotW - 7, hipY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = secondary;
  ctx.fillRect(-torsoBotW - 1, hipY - 6, (torsoBotW + 1) * 2, 9);
  ctx.strokeRect(-torsoBotW - 1, hipY - 6, (torsoBotW + 1) * 2, 9);

  // Front leg + greave
  const frontKneeX = (pose.frontFoot.x + 8) * 0.56 + 11;
  const frontKneeY = (hipY + pose.frontFoot.y) * 0.52;
  drawTaperedLimb(ctx, 8, hipY, frontKneeX, frontKneeY, legW * 1.05, legW * 0.82, primary, accent);
  drawTaperedLimb(ctx, frontKneeX, frontKneeY, pose.frontFoot.x, pose.frontFoot.y - 5, legW * 0.84, legW * 0.62, trim, secondary);

  // Armored boot / foot wrap
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(pose.frontFoot.x - 10, pose.frontFoot.y - 9);
  ctx.lineTo(pose.frontFoot.x + 17, pose.frontFoot.y - 3);
  ctx.lineTo(pose.frontFoot.x + 15, pose.frontFoot.y + 2);
  ctx.lineTo(pose.frontFoot.x - 11, pose.frontFoot.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Sculpted Head + Jawline (no plain stickman circle!)
  ctx.beginPath();
  const hr = sil === 'bruiser' ? 19 : 17;
  ctx.moveTo(headX - hr * 0.82, headY - hr * 0.6);
  ctx.quadraticCurveTo(headX, headY - hr * 1.15, headX + hr * 0.92, headY - hr * 0.5);
  ctx.lineTo(headX + hr * 0.95, headY + hr * 0.35);
  ctx.lineTo(headX + hr * 0.4, headY + hr * 0.95);
  ctx.lineTo(headX - hr * 0.65, headY + hr * 0.78);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Character-specific headgear / hair / crest
  drawHeadgear(ctx, sil, headX, headY, primary, secondary, trim, accent, fighter.sashPhase, isGhost);

  // Sharp glowing eye slit
  if (!isGhost) {
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(headX + 4, headY - 5);
    ctx.lineTo(headX + 15, headY - 7);
    ctx.lineTo(headX + 13, headY - 1);
    ctx.lineTo(headX + 4, headY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(headX + 7, headY - 5, 5, 2.5);
  }

  // Front arm (upper arm + forearm)
  const frontElbowX = (shoulderX + 8 + pose.frontArm.x) * 0.5 - 4;
  const frontElbowY = (shoulderY + 6 + pose.frontArm.y) * 0.5 + 9;
  drawTaperedLimb(ctx, shoulderX + 8, shoulderY + 6, frontElbowX, frontElbowY, armW * 1.05, armW * 0.85, primary, accent);
  drawTaperedLimb(ctx, frontElbowX, frontElbowY, pose.frontArm.x, pose.frontArm.y, armW * 0.88, armW * 0.72, secondary);

  // Layered shoulder pauldron
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 10, shoulderY - 10);
  ctx.lineTo(shoulderX + 24, shoulderY - 12);
  ctx.lineTo(shoulderX + 20, shoulderY + 10);
  ctx.lineTo(shoulderX - 4, shoulderY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Signature weapon / gauntlet
  drawSignatureWeapon(ctx, sil, pose.frontArm, pose.backArm, primary, secondary, accent, fighter, isGhost);
}

function drawHeadgear(ctx, sil, hx, hy, primary, secondary, trim, accent, phase, isGhost) {
  const wave = Math.sin(phase * 1.35) * 9;
  if (sil === 'striker') {
    // Spiky hair + Indigo-Gold Iket Headband with twin flowing ribbons
    ctx.fillStyle = '#151c36';
    ctx.beginPath();
    ctx.moveTo(hx - 17, hy - 8);
    ctx.lineTo(hx - 24, hy - 26);
    ctx.lineTo(hx - 4, hy - 22);
    ctx.lineTo(hx + 6, hy - 32);
    ctx.lineTo(hx + 16, hy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = secondary;
    ctx.fillRect(hx - 18, hy - 14, 36, 8);
    ctx.strokeRect(hx - 18, hy - 14, 36, 8);
    if (!isGhost) {
      ctx.beginPath();
      ctx.moveTo(hx - 17, hy - 10);
      ctx.quadraticCurveTo(hx - 42, hy - 16 + wave, hx - 62, hy - 2 - wave);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (sil === 'rusher') {
    // Crimson Mask + Swept-back obsidian ponytail + silver hairpin crest
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + 1);
    ctx.lineTo(hx + 16, hy + 1);
    ctx.lineTo(hx + 10, hy + 16);
    ctx.lineTo(hx - 10, hy + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 4);
    ctx.quadraticCurveTo(hx - 2, hy - 28, hx + 18, hy - 10);
    ctx.lineTo(hx - 14, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (!isGhost) {
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy - 12);
      ctx.quadraticCurveTo(hx - 40, hy - 24 + wave * 0.6, hx - 54, hy - 4 - wave * 0.5);
      ctx.lineTo(hx - 38, hy + 2 - wave * 0.4);
      ctx.closePath();
      ctx.fillStyle = trim;
      ctx.fill();
      ctx.stroke();
    }
  } else if (sil === 'bruiser') {
    // Ceremonial Horned Bronze Mahkota Crown
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(hx - 20, hy - 8);
    ctx.lineTo(hx - 26, hy - 26);
    ctx.lineTo(hx - 10, hy - 18);
    ctx.lineTo(hx, hy - 34);
    ctx.lineTo(hx + 12, hy - 18);
    ctx.lineTo(hx + 22, hy - 24);
    ctx.lineTo(hx + 18, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(hx + 2, hy - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (sil === 'zoner') {
    // Wide Layered Bamboo Caping Hat + Ivory Veil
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
    ctx.lineTo(hx + 2, hy - 32);
    ctx.lineTo(hx + 34, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.fillRect(hx - 22, hy - 11, 44, 4);
  }
}

function drawKerisBlade(ctx, x, y, len, angle, accent) {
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
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawSignatureWeapon(ctx, sil, frontArm, backArm, primary, secondary, accent, fighter, isGhost) {
  if (sil === 'zoner') {
    // Crescent-Tipped Wind Staff (Tongkat Angin)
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

    // Crescent moon finial at staff tip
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
    // Primary Wavy Keris
    const bladeLen = fighter.state === 'attack' ? 58 : 42;
    drawKerisBlade(ctx, frontArm.x, frontArm.y, bladeLen, fighter.state === 'attack' ? 0.08 : -0.25, accent);
    return;
  }

  if (sil === 'bruiser') {
    // Giant Carved Basalt & Bronze Gauntlet with Jade Rune
    ctx.save();
    ctx.translate(frontArm.x, frontArm.y);
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 30, 28, 7);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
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

  // KALA: Solar Knuckle-Blade
  ctx.save();
  ctx.translate(frontArm.x, frontArm.y);
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-8, -9);
  ctx.lineTo(22, -4);
  ctx.lineTo(28, 0);
  ctx.lineTo(18, 8);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
}

function drawAttackArc(ctx, fighter) {
  const m = fighter.activeMove;
  if (fighter.moveFrame < m.startup - 1 || fighter.moveFrame > m.startup + m.active + 4) {
    return;
  }

  const pal = fighter.config.palette;
  const progress = (fighter.moveFrame - (m.startup - 1)) / (m.active + 5);
  const alpha = Math.max(0, 1 - Math.abs(progress - 0.42) * 1.45);
  const reach = m.reach;

  ctx.save();
  ctx.translate(fighter.x, fighter.y + m.offsetY);
  ctx.scale(fighter.facing, 1);
  ctx.globalAlpha = Math.min(0.96, alpha + 0.18);

  if (m.arcStyle === 'solarArc' || m.arcStyle === 'crimsonVortex' || m.arcStyle === 'jadeQuake' || m.arcStyle === 'windVortex') {
    // Multi-layer Special Crescent Wave
    const grad = ctx.createLinearGradient(12, 0, reach + 28, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, pal.spark);
    grad.addColorStop(1, '#ffffff');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(18, -m.height * 0.56);
    ctx.quadraticCurveTo(reach * 0.78, -m.height * 0.8, reach + 24, 0);
    ctx.quadraticCurveTo(reach * 0.78, m.height * 0.8, 18, m.height * 0.56);
    ctx.quadraticCurveTo(reach * 0.46, 0, 18, -m.height * 0.56);
    ctx.closePath();
    ctx.fill();

    // Outer & inner razor crescents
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
    // Rising Anti-Air Crescent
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
    // Multi-layer Crescent Slash + Motion Smear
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

  // Hexagonal crystal barrier facets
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

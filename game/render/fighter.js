import { FLOOR_Y, getActiveHitbox, getHurtbox } from '../engine/combat.js';

const OUTLINE = '#0c101b';

export function renderFighter(ctx, fighter, showHitboxes = false) {
  const pal = fighter.config.palette;

  // 1. Contact shadow on floor
  const heightAboveFloor = Math.max(0, FLOOR_Y - fighter.y);
  const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 360);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 14, 0.56)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, FLOOR_Y + 6, 52 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Dash / Special afterimages
  for (const ghost of fighter.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.42;
    drawFighterBody(ctx, fighter, ghost.x, ghost.y, ghost.facing, true);
    ctx.restore();
  }

  // 3. Main articulated fighter body
  ctx.save();
  drawFighterBody(ctx, fighter, fighter.x, fighter.y, fighter.facing, false);
  ctx.restore();

  // 4. Active attack kinetic arc / weapon trail
  if (fighter.state === 'attack' && fighter.activeMove) {
    drawAttackArc(ctx, fighter);
  }

  // 5. Guard shield barrier when blocking or parrying
  if (fighter.state === 'guard' || fighter.state === 'blockstun' || fighter.guardFlash > 0) {
    drawGuardShield(ctx, fighter);
  }

  // 6. Optional debug/tactical hitbox & hurtbox overlay
  if (showHitboxes) {
    const hurt = getHurtbox(fighter);
    ctx.save();
    ctx.strokeStyle = 'rgba(80, 220, 255, 0.85)';
    ctx.fillStyle = 'rgba(80, 220, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
    ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

    const hit = getActiveHitbox(fighter);
    if (hit) {
      ctx.strokeStyle = 'rgba(255, 82, 82, 0.95)';
      ctx.fillStyle = 'rgba(255, 82, 82, 0.24)';
      ctx.fillRect(hit.x, hit.y, hit.w, hit.h);
      ctx.strokeRect(hit.x, hit.y, hit.w, hit.h);
    }
    ctx.restore();
  }
}

function getPose(fighter) {
  const t = fighter.stateFrame;
  const breath = Math.sin(t * 0.11) * 3;
  const isBruiser = fighter.config.silhouette === 'bruiser';
  const bodyScale = isBruiser ? 1.24 : fighter.config.silhouette === 'rusher' ? 1.08 : 1.13;

  let crouchDrop = fighter.crouching ? 44 : 0;
  let torsoLean = 0.08;
  let bodyTilt = 0;
  let frontArm = { x: 46, y: -102 + breath };
  let backArm = { x: -26, y: -96 + breath };
  let frontFoot = { x: 30, y: 0 };
  let backFoot = { x: -30, y: 0 };

  if (fighter.state === 'walk') {
    const stride = Math.sin(t * 0.28) * 26;
    frontFoot.x = 24 + stride;
    backFoot.x = -24 - stride;
    torsoLean = 0.16;
  } else if (fighter.state === 'dash') {
    torsoLean = 0.38;
    frontFoot.x = 38;
    backFoot.x = -46;
    frontArm = { x: 52, y: -94 };
    backArm = { x: -48, y: -88 };
  } else if (fighter.state === 'jump') {
    frontFoot = { x: 24, y: -22 };
    backFoot = { x: -28, y: -14 };
    frontArm = { x: 42, y: -124 };
    backArm = { x: -32, y: -116 };
  } else if (fighter.state === 'guard' || fighter.state === 'blockstun') {
    torsoLean = -0.14;
    frontArm = { x: 36, y: -118 + crouchDrop * 0.6 };
    backArm = { x: 24, y: -102 + crouchDrop * 0.6 };
    frontFoot.x = 24;
    backFoot.x = -34;
  } else if (fighter.state === 'hitstun') {
    torsoLean = -0.34;
    frontArm = { x: 18, y: -112 };
    backArm = { x: -38, y: -104 };
    frontFoot.x = 18;
    backFoot.x = -36;
  } else if (fighter.state === 'knockdown' || fighter.state === 'ko') {
    bodyTilt = -1.28;
    crouchDrop = 82;
    frontArm = { x: 42, y: -64 };
    backArm = { x: -36, y: -56 };
    frontFoot = { x: 48, y: -6 };
    backFoot = { x: -38, y: -2 };
  } else if (fighter.state === 'victory') {
    torsoLean = -0.05;
    frontArm = { x: 24, y: -182 };
    backArm = { x: -34, y: -110 };
    frontFoot.x = 28;
    backFoot.x = -26;
  } else if (fighter.state === 'attack' && fighter.activeMove) {
    const m = fighter.activeMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;

    if (isStartup) {
      torsoLean = -0.22;
      frontArm = { x: -22, y: -108 };
      backArm = { x: -34, y: -96 };
    } else if (fighter.activeMoveKey === 'jab') {
      torsoLean = isActive ? 0.28 : 0.16;
      frontArm = { x: isActive ? 88 : 58, y: -106 };
      backArm = { x: -24, y: -96 };
    } else if (fighter.activeMoveKey === 'heavy') {
      torsoLean = isActive ? 0.34 : 0.18;
      if (fighter.config.silhouette === 'striker') {
        // High thunder kick
        frontFoot = { x: isActive ? 98 : 56, y: isActive ? -92 : -44 };
        backFoot = { x: -20, y: 0 };
        frontArm = { x: -16, y: -112 };
      } else {
        frontArm = { x: isActive ? 104 : 68, y: -104 };
        backArm = { x: -32, y: -94 };
        frontFoot.x = 46;
      }
    } else if (fighter.activeMoveKey === 'sweep') {
      crouchDrop = 54;
      torsoLean = -0.22;
      frontFoot = { x: isActive ? 102 : 62, y: -14 };
      backFoot = { x: -32, y: 0 };
      frontArm = { x: -18, y: -56 };
    } else if (fighter.activeMoveKey === 'antiair') {
      torsoLean = -0.1;
      frontArm = { x: isActive ? 54 : 36, y: isActive ? -194 : -148 };
      backArm = { x: -24, y: -98 };
      frontFoot = { x: 26, y: isActive ? -18 : 0 };
    } else if (fighter.activeMoveKey === 'special') {
      torsoLean = isActive ? 0.42 : 0.2;
      frontArm = { x: isActive ? 114 : 74, y: -112 };
      backArm = { x: isActive ? 74 : -26, y: -104 };
      frontFoot.x = 52;
      backFoot.x = -42;
    }
  }

  return { bodyScale, crouchDrop, torsoLean, bodyTilt, frontArm, backArm, frontFoot, backFoot, breath };
}

function drawLimb(ctx, x1, y1, x2, y2, width, fillColor) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 6;
  ctx.stroke();

  ctx.strokeStyle = fillColor;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawFighterBody(ctx, fighter, x, y, facing, isGhost) {
  const pal = fighter.config.palette;
  const sil = fighter.config.silhouette;
  const pose = getPose(fighter);
  const flash = !isGhost && fighter.hitFlash > 0 && fighter.hitFlash % 2 === 1;

  const primary = isGhost ? pal.accent : flash ? '#ffffff' : pal.primary;
  const secondary = isGhost ? pal.spark : flash ? '#ffffff' : pal.secondary;
  const trim = isGhost ? pal.primary : flash ? '#ffe8b6' : pal.trim;
  const skin = isGhost ? pal.accent : flash ? '#ffffff' : pal.skin;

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

  // Flowing sash / selendang behind body
  if (!isGhost) {
    const wave1 = Math.sin(fighter.sashPhase) * 14;
    const wave2 = Math.cos(fighter.sashPhase * 1.2) * 18;
    ctx.beginPath();
    ctx.moveTo(-6, hipY + 4);
    ctx.quadraticCurveTo(-40, hipY + 18 + wave1, -76, hipY + 34 + wave2);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // Back leg
  const backKneeX = (pose.backFoot.x - 6) * 0.55 - 8;
  const backKneeY = (hipY + pose.backFoot.y) * 0.52;
  drawLimb(ctx, -6, hipY, backKneeX, backKneeY, sil === 'bruiser' ? 22 : 17, trim);
  drawLimb(ctx, backKneeX, backKneeY, pose.backFoot.x, pose.backFoot.y - 6, sil === 'bruiser' ? 20 : 15, trim);

  // Back arm
  drawLimb(ctx, shoulderX - 10, shoulderY + 6, pose.backArm.x, pose.backArm.y, sil === 'bruiser' ? 19 : 14, primary);

  // Torso (distinct shape per silhouette)
  ctx.beginPath();
  if (sil === 'bruiser') {
    ctx.moveTo(shoulderX - 30, shoulderY - 4);
    ctx.lineTo(shoulderX + 32, shoulderY - 4);
    ctx.lineTo(22, hipY + 8);
    ctx.lineTo(-22, hipY + 8);
  } else if (sil === 'rusher') {
    ctx.moveTo(shoulderX - 24, shoulderY);
    ctx.lineTo(shoulderX + 24, shoulderY);
    ctx.lineTo(15, hipY + 6);
    ctx.lineTo(-16, hipY + 6);
  } else {
    ctx.moveTo(shoulderX - 22, shoulderY);
    ctx.lineTo(shoulderX + 24, shoulderY);
    ctx.lineTo(18, hipY + 6);
    ctx.lineTo(-18, hipY + 6);
  }
  ctx.closePath();
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Diagonal chest sash / armor trim
  ctx.beginPath();
  ctx.moveTo(shoulderX - 18, shoulderY + 4);
  ctx.lineTo(14, hipY + 4);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = sil === 'bruiser' ? 10 : 7;
  ctx.stroke();

  // Waist belt
  ctx.fillStyle = secondary;
  ctx.fillRect(-20, hipY - 4, 40, 11);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-20, hipY - 4, 40, 11);

  // Front leg
  const frontKneeX = (pose.frontFoot.x + 8) * 0.55 + 10;
  const frontKneeY = (hipY + pose.frontFoot.y) * 0.52;
  drawLimb(ctx, 8, hipY, frontKneeX, frontKneeY, sil === 'bruiser' ? 23 : 18, primary);
  drawLimb(ctx, frontKneeX, frontKneeY, pose.frontFoot.x, pose.frontFoot.y - 6, sil === 'bruiser' ? 20 : 15, trim);

  // Foot wraps
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.ellipse(pose.frontFoot.x + 4, pose.frontFoot.y - 4, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Head + unique character headgear silhouette
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, sil === 'bruiser' ? 19 : 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Character-specific crown/headband/hair
  drawHeadgear(ctx, sil, headX, headY, primary, secondary, trim, fighter.sashPhase, isGhost);

  // Focused martial eyes
  if (!isGhost) {
    ctx.fillStyle = '#0c101b';
    ctx.fillRect(headX + 5, headY - 4, 7, 3.5);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(headX + 7, headY - 3, 4, 2);
  }

  // Front arm + weapon/gauntlet
  drawLimb(ctx, shoulderX + 8, shoulderY + 6, pose.frontArm.x, pose.frontArm.y, sil === 'bruiser' ? 21 : 15, primary);

  // Hand / Gauntlet / Weapon
  drawWeaponOrFist(ctx, sil, pose.frontArm, pose.backArm, secondary, pal.accent, fighter, isGhost);

  // Shoulder pauldron for Bruiser & Rusher
  if (sil === 'bruiser') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(shoulderX + 10, shoulderY + 4, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (sil === 'rusher') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 18, shoulderY - 2);
    ctx.lineTo(shoulderX + 26, shoulderY - 6);
    ctx.lineTo(shoulderX + 16, shoulderY + 14);
    ctx.lineTo(shoulderX - 24, shoulderY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawHeadgear(ctx, sil, hx, hy, primary, secondary, trim, phase, isGhost) {
  const tailWave = Math.sin(phase * 1.4) * 8;
  if (sil === 'striker') {
    // Ikatan kepala (Solar headband with flowing gold tails)
    ctx.fillStyle = secondary;
    ctx.fillRect(hx - 18, hy - 14, 36, 8);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(hx - 18, hy - 14, 36, 8);
    if (!isGhost) {
      ctx.beginPath();
      ctx.moveTo(hx - 17, hy - 10);
      ctx.quadraticCurveTo(hx - 38, hy - 14 + tailWave, hx - 54, hy - 2 - tailWave);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  } else if (sil === 'rusher') {
    // Sharp twin-crest hair & crimson headband
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(hx - 2, hy - 8, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 14);
    ctx.lineTo(hx - 32, hy - 28 + tailWave * 0.4);
    ctx.lineTo(hx - 6, hy - 22);
    ctx.closePath();
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (sil === 'bruiser') {
    // Bronze ceremonial brow crest
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(hx - 18, hy - 10);
    ctx.lineTo(hx, hy - 26);
    ctx.lineTo(hx + 20, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (sil === 'zoner') {
    // Conical/crescent bamboo wind hat trim
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(hx - 28, hy - 10);
    ctx.lineTo(hx + 2, hy - 30);
    ctx.lineTo(hx + 28, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawWeaponOrFist(ctx, sil, frontArm, backArm, secondary, accent, fighter, isGhost) {
  if (sil === 'zoner') {
    // Long luminous bamboo/kinetic staff (Tongkat)
    const isAttacking = fighter.state === 'attack';
    const extend = isAttacking ? 128 : 74;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(backArm.x - 24, backArm.y + 18);
    ctx.lineTo(frontArm.x + extend, frontArm.y - (isAttacking ? 4 : 18));
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // Glowing staff tip
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(frontArm.x + extend, frontArm.y - (isAttacking ? 4 : 18), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (sil === 'rusher') {
    // Curved ceremonial Keris blade
    const bladeLen = fighter.state === 'attack' ? 54 : 36;
    ctx.beginPath();
    ctx.moveTo(frontArm.x, frontArm.y);
    ctx.quadraticCurveTo(frontArm.x + bladeLen * 0.55, frontArm.y - 12, frontArm.x + bladeLen, frontArm.y - 4);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = isGhost ? accent : '#f8fafc';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    return;
  }

  if (sil === 'bruiser') {
    // Heavy bronze gauntlet
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(frontArm.x, frontArm.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    return;
  }

  // Striker wrapped fist
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.arc(frontArm.x, frontArm.y, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawAttackArc(ctx, fighter) {
  const m = fighter.activeMove;
  if (fighter.moveFrame < m.startup - 1 || fighter.moveFrame > m.startup + m.active + 3) {
    return;
  }

  const pal = fighter.config.palette;
  const progress = (fighter.moveFrame - (m.startup - 1)) / (m.active + 4);
  const alpha = Math.max(0, 1 - Math.abs(progress - 0.45) * 1.5);
  const reach = m.reach;

  ctx.save();
  ctx.translate(fighter.x, fighter.y + m.offsetY);
  ctx.scale(fighter.facing, 1);
  ctx.globalAlpha = Math.min(0.95, alpha + 0.15);

  if (m.arcStyle === 'solarArc' || m.arcStyle === 'crimsonVortex' || m.arcStyle === 'jadeQuake' || m.arcStyle === 'windVortex') {
    // Dramatic Special Move energy wave
    const grad = ctx.createLinearGradient(12, 0, reach + 24, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.5, pal.spark);
    grad.addColorStop(1, '#ffffff');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(16, -m.height * 0.48);
    ctx.quadraticCurveTo(reach * 0.72, -m.height * 0.72, reach + 18, 0);
    ctx.quadraticCurveTo(reach * 0.72, m.height * 0.72, 16, m.height * 0.48);
    ctx.quadraticCurveTo(reach * 0.42, 0, 16, -m.height * 0.48);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(reach * 0.48, 0, reach * 0.56, -0.78, 0.78);
    ctx.stroke();
  } else if (m.arcStyle === 'upper') {
    // Rising Anti-Air crescent
    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, 24, reach * 0.78, -Math.PI * 0.75, -Math.PI * 0.08);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(24, 24, reach * 0.78, -Math.PI * 0.7, -Math.PI * 0.12);
    ctx.stroke();
  } else if (m.arcStyle === 'sweep') {
    // Low sweeping slash
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.ellipse(reach * 0.54, 4, reach * 0.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 8);
    ctx.quadraticCurveTo(reach * 0.62, -10, reach + 6, 4);
    ctx.stroke();
  } else {
    // Crisp forward strike crescent / thrust showing reach clearly
    ctx.strokeStyle = pal.spark;
    ctx.lineWidth = fighter.activeMoveKey === 'heavy' ? 16 : 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, -m.height * 0.32);
    ctx.quadraticCurveTo(reach * 0.85, -m.height * 0.1, reach + 8, 0);
    ctx.quadraticCurveTo(reach * 0.82, m.height * 0.18, 22, m.height * 0.3);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = fighter.activeMoveKey === 'heavy' ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(36, -m.height * 0.16);
    ctx.quadraticCurveTo(reach * 0.86, 0, reach + 6, 0);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGuardShield(ctx, fighter) {
  const shieldX = fighter.x + fighter.facing * 48;
  const shieldY = fighter.y - (fighter.crouching ? 62 : 108);
  const pulse = fighter.guardFlash > 0 ? 1.18 : 1.0;

  ctx.save();
  ctx.translate(shieldX, shieldY);
  ctx.scale(fighter.facing, 1);

  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 62 * pulse);
  grad.addColorStop(0, fighter.guardFlash > 0 ? 'rgba(224, 249, 255, 0.82)' : 'rgba(94, 234, 255, 0.36)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26 * pulse, 64 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = fighter.guardFlash > 0 ? '#ffffff' : '#67e8f9';
  ctx.lineWidth = fighter.guardFlash > 0 ? 5 : 3;
  ctx.beginPath();
  ctx.arc(-14, 0, 56 * pulse, -0.95, 0.95);
  ctx.stroke();

  ctx.restore();
}

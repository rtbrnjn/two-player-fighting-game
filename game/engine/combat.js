export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 800;
export const FLOOR_Y = 664;
export const STAGE_LEFT = 112;
export const STAGE_RIGHT = 1168;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

const GRAVITY = 0.88;
const PARRY_WINDOW_FRAMES = 7;
const GUARD_MAX = 100;
const GUARD_REGEN = 0.28;
const DASH_DURATION = 11;
const KNOCKDOWN_FRAMES = 32;

export function createFighterState(slot, config, startX, facing) {
  return {
    slot,
    config,
    x: startX,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: config.maxHp,
    displayHp: config.maxHp,
    meter: 25,
    guard: GUARD_MAX,
    state: 'idle',
    stateFrame: 0,
    stunFrames: 0,
    parryFrames: 0,
    crouching: false,
    grounded: true,
    activeMoveKey: null,
    activeMove: null,
    moveFrame: 0,
    moveHasHit: false,
    comboCount: 0,
    comboDamage: 0,
    comboTimer: 0,
    hitFlash: 0,
    guardFlash: 0,
    lastHitMoveTag: '',
    roundsWon: 0,
    hitsLanded: 0,
    maxCombo: 0,
    parriesLanded: 0,
    afterimages: [],
    sashPhase: slot === 'p1' ? 0 : Math.PI,
  };
}

export function createMatchState(p1Config, p2Config, stage, mode = '2p') {
  return {
    mode,
    stage,
    roundNumber: 1,
    timerFrames: ROUND_SECONDS * 60,
    phase: 'intro', // 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
    phaseFrames: 75,
    hitstopFrames: 0,
    shakePower: 0,
    shakeX: 0,
    shakeY: 0,
    bannerText: 'ROUND 1',
    bannerSubtext: 'SIAP TARUNG',
    winnerSlot: null,
    roundWinnerSlot: null,
    showHitboxes: false,
    tickCount: 0,
    fighters: [
      createFighterState('p1', p1Config, 400, 1),
      createFighterState('p2', p2Config, 880, -1),
    ],
  };
}

export function resetRoundState(match) {
  const [f1, f2] = match.fighters;
  const p1Wins = f1.roundsWon;
  const p2Wins = f2.roundsWon;
  const p1Stats = { hits: f1.hitsLanded, maxCombo: f1.maxCombo, parries: f1.parriesLanded };
  const p2Stats = { hits: f2.hitsLanded, maxCombo: f2.maxCombo, parries: f2.parriesLanded };
  const p1Meter = Math.min(100, Math.max(25, f1.meter * 0.6));
  const p2Meter = Math.min(100, Math.max(25, f2.meter * 0.6));

  match.fighters[0] = createFighterState('p1', f1.config, 400, 1);
  match.fighters[1] = createFighterState('p2', f2.config, 880, -1);
  match.fighters[0].roundsWon = p1Wins;
  match.fighters[1].roundsWon = p2Wins;
  match.fighters[0].hitsLanded = p1Stats.hits;
  match.fighters[0].maxCombo = p1Stats.maxCombo;
  match.fighters[0].parriesLanded = p1Stats.parries;
  match.fighters[1].hitsLanded = p2Stats.hits;
  match.fighters[1].maxCombo = p2Stats.maxCombo;
  match.fighters[1].parriesLanded = p2Stats.parries;
  match.fighters[0].meter = p1Meter;
  match.fighters[1].meter = p2Meter;

  match.timerFrames = ROUND_SECONDS * 60;
  match.phase = 'intro';
  match.phaseFrames = 75;
  match.hitstopFrames = 0;
  match.shakePower = 0;
  match.roundWinnerSlot = null;
  match.bannerText = `ROUND ${match.roundNumber}`;
  match.bannerSubtext = 'SIAP TARUNG';
}

export function getHurtbox(fighter) {
  const isBruiser = fighter.config.silhouette === 'bruiser';
  const width = isBruiser ? 82 : 68;
  const height = fighter.crouching ? 118 : 178;
  return {
    x: fighter.x - width / 2,
    y: fighter.y - height,
    w: width,
    h: height,
  };
}

export function getActiveHitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.activeMove) return null;
  const m = fighter.activeMove;
  if (fighter.moveFrame < m.startup || fighter.moveFrame >= m.startup + m.active) {
    return null;
  }
  const boxX = fighter.facing === 1 ? fighter.x + 12 : fighter.x - 12 - m.reach;
  return {
    x: boxX,
    y: fighter.y + m.offsetY - m.height / 2,
    w: m.reach,
    h: m.height,
  };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function canAct(fighter) {
  return (
    fighter.state === 'idle' ||
    fighter.state === 'walk' ||
    fighter.state === 'crouch' ||
    fighter.state === 'guard' ||
    fighter.state === 'jump'
  );
}

function isHoldingBack(fighter, input) {
  return (fighter.facing === 1 && input.held.left) || (fighter.facing === -1 && input.held.right);
}

function isBlockingMove(defender, input, move) {
  if (!defender.grounded) return false;
  if (defender.state !== 'guard' && defender.state !== 'blockstun' && !isHoldingBack(defender, input)) {
    return false;
  }
  if (defender.state === 'attack' || defender.state === 'hitstun' || defender.state === 'knockdown' || defender.state === 'dash') {
    return false;
  }
  if (move.hitLevel === 'low' && !defender.crouching && defender.parryFrames <= 0) {
    return false;
  }
  return true;
}

function startMove(fighter, moveKey, fx, audio) {
  const move = fighter.config.moves[moveKey];
  if (!move) return false;
  if (move.cost && fighter.meter < move.cost) return false;
  if (move.cost) {
    fighter.meter = Math.max(0, fighter.meter - move.cost);
  }
  fighter.state = 'attack';
  fighter.activeMoveKey = moveKey;
  fighter.activeMove = move;
  fighter.moveFrame = 0;
  fighter.moveHasHit = false;
  fighter.crouching = moveKey === 'sweep';
  if (move.lunge) {
    fighter.vx = fighter.facing * move.lunge;
  } else if (fighter.grounded) {
    fighter.vx *= 0.25;
  }
  if (moveKey === 'special') {
    fx.spawnSpecialFlash(fighter);
    audio.playSpecial();
  } else {
    audio.playSwing(moveKey === 'heavy' || moveKey === 'sweep');
  }
  return true;
}

function updateFighterControls(fighter, opponent, input, fx, audio) {
  fighter.stateFrame += 1;
  fighter.sashPhase += 0.14 + Math.min(0.18, Math.abs(fighter.vx) * 0.025);
  if (fighter.hitFlash > 0) fighter.hitFlash -= 1;
  if (fighter.guardFlash > 0) fighter.guardFlash -= 1;
  if (fighter.parryFrames > 0) fighter.parryFrames -= 1;

  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= 1;
    if (fighter.comboTimer === 0) {
      fighter.comboCount = 0;
      fighter.comboDamage = 0;
    }
  }

  // Smooth trailing damage bar
  if (fighter.displayHp > fighter.hp) {
    fighter.displayHp = Math.max(fighter.hp, fighter.displayHp - 4.2);
  } else {
    fighter.displayHp = fighter.hp;
  }

  // Update afterimages
  for (let i = fighter.afterimages.length - 1; i >= 0; i -= 1) {
    fighter.afterimages[i].alpha -= 0.12;
    if (fighter.afterimages[i].alpha <= 0) {
      fighter.afterimages.splice(i, 1);
    }
  }

  // Stun / knockdown / KO / victory states
  if (fighter.state === 'ko' || fighter.state === 'victory') {
    fighter.vx *= 0.85;
    return;
  }

  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.stunFrames -= 1;
    fighter.vx *= fighter.grounded ? 0.82 : 0.96;
    if (fighter.stunFrames <= 0) {
      fighter.state = fighter.grounded ? 'idle' : 'jump';
      fighter.stateFrame = 0;
    }
    return;
  }

  if (fighter.state === 'knockdown') {
    fighter.stunFrames -= 1;
    fighter.vx *= 0.84;
    if (fighter.stunFrames <= 0 && fighter.grounded) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.crouching = false;
    }
    return;
  }

  if (fighter.state === 'dash') {
    if (fighter.stateFrame % 3 === 0) {
      fighter.afterimages.push({
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        alpha: 0.55,
      });
    }
    if (fighter.stateFrame >= DASH_DURATION) {
      fighter.state = 'idle';
      fighter.vx *= 0.35;
    }
    return;
  }

  if (fighter.state === 'attack') {
    const move = fighter.activeMove;
    fighter.moveFrame += 1;
    if (fighter.grounded) {
      fighter.vx *= 0.8;
    }
    if (fighter.activeMoveKey === 'special' && fighter.moveFrame % 2 === 0) {
      fighter.afterimages.push({
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        alpha: 0.65,
      });
    }
    const totalFrames = move.startup + move.active + move.recovery;
    // Allow Jab -> Heavy or Jab/Heavy -> Special cancel on hit
    if (fighter.moveHasHit && fighter.moveFrame >= move.startup + 2) {
      if (input.consume('special') && fighter.meter >= 50 && fighter.activeMoveKey !== 'special') {
        startMove(fighter, 'special', fx, audio);
        return;
      }
      if (fighter.activeMoveKey === 'jab' && input.consume('heavy')) {
        startMove(fighter, input.held.down ? 'sweep' : 'heavy', fx, audio);
        return;
      }
    }
    if (fighter.moveFrame >= totalFrames) {
      fighter.state = fighter.grounded ? 'idle' : 'jump';
      fighter.activeMoveKey = null;
      fighter.activeMove = null;
      fighter.moveFrame = 0;
      fighter.crouching = false;
    }
    return;
  }

  // Face opponent when idle/walking/guarding on ground
  if (fighter.grounded && canAct(fighter)) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  // Guard regeneration when not guarding
  if (fighter.state !== 'guard' && fighter.guard < GUARD_MAX) {
    fighter.guard = Math.min(GUARD_MAX, fighter.guard + GUARD_REGEN);
  }

  // Guard / Parry input
  if (fighter.grounded && input.pressed.guard) {
    fighter.parryFrames = PARRY_WINDOW_FRAMES;
  }

  // Priority attack inputs (buffered!)
  if (canAct(fighter)) {
    if (input.consume('special') && fighter.meter >= 50) {
      startMove(fighter, 'special', fx, audio);
      return;
    }
    if (input.consume('heavy')) {
      const moveKey = input.held.down && fighter.grounded ? 'sweep' : 'heavy';
      startMove(fighter, moveKey, fx, audio);
      return;
    }
    if (input.consume('jab')) {
      const moveKey = (input.held.down || input.held.up) && fighter.grounded ? 'antiair' : 'jab';
      startMove(fighter, moveKey, fx, audio);
      return;
    }
  }

  // Dash input (double-tap or Shift)
  if (fighter.grounded && input.consume('dash')) {
    const dir = input.dashRequestDir || (input.held.left ? -1 : input.held.right ? 1 : fighter.facing);
    input.clearDashRequest();
    fighter.state = 'dash';
    fighter.stateFrame = 0;
    fighter.crouching = false;
    fighter.vx = dir * fighter.config.dashSpeed;
    fx.spawnDust(fighter.x, FLOOR_Y, -dir);
    audio.playDash();
    return;
  }

  // Explicit guard hold
  if (fighter.grounded && input.held.guard) {
    fighter.state = 'guard';
    fighter.crouching = input.held.down;
    fighter.vx *= 0.65;
    return;
  }

  // Jump
  if (fighter.grounded && input.held.up) {
    fighter.grounded = false;
    fighter.crouching = false;
    fighter.state = 'jump';
    fighter.stateFrame = 0;
    fighter.vy = fighter.config.jumpVel;
    const moveDir = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
    fighter.vx = moveDir * fighter.config.walkSpeed * 1.15;
    fx.spawnDust(fighter.x, FLOOR_Y, 0);
    audio.playJump();
    return;
  }

  // Crouch
  if (fighter.grounded && input.held.down) {
    fighter.state = 'crouch';
    fighter.crouching = true;
    fighter.vx *= 0.7;
    return;
  }

  // Walk / Idle
  if (fighter.grounded) {
    fighter.crouching = false;
    const moveDir = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
    if (moveDir !== 0) {
      fighter.state = 'walk';
      const backScale = moveDir === fighter.facing ? 1.0 : 0.82;
      fighter.vx = moveDir * fighter.config.walkSpeed * backScale;
    } else {
      fighter.state = 'idle';
      fighter.vx *= 0.72;
    }
  }
}

function integratePhysics(fighter, fx) {
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;

  if (!fighter.grounded) {
    fighter.vy += GRAVITY;
    if (fighter.y >= FLOOR_Y) {
      fighter.y = FLOOR_Y;
      fighter.vy = 0;
      fighter.grounded = true;
      fx.spawnDust(fighter.x, FLOOR_Y, 0);
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
    }
  }

  if (fighter.x < STAGE_LEFT) {
    fighter.x = STAGE_LEFT;
    if (fighter.vx < 0) fighter.vx = 0;
  } else if (fighter.x > STAGE_RIGHT) {
    fighter.x = STAGE_RIGHT;
    if (fighter.vx > 0) fighter.vx = 0;
  }
}

function separatePushboxes(f1, f2) {
  const minDist = 78;
  const dx = f2.x - f1.x;
  const dist = Math.abs(dx);
  const verticalOverlap = Math.abs(f1.y - f2.y) < 120;
  if (verticalOverlap && dist < minDist) {
    const push = (minDist - dist) / 2;
    const sign = dx >= 0 ? 1 : -1;
    f1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f1.x - sign * push));
    f2.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f2.x + sign * push));
  }
}

function resolveHit(match, attacker, defender, defenderInput, fx, audio, onSlowMo) {
  if (attacker.moveHasHit) return;
  const hitbox = getActiveHitbox(attacker);
  if (!hitbox) return;
  if (defender.state === 'knockdown' || defender.state === 'ko') return;

  const hurtbox = getHurtbox(defender);
  if (!rectsOverlap(hitbox, hurtbox)) return;

  const move = attacker.activeMove;

  // Anti-air invulnerability check if defender is doing anti-air vs airborne attacker
  if (
    !attacker.grounded &&
    defender.state === 'attack' &&
    defender.activeMove?.antiAirInvuln &&
    defender.moveFrame < defender.activeMove.startup + defender.activeMove.active
  ) {
    return;
  }

  attacker.moveHasHit = true;
  const impactX = Math.max(hurtbox.x, Math.min(hurtbox.x + hurtbox.w, hitbox.x + (attacker.facing === 1 ? hitbox.w * 0.72 : hitbox.w * 0.28)));
  const impactY = Math.max(hurtbox.y + 18, Math.min(hurtbox.y + hurtbox.h - 16, hitbox.y + hitbox.h * 0.5));

  // 1. Just Parry check!
  if (defender.parryFrames > 0) {
    defender.parryFrames = 0;
    defender.parriesLanded += 1;
    defender.meter = Math.min(100, defender.meter + 25);
    defender.guard = Math.min(GUARD_MAX, defender.guard + 20);
    defender.guardFlash = 14;
    defender.state = 'idle';
    defender.vx = -attacker.facing * 4;
    attacker.stunFrames = 14;
    attacker.state = 'hitstun';
    attacker.activeMove = null;
    match.hitstopFrames = 10;
    match.shakePower = 8;
    fx.spawnParryBurst(impactX, impactY);
    fx.spawnCallout(defender.slot, 'JUST PARRY!', '#5ef2ff');
    audio.playParry();
    return;
  }

  // 2. Block check
  if (isBlockingMove(defender, defenderInput, move)) {
    const chipDmg = Math.max(1, move.chip);
    defender.hp = Math.max(1, defender.hp - chipDmg);
    defender.guard = Math.max(0, defender.guard - move.damage * 0.22);
    defender.guardFlash = 10;
    attacker.meter = Math.min(100, attacker.meter + move.meterGain * 0.5);
    defender.meter = Math.min(100, defender.meter + 6);

    if (defender.guard <= 0) {
      // Guard Break!
      defender.guard = GUARD_MAX * 0.6;
      defender.state = 'hitstun';
      defender.stunFrames = 28;
      defender.vx = attacker.facing * (move.pushback * 1.1);
      match.hitstopFrames = 8;
      match.shakePower = 9;
      fx.spawnHitSparks(impactX, impactY, '#ff9f43', attacker.facing, 1.35);
      fx.spawnCallout(attacker.slot, 'GUARD BREAK!', '#ff9f43');
      audio.playGuardBreak();
    } else {
      defender.state = 'blockstun';
      defender.stunFrames = move.blockstun;
      defender.vx = attacker.facing * (move.pushback * 0.72);
      match.hitstopFrames = Math.max(3, move.hitstop - 1);
      match.shakePower = 3.5;
      fx.spawnBlockSparks(impactX, impactY, attacker.facing);
      audio.playBlock();
    }
    return;
  }

  // 3. Clean Hit / Counter Hit!
  const isCounter = defender.state === 'attack' && defender.moveFrame < (defender.activeMove?.startup || 0);
  const comboScaling = Math.max(0.55, 1 - attacker.comboCount * 0.12);
  const rawDamage = move.damage * (isCounter ? 1.2 : 1.0) * comboScaling;
  const finalDamage = Math.max(10, Math.round(rawDamage));

  defender.hp = Math.max(0, defender.hp - finalDamage);
  defender.hitFlash = 10;
  defender.activeMove = null;
  defender.activeMoveKey = null;

  attacker.comboCount += 1;
  attacker.comboDamage += finalDamage;
  attacker.comboTimer = 58;
  attacker.hitsLanded += 1;
  if (attacker.comboCount > attacker.maxCombo) {
    attacker.maxCombo = attacker.comboCount;
  }
  attacker.lastHitMoveTag = move.name;
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.meter = Math.min(100, defender.meter + Math.round(move.meterGain * 0.65));

  const kbScale = 1 / defender.config.weight;
  defender.vx = attacker.facing * move.pushback * kbScale;
  if (move.knockbackY < 0) {
    defender.vy = move.knockbackY * kbScale;
    defender.grounded = false;
  }

  match.hitstopFrames = move.hitstop + (isCounter ? 3 : 0);
  match.shakePower = attacker.activeMoveKey === 'special' ? 14 : move.damage >= 110 ? 9 : 5;

  const sparkIntensity = attacker.activeMoveKey === 'special' ? 1.65 : move.damage >= 110 ? 1.25 : 0.9;
  fx.spawnHitSparks(impactX, impactY, attacker.config.palette.spark, attacker.facing, sparkIntensity);
  fx.spawnDamageNumber(
    impactX,
    impactY - 22,
    finalDamage,
    isCounter ? 'CRIT!' : attacker.activeMoveKey === 'special' ? 'SURYA!' : '',
    isCounter ? '#ff7b8e' : '#ffd452',
  );

  if (isCounter) {
    fx.spawnCallout(attacker.slot, 'COUNTER HIT!', '#ffd452');
  } else if (attacker.activeMoveKey === 'special') {
    fx.spawnCallout(attacker.slot, move.name.toUpperCase() + '!', attacker.config.palette.spark);
  }

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.vx = attacker.facing * 14;
    defender.vy = -10;
    defender.grounded = false;
    match.hitstopFrames = 14;
    match.shakePower = 18;
    onSlowMo(0.32, 34);
    audio.playKO();
    finishRound(match, attacker.slot, 'K.O.!');
  } else if (move.knockdown) {
    defender.state = 'knockdown';
    defender.stunFrames = KNOCKDOWN_FRAMES;
    audio.playHit(true);
  } else {
    defender.state = 'hitstun';
    defender.stunFrames = move.hitstun + (isCounter ? 4 : 0);
    audio.playHit(move.damage >= 100);
  }
}

function finishRound(match, winnerSlot, headline) {
  match.roundWinnerSlot = winnerSlot;
  if (winnerSlot) {
    const winner = match.fighters.find((f) => f.slot === winnerSlot);
    const loser = match.fighters.find((f) => f.slot !== winnerSlot);
    winner.roundsWon += 1;
    if (loser.hp > 0) loser.state = 'idle';
    winner.state = 'victory';

    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      match.phase = 'matchEnd';
      match.phaseFrames = 140;
      match.winnerSlot = winnerSlot;
      match.bannerText = headline;
      match.bannerSubtext = `${winner.config.name} WINS THE MATCH!`;
    } else {
      match.phase = 'roundEnd';
      match.phaseFrames = 125;
      match.bannerText = headline;
      match.bannerSubtext = `${winner.config.name} TAKES ROUND ${match.roundNumber}`;
    }
  } else {
    match.phase = 'roundEnd';
    match.phaseFrames = 125;
    match.bannerText = 'TIME OVER';
    match.bannerSubtext = 'DOUBLE DRAW';
  }
}

export function stepCombat(match, p1Input, p2Input, fx, audio, onSlowMo) {
  match.tickCount += 1;

  // Decay screen shake
  if (match.shakePower > 0.2) {
    match.shakeX = (Math.random() * 2 - 1) * match.shakePower;
    match.shakeY = (Math.random() * 2 - 1) * match.shakePower * 0.7;
    match.shakePower *= 0.82;
  } else {
    match.shakePower = 0;
    match.shakeX = 0;
    match.shakeY = 0;
  }

  // Hitstop freeze frames: pause fighters while particles keep shimmering
  if (match.hitstopFrames > 0) {
    match.hitstopFrames -= 1;
    fx.update(0.35);
    return;
  }

  fx.update(1);

  const [f1, f2] = match.fighters;

  if (match.phase === 'intro') {
    match.phaseFrames -= 1;
    f1.sashPhase += 0.1;
    f2.sashPhase += 0.1;
    if (match.phaseFrames === 28) {
      match.bannerText = 'TARUNG!';
      match.bannerSubtext = 'FIGHT!';
      audio.playRoundBell();
    }
    if (match.phaseFrames <= 0) {
      match.phase = 'fight';
      match.bannerText = '';
      match.bannerSubtext = '';
    }
    return;
  }

  if (match.phase === 'roundEnd') {
    integratePhysics(f1, fx);
    integratePhysics(f2, fx);
    f1.vx *= 0.86;
    f2.vx *= 0.86;
    f1.sashPhase += 0.1;
    f2.sashPhase += 0.1;
    match.phaseFrames -= 1;
    if (match.phaseFrames <= 0) {
      match.roundNumber += 1;
      resetRoundState(match);
    }
    return;
  }

  if (match.phase === 'matchEnd') {
    integratePhysics(f1, fx);
    integratePhysics(f2, fx);
    f1.vx *= 0.86;
    f2.vx *= 0.86;
    f1.sashPhase += 0.1;
    f2.sashPhase += 0.1;
    if (match.phaseFrames > 0) match.phaseFrames -= 1;
    return;
  }

  // Active fight timer
  if (match.timerFrames > 0) {
    match.timerFrames -= 1;
    if (match.timerFrames === 0) {
      const p1Ratio = f1.hp / f1.config.maxHp;
      const p2Ratio = f2.hp / f2.config.maxHp;
      const winner = p1Ratio > p2Ratio ? 'p1' : p2Ratio > p1Ratio ? 'p2' : null;
      finishRound(match, winner, 'TIME OVER');
      return;
    }
  }

  updateFighterControls(f1, f2, p1Input, fx, audio);
  updateFighterControls(f2, f1, p2Input, fx, audio);

  integratePhysics(f1, fx);
  integratePhysics(f2, fx);
  separatePushboxes(f1, f2);

  resolveHit(match, f1, f2, p2Input, fx, audio, onSlowMo);
  if (match.phase === 'fight') {
    resolveHit(match, f2, f1, p1Input, fx, audio, onSlowMo);
  }
}

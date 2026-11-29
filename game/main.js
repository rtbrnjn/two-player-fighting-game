import { FIGHTER_ROSTER, getFighterById } from './data/fighters.js';
import { STAGES } from './data/stages.js';
import { createAiController } from './engine/ai.js';
import { createSoundEngine } from './engine/audio.js';
import { ARENA_HEIGHT, ARENA_WIDTH, createMatchState, stepCombat } from './engine/combat.js';
import { createInputManager } from './engine/input.js';
import { createGameLoop } from './engine/loop.js';
import { renderFighter } from './render/fighter.js';
import { createFxManager } from './render/fx.js';
import { createHudRenderer } from './render/hud.js';
import { getFighterPortraitSvg } from './render/portraits.js';
import { renderStage } from './render/stage.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const rosterOverlay = document.getElementById('roster-overlay');
const rosterGrid = document.getElementById('roster-grid');
const matchEndOverlay = document.getElementById('match-end-overlay');
const winnerHeadline = document.getElementById('winner-headline');
const winnerScoreline = document.getElementById('winner-scoreline');

const input = createInputManager();
const ai = createAiController();
const audio = createSoundEngine();
const fx = createFxManager();
const hud = createHudRenderer();

let selectedP1Id = 'kala';
let selectedP2Id = 'ratu';
let selectedStageIdx = 0;
let selectedMode = '2p'; // '2p' | 'ai'
let isRosterOpen = false;
let match = createMatchState(getFighterById(selectedP1Id), getFighterById(selectedP2Id), STAGES[selectedStageIdx], selectedMode);

const loop = createGameLoop({
  onTick() {
    input.tick();
    if (!isRosterOpen) {
      const p1Snap = input.getSnapshot('p1');
      const p2Snap = match.mode === 'ai'
        ? ai.computeInput(match.fighters[1], match.fighters[0])
        : input.getSnapshot('p2');
      stepCombat(match, p1Snap, p2Snap, fx, audio, (factor, frames) => {
        loop.setSlowMotion(factor, frames);
      });
      syncMatchEndOverlay();
    } else {
      match.tickCount += 1;
    }
    input.endTick();
  },
  onRender() {
    ctx.save();
    ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.translate(match.shakeX, match.shakeY);

    renderStage(ctx, match.stage, match.tickCount);
    // Draw defending/idle fighter behind active attacker so strikes read cleanly
    const [f1, f2] = match.fighters;
    if (f1.state === 'attack' && f2.state !== 'attack') {
      renderFighter(ctx, f2, match.showHitboxes);
      renderFighter(ctx, f1, match.showHitboxes);
    } else {
      renderFighter(ctx, f1, match.showHitboxes);
      renderFighter(ctx, f2, match.showHitboxes);
    }
    fx.render(ctx);
    ctx.restore();

    hud.render(match);
  },
});

function startNewMatch() {
  fx.clear();
  match = createMatchState(
    getFighterById(selectedP1Id),
    getFighterById(selectedP2Id),
    STAGES[selectedStageIdx],
    selectedMode,
  );
  matchEndOverlay.classList.add('hidden');
  isRosterOpen = false;
  rosterOverlay.classList.add('hidden');
  syncToolbarLabels();
  audio.playUiClick();
}

function syncMatchEndOverlay() {
  if (match.phase === 'matchEnd' && match.phaseFrames <= 85) {
    const winner = match.fighters.find((f) => f.slot === match.winnerSlot);
    winnerHeadline.textContent = `${winner.config.name} WINS!`;
    winnerScoreline.textContent = `FINAL ROUNDS ${match.fighters[0].roundsWon} - ${match.fighters[1].roundsWon}`;
    const statsEl = document.getElementById('winner-stats');
    statsEl.innerHTML = `
      <div class="stat-pill"><div class="stat-val">${winner.maxCombo} HITS</div><div class="stat-lbl">MAX COMBO</div></div>
      <div class="stat-pill"><div class="stat-val">${winner.hitsLanded}</div><div class="stat-lbl">HITS LANDED</div></div>
      <div class="stat-pill"><div class="stat-val">${winner.parriesLanded}</div><div class="stat-lbl">JUST PARRIES</div></div>
    `;
    matchEndOverlay.classList.remove('hidden');
  }
}

function syncToolbarLabels() {
  document.getElementById('btn-toggle-mode').textContent = selectedMode === '2p' ? '2P LOCAL' : '1P VS AI';
  document.getElementById('btn-hitboxes').classList.toggle('active', match.showHitboxes);
  document.getElementById('btn-mute').textContent = audio.isMuted() ? 'SFX OFF' : 'SFX ON';
}

function renderMoveTable(tbodyId, fighter) {
  const tbody = document.getElementById(tbodyId);
  const keys = ['jab', 'heavy', 'sweep', 'antiair', 'special'];
  tbody.innerHTML = keys
    .map((key) => {
      const m = fighter.moves[key];
      const barPx = Math.round((m.reach / 270) * 52);
      return `<tr>
        <td>${m.name} <small style="color:#94a3b8">(${m.tag})</small></td>
        <td>${m.startup}f</td>
        <td>${m.active}f</td>
        <td>${m.recovery}f</td>
        <td><div class="range-cell"><span class="range-bar" style="width:${barPx}px"></span><span>${m.reach}px</span></div></td>
        <td>${m.damage}</td>
      </tr>`;
    })
    .join('');
}

function renderRosterModal() {
  rosterGrid.innerHTML = FIGHTER_ROSTER.map((fighter) => {
    const isP1 = fighter.id === selectedP1Id;
    const isP2 = fighter.id === selectedP2Id;
    const classes = ['fighter-card'];
    if (isP1) classes.push('selected-p1');
    if (isP2) classes.push('selected-p2');

    return `<article class="${classes.join(' ')}" data-fighter-id="${fighter.id}">
      <div class="card-top">
        <div class="card-swatch">${getFighterPortraitSvg(fighter)}</div>
        <div class="card-name">${fighter.name}</div>
      </div>
      <div class="card-role">${fighter.title} · ${fighter.archetype}</div>
      <div class="card-stats">
        <span>HP ${fighter.maxHp}</span>
        <span>SPD ${fighter.walkSpeed.toFixed(1)}</span>
        <span>REACH ${fighter.moves.heavy.reach}px</span>
      </div>
      <div class="card-pick-row">
        <button class="pick-btn ${isP1 ? 'p1-active' : ''}" data-pick-slot="p1" data-pick-id="${fighter.id}" type="button">${isP1 ? 'P1 READY' : 'PICK P1'}</button>
        <button class="pick-btn ${isP2 ? 'p2-active' : ''}" data-pick-slot="p2" data-pick-id="${fighter.id}" type="button">${isP2 ? 'P2 READY' : 'PICK P2'}</button>
      </div>
    </article>`;
  }).join('');

  const p1Fighter = getFighterById(selectedP1Id);
  const p2Fighter = getFighterById(selectedP2Id);
  document.getElementById('roster-p1-label').textContent = `P1 · ${p1Fighter.name} (${p1Fighter.style})`;
  document.getElementById('roster-p2-label').textContent = `${selectedMode === 'ai' ? 'AI' : 'P2'} · ${p2Fighter.name} (${p2Fighter.style})`;
  renderMoveTable('p1-movelist-body', p1Fighter);
  renderMoveTable('p2-movelist-body', p2Fighter);
  document.getElementById('p1-matchup-note').textContent = `${p1Fighter.name} (${p1Fighter.archetype}): Jab into Heavy or cancel on hit into ${p1Fighter.moves.special.name} (50% Surya).`;
  document.getElementById('p2-matchup-note').textContent = `${p2Fighter.name} (${p2Fighter.archetype}): Control space with ${p2Fighter.moves.heavy.name} (${p2Fighter.moves.heavy.reach}px reach) or punish jumps with ${p2Fighter.moves.antiair.name}.`;

  document.getElementById('mode-2p').classList.toggle('active', selectedMode === '2p');
  document.getElementById('mode-ai').classList.toggle('active', selectedMode === 'ai');
  document.getElementById('stage-0').classList.toggle('active', selectedStageIdx === 0);
  document.getElementById('stage-1').classList.toggle('active', selectedStageIdx === 1);
}

function openRoster() {
  isRosterOpen = true;
  matchEndOverlay.classList.add('hidden');
  renderRosterModal();
  rosterOverlay.classList.remove('hidden');
  audio.playUiClick();
}

// Event bindings
rosterGrid.addEventListener('click', (event) => {
  const pickBtn = event.target.closest('[data-pick-slot]');
  if (pickBtn) {
    const slot = pickBtn.dataset.pickSlot;
    const id = pickBtn.dataset.pickId;
    if (slot === 'p1') selectedP1Id = id;
    else selectedP2Id = id;
    renderRosterModal();
    audio.playUiClick();
    return;
  }
  const card = event.target.closest('[data-fighter-id]');
  if (card) {
    selectedP1Id = card.dataset.fighterId;
    renderRosterModal();
    audio.playUiClick();
  }
});

document.getElementById('mode-2p').addEventListener('click', () => {
  selectedMode = '2p';
  renderRosterModal();
  audio.playUiClick();
});

document.getElementById('mode-ai').addEventListener('click', () => {
  selectedMode = 'ai';
  renderRosterModal();
  audio.playUiClick();
});

document.getElementById('stage-0').addEventListener('click', () => {
  selectedStageIdx = 0;
  renderRosterModal();
  audio.playUiClick();
});

document.getElementById('stage-1').addEventListener('click', () => {
  selectedStageIdx = 1;
  renderRosterModal();
  audio.playUiClick();
});

document.getElementById('btn-start-match').addEventListener('click', startNewMatch);
document.getElementById('btn-rematch').addEventListener('click', startNewMatch);
document.getElementById('btn-quick-rematch').addEventListener('click', startNewMatch);
document.getElementById('btn-change-fighters').addEventListener('click', openRoster);
document.getElementById('btn-roster').addEventListener('click', () => {
  if (isRosterOpen) startNewMatch();
  else openRoster();
});

document.getElementById('btn-toggle-mode').addEventListener('click', () => {
  selectedMode = selectedMode === '2p' ? 'ai' : '2p';
  match.mode = selectedMode;
  syncToolbarLabels();
  audio.playUiClick();
});

document.getElementById('btn-hitboxes').addEventListener('click', () => {
  match.showHitboxes = !match.showHitboxes;
  syncToolbarLabels();
  audio.playUiClick();
});

document.getElementById('btn-mute').addEventListener('click', () => {
  audio.toggleMute();
  syncToolbarLabels();
});

input.onGlobalKey((code) => {
  if (code === 'Enter') {
    if (isRosterOpen || match.phase === 'matchEnd') {
      startNewMatch();
    }
  } else if (code === 'Escape') {
    if (isRosterOpen) {
      isRosterOpen = false;
      rosterOverlay.classList.add('hidden');
    } else {
      openRoster();
    }
  }
});

renderRosterModal();
syncToolbarLabels();
loop.start();

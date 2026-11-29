import { getFighterPortraitSvg } from './portraits.js';

export function createHudRenderer() {
  const lastPortraitId = { p1: '', p2: '' };
  const els = {
    p1Name: document.getElementById('hud-p1-name'),
    p1Style: document.getElementById('hud-p1-style'),
    p1Hp: document.getElementById('hud-p1-hp'),
    p1Trail: document.getElementById('hud-p1-trail'),
    p1Guard: document.getElementById('hud-p1-guard'),
    p1Meter: document.getElementById('hud-p1-meter'),
    p1MeterLabel: document.getElementById('hud-p1-meter-label'),
    p1Rounds: document.getElementById('hud-p1-rounds'),
    p1Combo: document.getElementById('hud-p1-combo'),
    p1Emblem: document.getElementById('hud-p1-emblem'),

    p2Name: document.getElementById('hud-p2-name'),
    p2Style: document.getElementById('hud-p2-style'),
    p2Hp: document.getElementById('hud-p2-hp'),
    p2Trail: document.getElementById('hud-p2-trail'),
    p2Guard: document.getElementById('hud-p2-guard'),
    p2Meter: document.getElementById('hud-p2-meter'),
    p2MeterLabel: document.getElementById('hud-p2-meter-label'),
    p2Rounds: document.getElementById('hud-p2-rounds'),
    p2Combo: document.getElementById('hud-p2-combo'),
    p2Emblem: document.getElementById('hud-p2-emblem'),

    timer: document.getElementById('hud-timer'),
    roundLabel: document.getElementById('hud-round-label'),
    banner: document.getElementById('center-banner'),
    bannerMain: document.getElementById('banner-main'),
    bannerSub: document.getElementById('banner-sub'),
  };

  function syncFighter(fighter, prefix) {
    const hpPct = Math.max(0, Math.min(100, (fighter.hp / fighter.config.maxHp) * 100));
    const trailPct = Math.max(0, Math.min(100, (fighter.displayHp / fighter.config.maxHp) * 100));
    const meterPct = Math.max(0, Math.min(100, fighter.meter));
    const guardPct = Math.max(0, Math.min(100, fighter.guard));

    els[`${prefix}Name`].textContent = fighter.config.name;
    els[`${prefix}Style`].textContent = fighter.config.title.toUpperCase();
    if (lastPortraitId[prefix] !== fighter.config.id) {
      lastPortraitId[prefix] = fighter.config.id;
      els[`${prefix}Emblem`].innerHTML = getFighterPortraitSvg(fighter.config);
    }

    els[`${prefix}Hp`].style.width = `${hpPct.toFixed(1)}%`;
    els[`${prefix}Trail`].style.width = `${trailPct.toFixed(1)}%`;
    els[`${prefix}Guard`].style.width = `${guardPct.toFixed(1)}%`;
    els[`${prefix}Meter`].style.width = `${meterPct.toFixed(1)}%`;

    const ready = fighter.meter >= 50;
    els[`${prefix}Meter`].classList.toggle('ready', ready);
    els[`${prefix}MeterLabel`].textContent = ready
      ? `SURYA ${Math.floor(meterPct)}% · SPECIAL READY`
      : `SURYA ${Math.floor(meterPct)}%`;

    const orbs = els[`${prefix}Rounds`].children;
    for (let i = 0; i < orbs.length; i += 1) {
      orbs[i].classList.toggle('won', i < fighter.roundsWon);
    }

    const comboEl = els[`${prefix}Combo`];
    if (fighter.comboCount >= 2 && fighter.comboTimer > 0) {
      comboEl.classList.add('visible');
      comboEl.innerHTML = `<span class="combo-num">${fighter.comboCount} HITS</span><span class="combo-dmg">${fighter.comboDamage} DMG · ${fighter.lastHitMoveTag}</span>`;
    } else {
      comboEl.classList.remove('visible');
    }
  }

  function render(match) {
    syncFighter(match.fighters[0], 'p1');
    syncFighter(match.fighters[1], 'p2');

    const seconds = Math.ceil(match.timerFrames / 60);
    els.timer.textContent = String(Math.max(0, seconds)).padStart(2, '0');
    els.timer.classList.toggle('urgent', seconds <= 10);
    els.roundLabel.textContent = `ROUND ${match.roundNumber} · ${match.mode === '2p' ? '2P LOCAL' : 'VS AI'}`;

    if (match.bannerText) {
      els.banner.classList.add('visible');
      els.bannerMain.textContent = match.bannerText;
      els.bannerSub.textContent = match.bannerSubtext;
    } else {
      els.banner.classList.remove('visible');
    }
  }

  return { render };
}

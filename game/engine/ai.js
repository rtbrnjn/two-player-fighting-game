export function createAiController() {
  let decisionCooldown = 0;
  let desiredMove = null;
  let guardTimer = 0;
  let walkDir = 0;
  let wantCrouch = false;

  function computeInput(aiFighter, opponent) {
    const held = {
      left: false,
      right: false,
      up: false,
      down: false,
      jab: false,
      heavy: false,
      guard: false,
      special: false,
      dash: false,
    };
    const pressed = {};
    const buffered = {};

    const dx = opponent.x - aiFighter.x;
    const dist = Math.abs(dx);
    const toward = dx >= 0 ? 1 : -1;

    if (guardTimer > 0) {
      guardTimer -= 1;
      held.guard = true;
      held.down = wantCrouch;
    }

    // Reactive defense when opponent swings nearby
    if (opponent.state === 'attack' && opponent.activeMove && dist < opponent.activeMove.reach + 45) {
      if (guardTimer === 0 && Math.random() < 0.24) {
        guardTimer = 14;
        wantCrouch = opponent.activeMove.hitLevel === 'low';
        held.guard = true;
        held.down = wantCrouch;
        if (Math.random() < 0.28) {
          pressed.guard = true;
        }
      }
    }

    // Anti-air reaction
    if (!opponent.grounded && dist < 135 && decisionCooldown <= 0 && Math.random() < 0.35) {
      held.down = true;
      buffered.jab = true;
      decisionCooldown = 18;
    } else if (decisionCooldown <= 0 && guardTimer === 0) {
      decisionCooldown = 10 + Math.floor(Math.random() * 14);
      const jabReach = aiFighter.config.moves.jab.reach;
      const heavyReach = aiFighter.config.moves.heavy.reach;
      const specialReach = aiFighter.config.moves.special.reach;

      if (aiFighter.meter >= 50 && dist < specialReach - 15 && dist > 85 && Math.random() < 0.34) {
        buffered.special = true;
        walkDir = 0;
      } else if (dist < jabReach + 12) {
        const roll = Math.random();
        if (roll < 0.45) {
          buffered.jab = true;
        } else if (roll < 0.72) {
          held.down = true;
          buffered.heavy = true;
        } else if (roll < 0.88) {
          buffered.heavy = true;
        } else {
          walkDir = -toward;
        }
      } else if (dist < heavyReach + 18) {
        const roll = Math.random();
        if (roll < 0.42) {
          buffered.heavy = true;
        } else if (roll < 0.65) {
          walkDir = toward;
          buffered.dash = true;
        } else {
          walkDir = toward;
        }
      } else {
        walkDir = toward;
        if (dist > 340 && Math.random() < 0.3) {
          buffered.dash = true;
        }
      }
    } else {
      decisionCooldown -= 1;
    }

    if (guardTimer === 0) {
      if (walkDir < 0) held.left = true;
      if (walkDir > 0) held.right = true;
    }

    return {
      held,
      pressed,
      dashRequestDir: walkDir || toward,
      isBuffered: (action) => Boolean(buffered[action]),
      consume: (action) => {
        if (buffered[action]) {
          buffered[action] = false;
          return true;
        }
        return false;
      },
      clearDashRequest: () => {},
    };
  }

  return { computeInput };
}

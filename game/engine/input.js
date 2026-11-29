const BUFFER_FRAMES = 8;
const DOUBLE_TAP_WINDOW = 14;

const KEY_BINDINGS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    jab: 'KeyF',
    heavy: 'KeyG',
    guard: 'KeyH',
    special: 'KeyR',
    dash: 'ShiftLeft',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    jab: 'KeyJ',
    heavy: 'KeyK',
    guard: 'KeyL',
    special: 'KeyU',
    dash: 'ShiftRight',
  },
};

function createPlayerInputState() {
  return {
    held: {
      left: false,
      right: false,
      up: false,
      down: false,
      jab: false,
      heavy: false,
      guard: false,
      special: false,
      dash: false,
    },
    pressed: {},
    buffer: {},
    lastTapDir: 0,
    lastTapFrame: -100,
    dashRequestDir: 0,
  };
}

export function createInputManager() {
  const players = {
    p1: createPlayerInputState(),
    p2: createPlayerInputState(),
  };
  let frameCount = 0;
  let globalListeners = [];

  function findAction(code) {
    for (const slot of ['p1', 'p2']) {
      const map = KEY_BINDINGS[slot];
      for (const [action, boundCode] of Object.entries(map)) {
        if (boundCode === code) return { slot, action };
      }
    }
    return null;
  }

  function handleKeyDown(event) {
    if (event.repeat) return;
    const match = findAction(event.code);
    if (match) {
      event.preventDefault();
      const st = players[match.slot];
      if (!st.held[match.action]) {
        st.held[match.action] = true;
        st.pressed[match.action] = true;
        st.buffer[match.action] = frameCount + BUFFER_FRAMES;

        if (match.action === 'left' || match.action === 'right') {
          const dir = match.action === 'right' ? 1 : -1;
          if (st.lastTapDir === dir && frameCount - st.lastTapFrame <= DOUBLE_TAP_WINDOW) {
            st.dashRequestDir = dir;
            st.buffer.dash = frameCount + BUFFER_FRAMES;
          }
          st.lastTapDir = dir;
          st.lastTapFrame = frameCount;
        }
      }
    }

    for (const listener of globalListeners) {
      listener(event.code, event);
    }
  }

  function handleKeyUp(event) {
    const match = findAction(event.code);
    if (match) {
      event.preventDefault();
      players[match.slot].held[match.action] = false;
    }
  }

  function handleBlur() {
    for (const slot of ['p1', 'p2']) {
      for (const key of Object.keys(players[slot].held)) {
        players[slot].held[key] = false;
      }
    }
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  function tick() {
    frameCount += 1;
  }

  function endTick() {
    for (const slot of ['p1', 'p2']) {
      players[slot].pressed = {};
    }
  }

  function isBuffered(slot, action) {
    return (players[slot].buffer[action] || 0) >= frameCount;
  }

  function consumeBuffered(slot, action) {
    if (isBuffered(slot, action)) {
      players[slot].buffer[action] = 0;
      return true;
    }
    return false;
  }

  function getSnapshot(slot) {
    const st = players[slot];
    return {
      held: { ...st.held },
      pressed: { ...st.pressed },
      dashRequestDir: st.dashRequestDir,
      isBuffered: (action) => isBuffered(slot, action),
      consume: (action) => consumeBuffered(slot, action),
      clearDashRequest: () => {
        st.dashRequestDir = 0;
      },
    };
  }

  function onGlobalKey(fn) {
    globalListeners.push(fn);
  }

  function triggerVirtualPress(slot, action) {
    const st = players[slot];
    st.pressed[action] = true;
    st.buffer[action] = frameCount + BUFFER_FRAMES;
  }

  function destroy() {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    globalListeners = [];
  }

  return {
    tick,
    endTick,
    getSnapshot,
    onGlobalKey,
    triggerVirtualPress,
    destroy,
  };
}

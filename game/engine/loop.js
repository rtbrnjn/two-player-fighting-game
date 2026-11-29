const FIXED_STEP_MS = 1000 / 60;
const MAX_FRAME_DELTA_MS = 100;

export function createGameLoop({ onTick, onRender }) {
  let rafId = null;
  let lastTime = 0;
  let accumulator = 0;
  let running = false;
  let slowMoFactor = 1;
  let slowMoTimer = 0;

  function setSlowMotion(factor, durationFrames) {
    slowMoFactor = factor;
    slowMoTimer = durationFrames;
  }

  function stepFrame(now) {
    if (!running) return;
    if (!lastTime) lastTime = now;
    const rawDelta = Math.min(now - lastTime, MAX_FRAME_DELTA_MS);
    lastTime = now;

    const scaledDelta = slowMoTimer > 0 ? rawDelta * slowMoFactor : rawDelta;
    accumulator += scaledDelta;

    let ticks = 0;
    while (accumulator >= FIXED_STEP_MS && ticks < 4) {
      onTick();
      if (slowMoTimer > 0) slowMoTimer -= 1;
      accumulator -= FIXED_STEP_MS;
      ticks += 1;
    }

    onRender();
    rafId = requestAnimationFrame(stepFrame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = 0;
    accumulator = 0;
    rafId = requestAnimationFrame(stepFrame);
  }

  function stop() {
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return { start, stop, setSlowMotion };
}

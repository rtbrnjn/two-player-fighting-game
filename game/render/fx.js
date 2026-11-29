export function createFxManager() {
  const sparks = [];
  const rings = [];
  const callouts = [];

  function spawnHitSparks(x, y, color, dir, intensity = 1) {
    // High-contrast radial burst ring
    rings.push({
      x,
      y,
      radius: 14 * intensity,
      maxRadius: 96 * intensity,
      color,
      alpha: 1,
      lineWidth: 8 * intensity,
      kind: 'hit',
    });
    rings.push({
      x,
      y,
      radius: 6 * intensity,
      maxRadius: 62 * intensity,
      color: '#ffffff',
      alpha: 0.95,
      lineWidth: 5 * intensity,
      kind: 'hit',
    });

    // Sharp directional kinetic streaks
    const count = Math.round(18 * intensity);
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 2.4;
      const angle = (dir >= 0 ? 0 : Math.PI) + spread;
      const speed = (6 + Math.random() * 14) * intensity;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: (18 + Math.random() * 28) * intensity,
        width: (2.8 + Math.random() * 3.4) * intensity,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 1,
        decay: 0.065 + Math.random() * 0.04,
        kind: 'streak',
      });
    }
  }

  function spawnBlockSparks(x, y, dir) {
    rings.push({
      x,
      y,
      radius: 18,
      maxRadius: 84,
      color: '#5ef2ff',
      alpha: 0.95,
      lineWidth: 7,
      kind: 'block',
    });

    for (let i = 0; i < 14; i += 1) {
      const angle = (dir >= 0 ? Math.PI : 0) + (Math.random() - 0.5) * 2.2;
      const speed = 5 + Math.random() * 10;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 14 + Math.random() * 18,
        width: 3.2,
        color: i % 2 === 0 ? '#ffffff' : '#67e8f9',
        life: 1,
        decay: 0.08,
        kind: 'diamond',
      });
    }
  }

  function spawnParryBurst(x, y, accentColor) {
    rings.push({
      x,
      y,
      radius: 16,
      maxRadius: 132,
      color: '#5ef2ff',
      alpha: 1,
      lineWidth: 10,
      kind: 'parry',
    });
    rings.push({
      x,
      y,
      radius: 8,
      maxRadius: 92,
      color: '#ffd452',
      alpha: 1,
      lineWidth: 6,
      kind: 'parry',
    });
    for (let i = 0; i < 20; i += 1) {
      const angle = (Math.PI * 2 * i) / 20;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * 11,
        vy: Math.sin(angle) * 11,
        length: 26,
        width: 4,
        color: i % 2 === 0 ? '#ffd452' : '#ffffff',
        life: 1,
        decay: 0.055,
        kind: 'streak',
      });
    }
  }

  function spawnSpecialFlash(fighter) {
    rings.push({
      x: fighter.x,
      y: fighter.y - 106,
      radius: 22,
      maxRadius: 148,
      color: fighter.config.palette.spark,
      alpha: 0.95,
      lineWidth: 9,
      kind: 'hit',
    });
  }

  function spawnDust(x, y, dir) {
    for (let i = 0; i < 7; i += 1) {
      sparks.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - 4,
        vx: dir * (2 + Math.random() * 3.5) + (Math.random() - 0.5) * 2.5,
        vy: -1.2 - Math.random() * 2.2,
        length: 10 + Math.random() * 10,
        width: 8,
        color: 'rgba(226, 232, 240, 0.55)',
        life: 1,
        decay: 0.06,
        kind: 'dust',
      });
    }
  }

  function spawnCallout(slot, text, color) {
    callouts.push({
      slot,
      text,
      color,
      life: 48,
      maxLife: 48,
    });
  }

  function update(stepScale = 1) {
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.x += s.vx * stepScale;
      s.y += s.vy * stepScale;
      s.vx *= 0.92;
      s.vy *= 0.92;
      s.life -= s.decay * stepScale;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const r = rings[i];
      r.radius += (r.maxRadius - r.radius) * 0.24 * stepScale;
      r.alpha -= 0.075 * stepScale;
      if (r.alpha <= 0) rings.splice(i, 1);
    }

    for (let i = callouts.length - 1; i >= 0; i -= 1) {
      callouts[i].life -= stepScale;
      if (callouts[i].life <= 0) callouts.splice(i, 1);
    }
  }

  function render(ctx) {
    // 1. Expanding shockwave rings
    for (const r of rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * r.alpha;
      ctx.beginPath();
      if (r.kind === 'block') {
        // Hexagonal block ripple
        for (let k = 0; k < 6; k += 1) {
          const ang = (Math.PI * 2 * k) / 6;
          const px = r.x + Math.cos(ang) * r.radius;
          const py = r.y + Math.sin(ang) * r.radius;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Directional sparks & dust
    for (const s of sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      if (s.kind === 'dust') {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.length * (1.2 - s.life * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'diamond') {
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.atan2(s.vy, s.vx));
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(s.length * 0.7, 0);
        ctx.lineTo(0, s.width * 1.4);
        ctx.lineTo(-s.length * 0.7, 0);
        ctx.lineTo(0, -s.width * 1.4);
        ctx.closePath();
        ctx.fill();
      } else {
        const ang = Math.atan2(s.vy, s.vx);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * s.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - Math.cos(ang) * s.length, s.y - Math.sin(ang) * s.length);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Canvas floating callouts (Counter / Parry / Special)
    for (const c of callouts) {
      const progress = 1 - c.life / c.maxLife;
      const x = c.slot === 'p1' ? 230 : 1050;
      const y = 212 - progress * 24;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life / 12);
      ctx.font = '900 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#090c14';
      ctx.strokeText(c.text, x, y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, x, y);
      ctx.restore();
    }
  }

  function clear() {
    sparks.length = 0;
    rings.length = 0;
    callouts.length = 0;
  }

  return {
    spawnHitSparks,
    spawnBlockSparks,
    spawnParryBurst,
    spawnSpecialFlash,
    spawnDust,
    spawnCallout,
    update,
    render,
    clear,
  };
}

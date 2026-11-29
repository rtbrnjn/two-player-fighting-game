export function createFxManager() {
  const sparks = [];
  const rings = [];
  const callouts = [];
  const floatingDamages = [];

  function spawnHitSparks(x, y, color, dir, intensity = 1) {
    // High-contrast radial burst ring + inner star flash
    rings.push({
      x,
      y,
      radius: 14 * intensity,
      maxRadius: 108 * intensity,
      color,
      alpha: 1,
      lineWidth: 9 * intensity,
      kind: 'hit',
    });
    rings.push({
      x,
      y,
      radius: 6 * intensity,
      maxRadius: 68 * intensity,
      color: '#ffffff',
      alpha: 0.96,
      lineWidth: 5 * intensity,
      kind: 'star',
    });

    // Sharp directional kinetic streaks
    const count = Math.round(22 * intensity);
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 2.5;
      const angle = (dir >= 0 ? 0 : Math.PI) + spread;
      const speed = (7 + Math.random() * 15) * intensity;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: (20 + Math.random() * 32) * intensity,
        width: (3 + Math.random() * 3.6) * intensity,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 1,
        decay: 0.06 + Math.random() * 0.04,
        kind: 'streak',
      });
    }
  }

  function spawnBlockSparks(x, y, dir) {
    rings.push({
      x,
      y,
      radius: 18,
      maxRadius: 92,
      color: '#5ef2ff',
      alpha: 0.96,
      lineWidth: 7.5,
      kind: 'block',
    });

    for (let i = 0; i < 16; i += 1) {
      const angle = (dir >= 0 ? Math.PI : 0) + (Math.random() - 0.5) * 2.2;
      const speed = 5 + Math.random() * 11;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 15 + Math.random() * 20,
        width: 3.4,
        color: i % 2 === 0 ? '#ffffff' : '#67e8f9',
        life: 1,
        decay: 0.075,
        kind: 'diamond',
      });
    }
  }

  function spawnParryBurst(x, y) {
    rings.push({
      x,
      y,
      radius: 18,
      maxRadius: 148,
      color: '#5ef2ff',
      alpha: 1,
      lineWidth: 11,
      kind: 'block',
    });
    rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 104,
      color: '#ffd452',
      alpha: 1,
      lineWidth: 6.5,
      kind: 'star',
    });
    for (let i = 0; i < 24; i += 1) {
      const angle = (Math.PI * 2 * i) / 24;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * 12,
        vy: Math.sin(angle) * 12,
        length: 28,
        width: 4.2,
        color: i % 2 === 0 ? '#ffd452' : '#ffffff',
        life: 1,
        decay: 0.052,
        kind: 'diamond',
      });
    }
  }

  function spawnSpecialFlash(fighter) {
    rings.push({
      x: fighter.x,
      y: fighter.y - 108,
      radius: 24,
      maxRadius: 162,
      color: fighter.config.palette.spark,
      alpha: 0.96,
      lineWidth: 9.5,
      kind: 'hit',
    });
  }

  function spawnDust(x, y, dir) {
    for (let i = 0; i < 8; i += 1) {
      sparks.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 4,
        vx: dir * (2 + Math.random() * 3.8) + (Math.random() - 0.5) * 2.5,
        vy: -1.3 - Math.random() * 2.4,
        length: 11 + Math.random() * 11,
        width: 8,
        color: 'rgba(226, 232, 240, 0.58)',
        life: 1,
        decay: 0.058,
        kind: 'dust',
      });
    }
  }

  function spawnCallout(slot, text, color) {
    callouts.push({
      slot,
      text,
      color,
      life: 54,
      maxLife: 54,
    });
  }

  function spawnDamageNumber(x, y, amount, label = '', color = '#ffd452') {
    floatingDamages.push({
      x,
      y: y - 24,
      vy: -1.45,
      text: label ? `-${amount} ${label}` : `-${amount}!`,
      color,
      life: 44,
      maxLife: 44,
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
      r.alpha -= 0.072 * stepScale;
      if (r.alpha <= 0) rings.splice(i, 1);
    }

    for (let i = callouts.length - 1; i >= 0; i -= 1) {
      callouts[i].life -= stepScale;
      if (callouts[i].life <= 0) callouts.splice(i, 1);
    }

    for (let i = floatingDamages.length - 1; i >= 0; i -= 1) {
      const d = floatingDamages[i];
      d.y += d.vy * stepScale;
      d.vy *= 0.96;
      d.life -= stepScale;
      if (d.life <= 0) floatingDamages.splice(i, 1);
    }
  }

  function render(ctx) {
    // 1. Expanding shockwave rings & star flashes
    for (const r of rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * r.alpha;
      ctx.beginPath();
      if (r.kind === 'block') {
        for (let k = 0; k < 6; k += 1) {
          const ang = (Math.PI * 2 * k) / 6;
          const px = r.x + Math.cos(ang) * r.radius;
          const py = r.y + Math.sin(ang) * r.radius;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (r.kind === 'star') {
        for (let k = 0; k < 8; k += 1) {
          const ang = (Math.PI * k) / 4;
          const rad = k % 2 === 0 ? r.radius * 1.15 : r.radius * 0.45;
          const px = r.x + Math.cos(ang) * rad;
          const py = r.y + Math.sin(ang) * rad;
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
        ctx.moveTo(s.length * 0.72, 0);
        ctx.lineTo(0, s.width * 1.45);
        ctx.lineTo(-s.length * 0.72, 0);
        ctx.lineTo(0, -s.width * 1.45);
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

    // 3. Floating combat damage numbers (-148 CRIT!)
    for (const d of floatingDamages) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, d.life / 12);
      ctx.font = '900 24px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#070a12';
      ctx.strokeText(d.text, d.x, d.y);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, d.x, d.y);
      ctx.restore();
    }

    // 4. Canvas callouts (JUST PARRY! / COUNTER! / GUARD BREAK!)
    for (const c of callouts) {
      const progress = 1 - c.life / c.maxLife;
      const x = c.slot === 'p1' ? 245 : 1035;
      const y = 210 - progress * 24;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life / 12);
      ctx.font = '900 30px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#070a12';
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
    floatingDamages.length = 0;
  }

  return {
    spawnHitSparks,
    spawnBlockSparks,
    spawnParryBurst,
    spawnSpecialFlash,
    spawnDust,
    spawnCallout,
    spawnDamageNumber,
    update,
    render,
    clear,
  };
}

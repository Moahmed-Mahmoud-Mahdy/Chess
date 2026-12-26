import React, { useEffect, useRef } from 'react';

interface Props {
  active: boolean;
  rowsCovered: number; // 4 or 5
  coverBottom: boolean; // false = covers top half of board, true = covers bottom half
  secondsLeft: number;
  badgeLabel?: string; // optional custom label (e.g. for Home showcase preview)
}

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  thickness: number;
  alpha: number;
  hue: string;
  layer: 0 | 1 | 2;
}

interface DustPlume {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  phase: number;
  alpha: number;
  warm: boolean;
}

interface DustEddy {
  cx: number;
  cy: number;
  vx: number;
  radius: number;
  angle: number;
  spin: number;
  alpha: number;
}

export const SandstormCanvas: React.FC<Props> = ({
  active,
  rowsCovered,
  coverBottom,
  secondsLeft,
  badgeLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const W = 560;
    const H = Math.round((560 * rowsCovered) / 8);
    canvas.width = W;
    canvas.height = H;

    const palette = ['#ffebb5', '#f5d284', '#e3ae52', '#c88d36', '#a87025', '#fff4d4'];

    // 3 parallax layers of blowing sand particles & wind-streaks
    const grains: Grain[] = Array.from({ length: 240 }, (_, i) => {
      const layer = (i % 3) as 0 | 1 | 2;
      const baseSpeed = layer === 0 ? 4.2 : layer === 1 ? 8.2 : 13.2;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: baseSpeed + Math.random() * (layer === 2 ? 7 : 4.2),
        vy: (Math.random() - 0.42) * (1.2 + layer * 0.9),
        len: layer === 0 ? 3 + Math.random() * 5 : layer === 1 ? 7 + Math.random() * 11 : 12 + Math.random() * 18,
        thickness: layer === 0 ? 1.1 : layer === 1 ? 1.6 + Math.random() * 1.1 : 2 + Math.random() * 1.4,
        alpha: layer === 0 ? 0.28 + Math.random() * 0.25 : 0.42 + Math.random() * 0.48,
        hue: palette[Math.floor(Math.random() * palette.length)],
        layer,
      };
    });

    // Billowing golden sand cloud plumes sweeping across the board
    const plumes: DustPlume[] = Array.from({ length: 18 }, () => ({
      x: Math.random() * (W + 220) - 110,
      y: Math.random() * H,
      rx: 68 + Math.random() * 96,
      ry: 24 + Math.random() * 34,
      vx: 1.8 + Math.random() * 3.1,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.18,
      warm: Math.random() > 0.35,
    }));

    // Swirling mini dust-devil eddies
    const eddies: DustEddy[] = Array.from({ length: 14 }, () => ({
      cx: Math.random() * W,
      cy: Math.random() * H,
      vx: 2.2 + Math.random() * 3.4,
      radius: 8 + Math.random() * 14,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() > 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.14),
      alpha: 0.28 + Math.random() * 0.32,
    }));

    let t = 0;
    const render = () => {
      t += 0.042;
      // Organic surging wind gusts instead of constant flat drift
      const gust = 1 + 0.42 * Math.sin(t * 1.1) + 0.22 * Math.sin(t * 2.65 + 1.4);
      const shiftX = Math.sin(t * 0.7) * 42;

      // 1. Thick living sand-haze base (genuinely conceals pieces underneath)
      const grad = ctx.createLinearGradient(shiftX, 0, W + shiftX, H);
      grad.addColorStop(0, 'rgba(182, 128, 48, 0.94)');
      grad.addColorStop(0.35, 'rgba(218, 166, 82, 0.96)');
      grad.addColorStop(0.68, 'rgba(232, 186, 102, 0.95)');
      grad.addColorStop(1, 'rgba(156, 102, 34, 0.94)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. Rolling translucent dust plumes (volumetric sandstorm clouds)
      for (const p of plumes) {
        p.x += p.vx * gust;
        const bobY = p.y + Math.sin(t * 1.3 + p.phase) * 9;
        if (p.x - p.rx > W + 40) {
          p.x = -p.rx - 20;
          p.y = Math.random() * H;
        }
        const rg = ctx.createRadialGradient(p.x, bobY, 4, p.x, bobY, p.rx);
        if (p.warm) {
          rg.addColorStop(0, `rgba(255, 236, 184, ${p.alpha * (0.85 + 0.2 * gust)})`);
          rg.addColorStop(0.55, `rgba(222, 168, 78, ${p.alpha * 0.55})`);
          rg.addColorStop(1, 'rgba(196, 140, 52, 0)');
        } else {
          rg.addColorStop(0, `rgba(130, 78, 20, ${p.alpha * 0.95})`);
          rg.addColorStop(0.6, `rgba(164, 108, 36, ${p.alpha * 0.45})`);
          rg.addColorStop(1, 'rgba(164, 108, 36, 0)');
        }
        ctx.save();
        ctx.translate(p.x, bobY);
        ctx.scale(1, p.ry / p.rx);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Sweeping gust wind ribbons (curved dynamic dune streams)
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const baseY = ((i + 0.45) / 5) * H;
        const amp = (11 + i * 2.5) * (0.8 + 0.25 * gust);
        ctx.moveTo(-20, baseY);
        for (let x = -20; x <= W + 24; x += 22) {
          const wave =
            Math.sin(x * 0.017 - t * (2.6 + i * 0.45) + i * 1.4) * amp +
            Math.cos(x * 0.032 - t * 3.8 + i) * 4.5;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.strokeStyle =
          i % 2 === 0
            ? `rgba(255, 236, 184, ${0.22 + 0.1 * Math.sin(t + i)})`
            : `rgba(116, 70, 18, ${0.18 + 0.08 * Math.cos(t * 1.2 + i)})`;
        ctx.lineWidth = 10 + i * 3.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 4. Swirling mini dust-devil eddies
      for (const e of eddies) {
        e.cx += e.vx * gust;
        e.angle += e.spin * gust;
        const cy = e.cy + Math.sin(t * 2 + e.cx * 0.02) * 5;
        if (e.cx - e.radius > W + 20) {
          e.cx = -24;
          e.cy = Math.random() * H;
        }
        ctx.save();
        ctx.translate(e.cx, cy);
        ctx.rotate(e.angle);
        ctx.strokeStyle = `rgba(255, 240, 198, ${e.alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 1.35);
        ctx.stroke();
        ctx.strokeStyle = `rgba(148, 92, 26, ${e.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.58, Math.PI * 0.5, Math.PI * 1.85);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Fast parallax flying sand streaks & tumbling grains
      for (const g of grains) {
        g.x += g.vx * gust;
        g.y += g.vy + Math.sin(t * 1.8 + g.x * 0.022 + g.layer) * (0.75 + g.layer * 0.35);
        if (g.x > W + 24) {
          g.x = -24 - Math.random() * 18;
          g.y = Math.random() * H;
        }
        if (g.y < -8) g.y = H + 4;
        if (g.y > H + 8) g.y = -4;

        ctx.globalAlpha = g.alpha;
        ctx.strokeStyle = g.hue;
        ctx.lineWidth = g.thickness;
        ctx.lineCap = 'round';
        const streakLen = g.len * (0.75 + 0.35 * gust);
        const slope = g.vy * 1.1;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(g.x - streakLen, g.y - slope);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 6. Living windswept edge-ridge along the storm frontier
      const edgeY = coverBottom ? 3 : H - 3;
      const edgeDir = coverBottom ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(0, edgeY);
      for (let x = 0; x <= W; x += 14) {
        const crest =
          (Math.sin(x * 0.038 - t * 4.2) * 3.2 + Math.cos(x * 0.085 - t * 6.1) * 1.8) * edgeDir;
        ctx.lineTo(x, edgeY + crest);
      }
      ctx.strokeStyle = 'rgba(255, 232, 166, 0.82)';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active, rowsCovered, coverBottom]);

  if (!active) return null;

  const heightPct = `${(rowsCovered / 8) * 100}%`;

  return (
    <div
      className="sandstorm-overlay"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: coverBottom ? 'auto' : 0,
        bottom: coverBottom ? 0 : 'auto',
        height: heightPct,
        pointerEvents: 'none',
        zIndex: 18,
        overflow: 'hidden',
        boxShadow: coverBottom
          ? '0 -10px 28px rgba(180, 120, 32, 0.58)'
          : '0 10px 28px rgba(180, 120, 32, 0.58)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <div
        className="sandstorm-badge"
        dir={badgeLabel ? undefined : 'ltr'}
        style={{
          position: 'absolute',
          right: 10,
          bottom: coverBottom ? 'auto' : 9,
          top: coverBottom ? 9 : 'auto',
        }}
      >
        <span className="sandstorm-swirl-icon" aria-hidden="true">
          🌪️
        </span>
        {badgeLabel ? (
          <span>{badgeLabel}</span>
        ) : (
          <>
            <span>SANDSTORM</span>
            <span className="sandstorm-timer-num">{Math.max(1, Math.ceil(secondsLeft))}s</span>
          </>
        )}
      </div>
    </div>
  );
};

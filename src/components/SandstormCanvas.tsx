import React, { useEffect, useRef } from 'react';

interface Props {
  active: boolean;
  rowsCovered: number; // 4 or 5
  coverBottom: boolean; // false = covers top half of board, true = covers bottom half
  secondsLeft: number;
}

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: string;
}

export const SandstormCanvas: React.FC<Props> = ({ active, rowsCovered, coverBottom, secondsLeft }) => {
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

    const palette = ['#f5d284', '#e3ae52', '#c88d36', '#fbe5ab', '#a87025'];
    const grains: Grain[] = Array.from({ length: 190 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: 6 + Math.random() * 11,
      vy: (Math.random() - 0.45) * 2.2,
      size: 1.4 + Math.random() * 3.4,
      alpha: 0.35 + Math.random() * 0.6,
      hue: palette[Math.floor(Math.random() * palette.length)],
    }));

    let t = 0;
    const render = () => {
      t += 0.04;
      // Thick blowing sand haze so boss pieces underneath are genuinely unreadable
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(196, 142, 62, 0.94)');
      grad.addColorStop(0.5, 'rgba(218, 168, 86, 0.96)');
      grad.addColorStop(1, 'rgba(168, 114, 42, 0.94)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Sweeping dune wave ribbons
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const baseY = ((i + 0.5) / 4) * H;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= W; x += 28) {
          const y = baseY + Math.sin(x * 0.018 + t * (1.8 + i * 0.4) + i) * 14;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 232, 174, 0.34)' : 'rgba(128, 80, 22, 0.25)';
        ctx.lineWidth = 14 + i * 4;
        ctx.stroke();
      }

      // Fast flying sand grains + wind streaks
      for (const g of grains) {
        g.x += g.vx;
        g.y += g.vy + Math.sin(t + g.x * 0.02) * 0.8;
        if (g.x > W + 10) {
          g.x = -10;
          g.y = Math.random() * H;
        }
        if (g.y < 0) g.y = H;
        if (g.y > H) g.y = 0;

        ctx.globalAlpha = g.alpha;
        ctx.fillStyle = g.hue;
        ctx.fillRect(g.x, g.y, g.size * 2.6, g.size * 0.85);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active, rowsCovered]);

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
        borderBottom: coverBottom ? 'none' : '3px solid rgba(255, 224, 140, 0.85)',
        borderTop: coverBottom ? '3px solid rgba(255, 224, 140, 0.85)' : 'none',
        boxShadow: '0 8px 26px rgba(180, 120, 32, 0.55)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <div
        className="sandstorm-badge"
        dir="ltr"
        style={{
          position: 'absolute',
          right: 10,
          bottom: coverBottom ? 'auto' : 8,
          top: coverBottom ? 8 : 'auto',
          background: 'rgba(34, 24, 10, 0.85)',
          border: '1px solid rgba(255, 215, 120, 0.65)',
          color: '#ffe39c',
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 700,
          fontFamily: "'IBM Plex Mono', monospace",
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span>SANDSTORM</span>
        <span>{Math.max(1, Math.ceil(secondsLeft))}s</span>
      </div>
    </div>
  );
};

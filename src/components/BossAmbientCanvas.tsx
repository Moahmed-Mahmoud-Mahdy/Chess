import React, { useEffect, useRef } from 'react';
import type { BossId } from '../types/game';

interface Props {
  bossId: BossId;
  active: boolean;
  intensify: boolean; // true during telegraph or active cheat
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

/**
 * Full-screen 60fps elemental ambient particle canvas displayed in the dark flanking
 * margins around the chessboard during Full-Screen / Board-Only Focus Mode.
 */
export const BossAmbientCanvas: React.FC<Props> = ({ bossId, active, intensify }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensifyRef = useRef<boolean>(intensify);
  intensifyRef.current = intensify;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const palettes: Record<BossId, string[]> = {
      desert: ['#f7d47c', '#e2a84b', '#c98830', '#ffe9ad'],
      water: ['#7df2ff', '#2ea8c9', '#1e7898', '#c2fbff'],
      ice: ['#e8f8ff', '#8dd4ff', '#57adf0', '#ffffff'],
      time: ['#ffe699', '#d9a441', '#b57f24', '#fff2c4'],
      volcano: ['#ffd257', '#ff7b29', '#e8431e', '#ff9f43'],
      shadow: ['#dfb8ff', '#b57edc', '#7d44b5', '#f1dbff'],
    };

    const colors = palettes[bossId];
    const count = 88;
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx:
        bossId === 'desert'
          ? 1.1 + Math.random() * 2.4
          : bossId === 'ice'
          ? (Math.random() - 0.5) * 0.7
          : (Math.random() - 0.5) * 0.85,
      vy:
        bossId === 'volcano'
          ? -(0.7 + Math.random() * 1.9)
          : bossId === 'water'
          ? -(0.45 + Math.random() * 1.1)
          : bossId === 'ice'
          ? 0.55 + Math.random() * 1.15
          : bossId === 'desert'
          ? (Math.random() - 0.35) * 0.7
          : -(0.2 + Math.random() * 0.6),
      size:
        bossId === 'water'
          ? 2 + Math.random() * 4.5
          : bossId === 'ice'
          ? 1.8 + Math.random() * 3.8
          : 1.5 + Math.random() * 3.2,
      alpha: 0.18 + Math.random() * 0.52,
      phase: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let time = 0;

    const render = () => {
      const boost = intensifyRef.current ? 1.85 : 1;
      time += 0.016 * boost;
      ctx.clearRect(0, 0, w, h);

      // Soft elemental side glow orbs in the left and right margins
      const glowColorMap: Record<BossId, string> = {
        desert: 'rgba(226, 168, 75, 0.14)',
        water: 'rgba(46, 168, 201, 0.15)',
        ice: 'rgba(105, 184, 245, 0.15)',
        time: 'rgba(217, 164, 65, 0.14)',
        volcano: 'rgba(232, 93, 42, 0.17)',
        shadow: 'rgba(165, 102, 224, 0.16)',
      };

      const pulse = 0.88 + Math.sin(time * 1.4) * 0.12;
      const sideRadius = Math.min(w, h) * 0.42 * (intensifyRef.current ? 1.15 : 1);

      // Left margin elemental glow
      const gL = ctx.createRadialGradient(w * 0.1, h * 0.52, 10, w * 0.1, h * 0.52, sideRadius);
      gL.addColorStop(0, glowColorMap[bossId]);
      gL.addColorStop(1, 'transparent');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = gL;
      ctx.fillRect(0, 0, w * 0.5, h);

      // Right margin elemental glow
      const gR = ctx.createRadialGradient(w * 0.9, h * 0.48, 10, w * 0.9, h * 0.48, sideRadius);
      gR.addColorStop(0, glowColorMap[bossId]);
      gR.addColorStop(1, 'transparent');
      ctx.fillStyle = gR;
      ctx.fillRect(w * 0.5, 0, w * 0.5, h);
      ctx.globalAlpha = 1;

      // Bespoke slow geometric ambient motif for Time / Water / Shadow
      if (bossId === 'time') {
        ctx.save();
        ctx.strokeStyle = 'rgba(235, 188, 86, 0.14)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 12]);
        for (const cx of [w * 0.12, w * 0.88]) {
          ctx.save();
          ctx.translate(cx, h * 0.55);
          ctx.rotate(time * 0.18 * (cx < w / 2 ? 1 : -1));
          ctx.beginPath();
          ctx.arc(0, 0, 115, 0, Math.PI * 2);
          ctx.stroke();
          ctx.rotate(-time * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, 74, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (bossId === 'water') {
        ctx.save();
        ctx.strokeStyle = 'rgba(72, 212, 242, 0.12)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          const baseY = h * (0.68 + i * 0.1);
          ctx.moveTo(0, baseY);
          for (let x = 0; x <= w; x += 44) {
            ctx.lineTo(x, baseY + Math.sin(x * 0.008 + time * (1.2 + i * 0.3) + i) * 16);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (bossId === 'desert') {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 208, 122, 0.11)';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 4; i++) {
          const y = h * (0.2 + i * 0.2);
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x <= w; x += 60) {
            ctx.lineTo(x, y + Math.sin(x * 0.006 - time * 1.4 + i) * 14);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw drifting elemental particles
      for (const p of particles) {
        p.x += p.vx * boost + Math.sin(time + p.phase) * 0.35;
        p.y += p.vy * boost;

        if (p.x > w + 20) p.x = -20;
        if (p.x < -20) p.x = w + 20;
        if (p.y > h + 20) p.y = -20;
        if (p.y < -20) p.y = h + 20;

        const twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + p.phase);
        ctx.globalAlpha = p.alpha * twinkle * (intensifyRef.current ? 1.25 : 1);
        ctx.fillStyle = p.color;

        if (bossId === 'desert') {
          // Wind-blown sand streak
          ctx.fillRect(p.x, p.y, p.size * 3.2, p.size * 0.7);
        } else if (bossId === 'water') {
          // Glowing ocean bubble ring
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else if (bossId === 'ice' || bossId === 'shadow') {
          // Crystal diamond shard
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(time * 0.6 + p.phase);
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.4);
          ctx.lineTo(p.size * 0.85, 0);
          ctx.lineTo(0, p.size * 1.4);
          ctx.lineTo(-p.size * 0.85, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // Glowing ember / temporal spark
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [active, bossId]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="boss-ambient-canvas"
      aria-hidden="true"
    />
  );
};

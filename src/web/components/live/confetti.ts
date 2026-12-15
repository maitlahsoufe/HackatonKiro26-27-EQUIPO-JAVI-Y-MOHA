"use client";
/**
 * Small canvas confetti with yellow "sun sparkles" and the brand colours.
 * It never runs with prefers-reduced-motion or with the site's epilepsy mode, and it never flashes:
 * particles only fall and fade, with no brightness changes.
 */
const COLORS = ["#FBC02D", "#FFD54F", "#FFE082", "#6A1B9A", "#8E24AA", "#00897B", "#26A69A"];

export function motionAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return !document.documentElement.hasAttribute("data-epilepsy");
}

interface Particle {
  x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; color: string; star: boolean;
}

export function fireConfetti(origin?: { x: number; y: number }, amount = 90): void {
  if (!motionAllowed()) return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  ctx.scale(dpr, dpr);
  const ox = origin?.x ?? window.innerWidth / 2;
  const oy = origin?.y ?? window.innerHeight / 3;
  const parts: Particle[] = Array.from({ length: amount }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 6;
    return {
      x: ox, y: oy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 4,
      r: 3 + Math.random() * 5, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)], star: Math.random() < 0.35,
    };
  });
  const start = performance.now();
  const DURATION = 1800;
  const star = (x: number, y: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r * 1.6 : r * 0.5;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  };
  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const alpha = Math.max(0, 1 - t / DURATION);
    for (const p of parts) {
      p.vy += 0.18;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.star) star(p.x, p.y, p.r);
      else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        ctx.restore();
      }
    }
    if (t < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

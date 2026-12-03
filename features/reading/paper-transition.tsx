'use client';
import { useLayoutEffect, useRef } from 'react';
import { takeEntry } from './reading-navigation';

type Point = { x: number; y: number; z: number };
type Vertex = { start: Point; end: Point; delay: number; ridge: number };
const noise = (x: number, y: number) => {
  const n = Math.sin(x * 17.43 + y * 43.71 + 2) * 4571;
  return n - Math.floor(n);
};
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Folded and open poses share vertices. The moving surface normal supplies the crease shadows.
function unfold(canvas: HTMLCanvasElement, sheet: HTMLElement, startX: number, startY: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const width = innerWidth,
    height = innerHeight,
    dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const box = sheet.getBoundingClientRect(),
    h = Math.min(box.height, height * 1.1);
  const cols = 17,
    rows = 14,
    vertices: Vertex[] = [],
    faces: number[][] = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = noise(i, j),
        b = noise(j, i + 3);
      const u = (i + (i > 0 && i < cols ? (a - 0.5) * 0.65 : 0)) / cols,
        v = (j + (j > 0 && j < rows ? (b - 0.5) * 0.6 : 0)) / rows;
      const lon = u * 6.08 + 0.5 * v + 0.35 * a,
        lat = (v - 0.5) * 2.96,
        r = 18 + 13 * a;
      vertices.push({
        start: {
          x: startX + r * Math.cos(lat) * Math.sin(lon),
          y: startY + r * Math.sin(lat),
          z: r * Math.cos(lat) * Math.cos(lon),
        },
        end: {
          x: box.left + u * box.width + (a - 0.5) * 2.5,
          y: box.top + v * h + (b - 0.5) * 3,
          z: (a - 0.5) * 1.7,
        },
        delay: 0.035 + 0.16 * Math.abs(u - 0.45) + 0.045 * (1 + Math.cos(v * Math.PI * 3 + u)),
        ridge: (Math.sin(u * 16 + v * 6) * 0.48 + (a - 0.5) * 0.3) * Math.min(75, width * 0.085),
      });
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i,
        n = k + cols + 1;
      if ((i + j) % 2) faces.push([k, k + 1, n], [k + 1, n + 1, n]);
      else faces.push([k, k + 1, n + 1], [k, n + 1, n]);
    }
  const shade = (a: Point, b: Point, c: Point) => {
    const ux = b.x - a.x,
      uy = b.y - a.y,
      uz = b.z - a.z,
      vx = c.x - a.x,
      vy = c.y - a.y,
      vz = c.z - a.z;
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    return (0.24 * nx + 0.28 * ny + 0.17 * Math.abs(nz)) / len - 0.17;
  };
  let frame = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function finish() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    sheet.style.removeProperty('opacity');
    reduced.removeEventListener('change', finish);
    window.removeEventListener('resize', finish);
    window.removeEventListener('pagehide', finish);
  }
  canvas.hidden = false;
  sheet.style.opacity = '0';
  ctx.scale(dpr, dpr);
  const start = performance.now();
  function draw(now: number) {
    const p = clamp((now - start) / 870);
    ctx!.clearRect(0, 0, width, height);
    const points = vertices.map(({ start: a, end: b, delay, ridge }) => {
      const k = clamp((p - delay) / (1 - delay)),
        s = k * k * (3 - 2 * k),
        lift = Math.sin(Math.PI * s) * ridge;
      return {
        x: a.x + (b.x - a.x) * s,
        y: a.y + (b.y - a.y) * s + 0.28 * lift,
        z: a.z + (b.z - a.z) * s + lift,
      };
    });
    faces.sort(
      (a, b) =>
        points[a[0]].z +
        points[a[1]].z +
        points[a[2]].z -
        points[b[0]].z -
        points[b[1]].z -
        points[b[2]].z,
    );
    ctx!.globalAlpha = clamp((1 - p) / 0.18);
    for (const face of faces) {
      const [a, b, c] = face.map((i) => points[i]);
      const light = 1 + shade(a, b, c) * (1 - p * 0.8);
      ctx!.fillStyle = 'rgb(' + [250, 247, 238].map((n) => Math.round(n * light)).join(',') + ')';
      ctx!.beginPath();
      ctx!.moveTo(a.x, a.y);
      ctx!.lineTo(b.x, b.y);
      ctx!.lineTo(c.x, c.y);
      ctx!.closePath();
      ctx!.fill();
      ctx!.strokeStyle = ctx!.fillStyle;
      ctx!.lineWidth = 0.6;
      ctx!.stroke();
    }
    sheet.style.opacity = String(clamp((p - 0.66) / 0.25));
    if (p < 1) frame = requestAnimationFrame(draw);
    else finish();
  }
  reduced.addEventListener('change', finish);
  window.addEventListener('resize', finish);
  window.addEventListener('pagehide', finish);
  draw(start);
  return finish;
}
export default function PaperTransition() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const entry = takeEntry(),
      canvas = ref.current,
      sheet = canvas?.previousElementSibling;
    if (
      !entry ||
      !canvas ||
      !(sheet instanceof HTMLElement) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    return unfold(canvas, sheet, entry.x, entry.y);
  }, []);
  return <canvas ref={ref} className="paper-motion" aria-hidden="true" hidden />;
}

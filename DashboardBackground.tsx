import { useRef, useEffect } from 'react';

type Atom = { dx: number; dy: number; r: number; color: string; glow: string };
type Bond = { a: number; b: number };
type Molecule = {
  x: number; y: number; vx: number; vy: number;
  rotation: number; rotSpeed: number; scale: number;
  type: 'H2O' | 'CO2';
  atoms: Atom[]; bonds: Bond[];
};

const MOLECULE_COUNT = 5;
const FRAME_INTERVAL = 1000 / 24;

function rand(min: number, max: number) { return Math.random() * (max - min) + min; }

function buildMolecule(type: Molecule['type']): { atoms: Atom[]; bonds: Bond[] } {
  if (type === 'H2O') {
    const O: Atom = { dx: 0, dy: 0, r: 9, color: '#0798dc', glow: 'rgba(7,152,220,0.5)' };
    const H1: Atom = { dx: -14, dy: 10, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.4)' };
    const H2: Atom = { dx: 14, dy: 10, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.4)' };
    return { atoms: [O, H1, H2], bonds: [{ a: 0, b: 1 }, { a: 0, b: 2 }] };
  }
  const C: Atom = { dx: 0, dy: 0, r: 8, color: '#078bd1', glow: 'rgba(7,139,209,0.5)' };
  const O1: Atom = { dx: -18, dy: 0, r: 9, color: '#0798dc', glow: 'rgba(7,152,220,0.5)' };
  const O2: Atom = { dx: 18, dy: 0, r: 9, color: '#0798dc', glow: 'rgba(7,152,220,0.5)' };
  return { atoms: [C, O1, O2], bonds: [{ a: 0, b: 1 }, { a: 0, b: 2 }] };
}

export default function DashboardBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastFrame = 0;
    let visible = true;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const types: Molecule['type'][] = ['H2O', 'CO2'];
    const molecules: Molecule[] = [];
    for (let i = 0; i < MOLECULE_COUNT; i++) {
      const type = types[i % types.length];
      const { atoms, bonds } = buildMolecule(type);
      molecules.push({
        x: rand(0, width), y: rand(0, height),
        vx: rand(-0.12, 0.12), vy: rand(-0.1, 0.1),
        rotation: rand(0, Math.PI * 2), rotSpeed: rand(-0.003, 0.003),
        scale: rand(0.6, 1.1), type, atoms, bonds,
      });
    }

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (!visible || now - lastFrame < FRAME_INTERVAL) return;
      lastFrame = now;

      ctx.clearRect(0, 0, width, height);
      for (const m of molecules) {
        m.rotation += m.rotSpeed;
        m.x += m.vx; m.y += m.vy;
        if (m.x < -70) m.x = width + 70;
        if (m.x > width + 70) m.x = -70;
        if (m.y < -70) m.y = height + 70;
        if (m.y > height + 70) m.y = -70;

        const cos = Math.cos(m.rotation);
        const sin = Math.sin(m.rotation);

        for (const bond of m.bonds) {
          const a = m.atoms[bond.a]; const b = m.atoms[bond.b];
          const ax = m.x + (a.dx * cos - a.dy * sin) * m.scale;
          const ay = m.y + (a.dx * sin + a.dy * cos) * m.scale;
          const bx = m.x + (b.dx * cos - b.dy * sin) * m.scale;
          const by = m.y + (b.dx * sin + b.dy * cos) * m.scale;
          ctx.strokeStyle = 'rgba(67,217,255,0.2)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }

        for (const a of m.atoms) {
          const ax = m.x + (a.dx * cos - a.dy * sin) * m.scale;
          const ay = m.y + (a.dx * sin + a.dy * cos) * m.scale;
          const r = a.r * m.scale;
          const grad = ctx.createRadialGradient(ax, ay, 0, ax, ay, r * 3);
          grad.addColorStop(0, a.glow);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(ax, ay, r * 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = a.color;
          ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(ax - r * 0.3, ay - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
        }
      }
    };
    rafId = requestAnimationFrame(draw);

    const onResize = () => resize();
    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) lastFrame = 0;
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 tech-grid-indigo opacity-25" />
      <div
        className="orb orb-anim-1"
        style={{ width: 500, height: 500, top: '-10%', left: '-5%', background: 'radial-gradient(circle, rgba(7,152,220,0.28), transparent 70%)' }}
      />
      <div
        className="orb orb-anim-2"
        style={{ width: 400, height: 400, bottom: '-10%', right: '-5%', background: 'radial-gradient(circle, rgba(67,217,255,0.22), transparent 70%)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0" style={{ width: '100%', height: '100%' }} />
    </div>
  );
}

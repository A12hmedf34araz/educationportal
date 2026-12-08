import { useRef, useEffect } from 'react';

type Atom = { dx: number; dy: number; r: number; color: string; glow: string };
type Bond = { a: number; b: number };
type Molecule = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotSpeed: number;
  scale: number;
  type: 'H2O' | 'CH4' | 'CO2';
  atoms: Atom[];
  bonds: Bond[];
};

const MOLECULE_COUNT = 9;

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function buildMolecule(type: Molecule['type']): { atoms: Atom[]; bonds: Bond[] } {
  if (type === 'H2O') {
    const O: Atom = { dx: 0, dy: 0, r: 10, color: '#0798dc', glow: 'rgba(7,152,220,0.6)' };
    const H1: Atom = { dx: -16, dy: 12, r: 5.5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' };
    const H2: Atom = { dx: 16, dy: 12, r: 5.5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' };
    return { atoms: [O, H1, H2], bonds: [{ a: 0, b: 1 }, { a: 0, b: 2 }] };
  }
  if (type === 'CO2') {
    const C: Atom = { dx: 0, dy: 0, r: 9, color: '#078bd1', glow: 'rgba(7,139,209,0.6)' };
    const O1: Atom = { dx: -20, dy: 0, r: 10, color: '#0798dc', glow: 'rgba(7,152,220,0.6)' };
    const O2: Atom = { dx: 20, dy: 0, r: 10, color: '#0798dc', glow: 'rgba(7,152,220,0.6)' };
    return { atoms: [C, O1, O2], bonds: [{ a: 0, b: 1 }, { a: 0, b: 2 }] };
  }
  // CH4 — tetrahedral projected to 2D
  const C: Atom = { dx: 0, dy: 0, r: 10, color: '#078bd1', glow: 'rgba(7,139,209,0.6)' };
  const Hs: Atom[] = [
    { dx: -16, dy: -12, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' },
    { dx: 16, dy: -12, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' },
    { dx: -16, dy: 14, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' },
    { dx: 16, dy: 14, r: 5, color: '#a78bfa', glow: 'rgba(167,139,250,0.5)' },
  ];
  return {
    atoms: [C, ...Hs],
    bonds: [{ a: 0, b: 1 }, { a: 0, b: 2 }, { a: 0, b: 3 }, { a: 0, b: 4 }],
  };
}

export default function LabBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let rafId = 0;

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

    const types: Molecule['type'][] = ['H2O', 'CH4', 'CO2'];
    const molecules: Molecule[] = [];

    for (let i = 0; i < MOLECULE_COUNT; i++) {
      const type = types[i % types.length];
      const { atoms, bonds } = buildMolecule(type);
      molecules.push({
        x: rand(0, width),
        y: rand(0, height),
        vx: rand(-0.15, 0.15),
        vy: rand(-0.12, 0.12),
        rotation: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.004, 0.004),
        scale: rand(0.7, 1.3),
        type,
        atoms,
        bonds,
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const m of molecules) {
        m.rotation += m.rotSpeed;
        m.x += m.vx;
        m.y += m.vy;

        // Wrap around edges
        if (m.x < -80) m.x = width + 80;
        if (m.x > width + 80) m.x = -80;
        if (m.y < -80) m.y = height + 80;
        if (m.y > height + 80) m.y = -80;

        const cos = Math.cos(m.rotation);
        const sin = Math.sin(m.rotation);

        // Draw bonds
        for (const bond of m.bonds) {
          const a = m.atoms[bond.a];
          const b = m.atoms[bond.b];
          const ax = m.x + (a.dx * cos - a.dy * sin) * m.scale;
          const ay = m.y + (a.dx * sin + a.dy * cos) * m.scale;
          const bx = m.x + (b.dx * cos - b.dy * sin) * m.scale;
          const by = m.y + (b.dx * sin + b.dy * cos) * m.scale;

          ctx.strokeStyle = 'rgba(67,217,255,0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }

        // Draw atoms
        for (const a of m.atoms) {
          const ax = m.x + (a.dx * cos - a.dy * sin) * m.scale;
          const ay = m.y + (a.dx * sin + a.dy * cos) * m.scale;
          const r = a.r * m.scale;

          // Glow
          const grad = ctx.createRadialGradient(ax, ay, 0, ax, ay, r * 3);
          grad.addColorStop(0, a.glow);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ax, ay, r * 3, 0, Math.PI * 2);
          ctx.fill();

          // Core
          ctx.fillStyle = a.color;
          ctx.beginPath();
          ctx.arc(ax, ay, r, 0, Math.PI * 2);
          ctx.fill();

          // Highlight
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath();
          ctx.arc(ax - r * 0.3, ay - r * 0.3, r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };
    draw();

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {/* Deep blue/indigo base wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 15% 0%, rgba(7,152,220,0.15), transparent 60%), radial-gradient(ellipse 50% 40% at 85% 100%, rgba(67,217,255,0.12), transparent 60%), radial-gradient(ellipse 40% 30% at 50% 50%, rgba(7,139,209,0.08), transparent 60%)',
        }}
      />

      {/* Pulsing cyber grid — indigo tones */}
      <div className="absolute inset-0 tech-grid-indigo opacity-40 animate-grid-pulse" />

      {/* Animated laser lines */}
      <div className="absolute top-0 left-0 right-0 h-px laser-line-indigo" />
      <div className="absolute bottom-0 left-0 right-0 h-px laser-line-indigo laser-line-delay" />
      <div className="absolute top-0 bottom-0 left-0 w-px laser-line-v-indigo" />
      <div className="absolute top-0 bottom-0 right-0 w-px laser-line-v-indigo laser-line-delay" />

      {/* Floating gradient orbs — blue, indigo, purple */}
      <div
        className="orb orb-anim-1"
        style={{ width: 520, height: 520, top: '-14%', left: '-10%', background: 'radial-gradient(circle, rgba(7,152,220,0.35), transparent 70%)' }}
      />
      <div
        className="orb orb-anim-2"
        style={{ width: 440, height: 440, bottom: '-18%', right: '-10%', background: 'radial-gradient(circle, rgba(67,217,255,0.3), transparent 70%)' }}
      />
      <div
        className="orb orb-anim-3"
        style={{ width: 300, height: 300, top: '40%', left: '55%', background: 'radial-gradient(circle, rgba(7,139,209,0.25), transparent 70%)' }}
      />

      {/* Canvas molecule layer */}
      <canvas ref={canvasRef} className="absolute inset-0" style={{ width: '100%', height: '100%' }} />

      {/* Top laser sweep line */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(7,152,220,0.4), rgba(67,217,255,0.3), transparent)' }} />
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  GraduationCap, Users, Shield, ArrowRight, Sparkles,
  BookOpen, ClipboardCheck, MessageSquare, Bell, BarChart3,
  CheckCircle2, Menu, X, Zap, Award, Clock,
  Monitor, Mail, Globe, User, Send, CheckCircle, Loader2, ArrowUpRight,
} from 'lucide-react';
import { submitTeacherPortalRequest } from '../lib/db';
import StudentBooksIcon from './StudentBooksIcon';

interface LandingPageProps {
  onLogin: () => void;
}

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

function Reveal({ children, className = '', delay = 0, variant = 'reveal' }: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: 'reveal' | 'reveal-left' | 'reveal-right' | 'reveal-scale';
}) {
  const { ref, visible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`${variant} ${visible ? 'reveal-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function LandingPage({ onLogin }: LandingPageProps) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showTPR, setShowTPR] = useState(false);
  const [tprName, setTprName] = useState('');
  const [tprEmail, setTprEmail] = useState('');
  const [tprCountry, setTprCountry] = useState('');
  const [tprMessage, setTprMessage] = useState('');
  const [tprSubmitting, setTprSubmitting] = useState(false);
  const [tprSuccess, setTprSuccess] = useState(false);
  const [activeSection, setActiveSection] = useState('top');
  const [tprError, setTprError] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    const onSectionScroll = () => {
      const markers = ['workflow', 'roles', 'features', 'top'];
      const current = markers.find(id => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top <= 120;
      });
      setActiveSection(current || 'top');
    };
    window.addEventListener('scroll', onSectionScroll, { passive: true });
    onSectionScroll();
    return () => window.removeEventListener('scroll', onSectionScroll);
  }, []);

  const scrollTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenu(false);
  }, []);

  const openTPR = () => {
    setShowTPR(true);
    setTprSuccess(false);
    setTprError('');
    setMobileMenu(false);
  };

  const closeTPR = () => {
    setShowTPR(false);
    if (tprSuccess) {
      setTprName(''); setTprEmail(''); setTprCountry(''); setTprMessage('');
      setTprSuccess(false);
    }
    setTprError('');
  };

  const submitTPR = async () => {
    if (!tprName.trim()) { setTprError('Please enter your name.'); return; }
    if (!tprEmail.trim()) { setTprError('Please enter your email.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tprEmail.trim())) { setTprError('Please enter a valid email address.'); return; }
    if (!tprCountry.trim()) { setTprError('Please enter your country.'); return; }
    setTprSubmitting(true);
    setTprError('');
    const ok = await submitTeacherPortalRequest(tprName, tprEmail, tprCountry, tprMessage);
    setTprSubmitting(false);
    if (ok) {
      setTprSuccess(true);
    } else {
      setTprError('Failed to submit. Please try again.');
    }
  };

  const navItems = [
    { label: 'Home', id: 'top' },
    { label: 'Features', id: 'features' },
    { label: 'How It Works', id: 'workflow' },
    { label: 'Roles', id: 'roles' },
  ];

  const quickFeatures = [
    { icon: BookOpen, title: 'Everything in one place', desc: 'Keep notes, tests, attendance and messages together instead of scattered across different tools.' },
    { icon: ClipboardCheck, title: 'Quizzes that mark themselves', desc: 'Create a quiz once, share it with students and get results without manual checking.' },
    { icon: MessageSquare, title: 'Clear classroom communication', desc: 'Send focused notes, announcements and messages that reach the right people.' },
    { icon: BarChart3, title: 'Progress you can see', desc: 'Follow marks, attendance and submissions with simple views built for daily decisions.' },
  ];

  const workflow = [
    { number: '01', icon: Users, title: 'Set up your class', desc: 'Add students and keep your roster ready.' },
    { number: '02', icon: ClipboardCheck, title: 'Teach and assess', desc: 'Share notes, tests and smart quizzes.' },
    { number: '03', icon: BarChart3, title: 'See the progress', desc: 'Review results and respond quickly.' },
  ];

  const roleCards = [
    { icon: GraduationCap, title: 'For students', desc: 'Learn, practise and stay up to date from one calm dashboard.' },
    { icon: Users, title: 'For teachers', desc: 'Spend less time on admin and more time helping your class.' },
    { icon: Shield, title: 'For admins', desc: 'Keep the whole education system organised and visible.' },
  ];

  const campusImages = [
    { url: 'https://images.pexels.com/photos/35551010/pexels-photo-35551010.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Students learning geography with a globe in a contemporary library' },
    { url: 'https://images.pexels.com/photos/35550999/pexels-photo-35550999.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Students engaged in study in a bright school library' },
    { url: 'https://images.pexels.com/photos/35551100/pexels-photo-35551100.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Students studying together in a modern library' },
    { url: 'https://images.pexels.com/photos/35699768/pexels-photo-35699768.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Student reading a book in a contemporary library' },
    { url: 'https://images.pexels.com/photos/32213307/pexels-photo-32213307.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Nursing students learning in a professional laboratory' },
    { url: 'https://images.pexels.com/photos/5940832/pexels-photo-5940832.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', alt: 'Classmates learning together with a teacher in a library' },
  ];

  return (
    <div id="top" className="min-h-screen bg-white text-main overflow-x-hidden">
      {/* ─── Subtle background orbs (static, no animation for performance) ─── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
        <div className="orb" style={{ width: 500, height: 500, top: '-10%', left: '-5%', background: 'rgba(7,152,220,0.06)' }} />
        <div className="orb" style={{ width: 400, height: 400, bottom: '10%', right: '-5%', background: 'rgba(7,152,220,0.05)' }} />
        <div className="orb" style={{ width: 300, height: 300, top: '40%', left: '50%', background: 'rgba(7,152,220,0.04)' }} />
      </div>

      {/* ─── Navbar ─── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: scrolled ? 'rgba(255,255,255,0.88)' : 'transparent',
          backdropFilter: scrolled ? 'blur(16px) saturate(1.4)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(16px) saturate(1.4)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(148,163,184,0.25)' : '1px solid transparent',
          boxShadow: scrolled ? '0 4px 24px rgba(15,23,42,0.06)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button onClick={() => scrollTo('top')} className="flex items-center gap-2.5 group">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3"
              style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)', boxShadow: '0 4px 14px rgba(7,139,209,0.35)' }}
            >
              <StudentBooksIcon size={20} className="text-white" />
            </div>
            <span className="font-display font-bold text-lg text-main">Education Portal</span>
          </button>

          <div className="hidden lg:flex items-center gap-1 rounded-full p-1" style={{ background: scrolled ? 'rgba(241,245,249,0.9)' : 'rgba(241,245,249,0.6)', border: '1px solid rgba(226,232,240,0.8)' }}>
            {navItems.map((item) => (
              <button
                key={item.label}
                onClick={() => scrollTo(item.id)}
                className="relative px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300"
                style={{
                  color: activeSection === item.id ? '#0369a1' : '#475569',
                  background: activeSection === item.id ? '#ffffff' : 'transparent',
                  boxShadow: activeSection === item.id ? '0 2px 10px rgba(15,23,42,0.08)' : 'none',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={openTPR} className="hidden md:inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-sky-700 transition-colors px-4 py-2 rounded-xl" style={{ border: '1px solid #e2e8f0', background: '#ffffff' }}>
              <GraduationCap size={15} /> TPR
            </button>
            <button
              onClick={onLogin}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(135deg,#43d9ff,#078bd1)',
                boxShadow: '0 4px 14px rgba(7,139,209,0.3)',
              }}
            >
              Login <ArrowRight size={15} />
            </button>

            <button onClick={() => setMobileMenu(m => !m)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">
              {mobileMenu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="lg:hidden px-4 pb-4 animate-slide-up" style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(203,213,225,0.5)', boxShadow: '0 12px 24px rgba(15,23,42,0.06)' }}>
            <div className="flex flex-col gap-1.5 pt-2">
              {navItems.map((item) => (
                <button key={item.label} onClick={() => scrollTo(item.id)} className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors">
                  {item.label}
                </button>
              ))}
              <button onClick={openTPR} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors">
                <GraduationCap size={16} /> Teacher Portal Request
              </button>
              <button onClick={onLogin} className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white mt-1" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                Login <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ─── Campus Image Marquee ─── */}
      <section className="relative w-full overflow-hidden bg-white" style={{ marginTop: '4rem', zIndex: 1 }}>
        <div className="campus-marquee-window" aria-label="Education Portal in the classroom">
          <div className="campus-marquee">
            {[...campusImages, ...campusImages].map((image, index) => (
              <div key={image.url + index} className="campus-marquee-card">
                <img
                  src={image.url}
                  alt={image.alt}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(15,23,42,0.02), rgba(15,23,42,0.18))' }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Focused Hero ─── */}
      <section className="relative px-4 sm:px-6 lg:px-8 pt-8 pb-10" style={{ zIndex: 1 }}>
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
          <Reveal variant="reveal-left">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5" style={{ background: 'rgba(7,152,220,0.08)', border: '1px solid rgba(7,152,220,0.18)' }}>
                <Sparkles size={14} className="text-sky-600" />
                <span className="text-xs font-semibold text-sky-700 tracking-wide">A calmer way to run your classroom</span>
              </div>
              <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.08] text-slate-900 mb-5">
                Teach clearly.
                <br />
                <span className="text-shimmer">Grow together.</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed mb-7">
                Education Portal brings teachers, students and admins into one focused workspace for learning, assessment and everyday progress.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button onClick={onLogin} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all duration-300" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                  Enter the portal <ArrowRight size={16} />
                </button>
                <button onClick={() => scrollTo('features')} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-sky-700 transition-all duration-300" style={{ background: 'rgba(7,152,220,0.08)', border: '1px solid rgba(7,152,220,0.18)' }}>
                  See what is inside <ArrowRight size={16} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-6 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Built for daily use</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Simple on every screen</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Ready when your class is</span>
              </div>
            </div>
          </Reveal>

          <Reveal variant="reveal-right" delay={120}>
            <div className="relative">
              <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full" style={{ background: 'rgba(67,217,255,0.18)', filter: 'blur(6px)' }} />
              <div className="relative rounded-3xl overflow-hidden" style={{ boxShadow: '0 20px 50px rgba(7,95,135,0.18)' }}>
                <img
                  src="https://images.pexels.com/photos/8617941/pexels-photo-8617941.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
                  alt="Teacher guiding students during classroom activities"
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover"
                  style={{ aspectRatio: '4/3' }}
                />
                <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(15,23,42,0) 55%, rgba(15,23,42,0.35))' }} />
              </div>
              <div className="hero-float absolute -bottom-4 left-4 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: 'rgba(255,255,255,0.97)', boxShadow: '0 10px 30px rgba(15,23,42,0.14)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#effcf8' }}><Users size={16} className="text-emerald-600" /></div>
                <div><p className="text-sm font-bold text-slate-900 leading-none">5000+</p><p className="text-[10px] text-slate-500 mt-1">Students today</p></div>
              </div>
              <div className="hero-float-delayed absolute -top-3 right-5 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: 'rgba(255,255,255,0.97)', boxShadow: '0 10px 30px rgba(15,23,42,0.14)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#eff8ff' }}><ClipboardCheck size={16} className="text-sky-600" /></div>
                <div><p className="text-sm font-bold text-slate-900 leading-none">92%</p><p className="text-[10px] text-slate-500 mt-1">Quiz results in</p></div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─── Essentials ─── */}
      <section id="features" className="relative px-4 sm:px-6 lg:px-8 py-10" style={{ zIndex: 1 }}>
        <div className="max-w-6xl mx-auto">
          <Reveal variant="reveal">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">The essentials</p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">Less juggling. More teaching.</h2>
              </div>
              <p className="text-sm text-slate-500 max-w-sm leading-relaxed">The important parts of your classroom, connected without adding noise.</p>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {quickFeatures.map((item, index) => (
              <Reveal key={item.title} delay={index * 70} variant="reveal-scale">
                <div className="group h-full rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-sky-200 cursor-default" style={{ background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 5px 18px rgba(15,23,42,0.04)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}><item.icon size={19} className="text-white" /></div>
                  <h3 className="font-display font-bold text-base text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Workflow ─── */}
      <section id="workflow" className="relative px-4 sm:px-6 lg:px-8 py-10" style={{ zIndex: 1, background: '#f8fafc' }}>
        <div className="max-w-6xl mx-auto">
          <Reveal variant="reveal">
            <div className="text-center mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">One simple flow</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">From setup to progress</h2>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-4">
            {workflow.map((item, index) => (
              <Reveal key={item.number} delay={index * 100} variant={index === 0 ? 'reveal-left' : index === 2 ? 'reveal-right' : 'reveal'}>
                <div className="relative h-full rounded-2xl p-5 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-sky-200 cursor-default" style={{ border: '1px solid #e2e8f0' }}>
                  <div className="flex items-center justify-between mb-6"><div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(7,152,220,0.1)' }}><item.icon size={19} className="text-sky-600" /></div><span className="font-display font-bold text-3xl text-slate-200">{item.number}</span></div>
                  <h3 className="font-display font-bold text-base text-slate-900 mb-1.5">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Roles and CTA ─── */}
      <section id="roles" className="relative px-4 sm:px-6 lg:px-8 py-10" style={{ zIndex: 1 }}>
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-[1fr_1.45fr] gap-7 items-center">
            <Reveal variant="reveal-left">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">Made for your whole campus</p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mb-3">One shared view, three useful perspectives.</h2>
                <p className="text-sm text-slate-500 leading-relaxed mb-5">Everyone gets the tools they need while the classroom stays connected.</p>
                <button onClick={onLogin} className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 transition-colors">Start with your portal <ArrowUpRight size={16} /></button>
              </div>
            </Reveal>
            <div className="grid sm:grid-cols-3 gap-3">
              {roleCards.map((item, index) => (
                <Reveal key={item.title} delay={index * 90} variant="reveal-scale">
                  <div className="rounded-2xl p-4 h-full transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-default" style={{ background: index === 1 ? '#eff8ff' : '#f8fafc', border: '1px solid #e2e8f0' }}><item.icon size={19} className="text-sky-600 mb-4" /><h3 className="font-display font-bold text-sm text-slate-900 mb-1.5">{item.title}</h3><p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p></div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="px-4 sm:px-6 lg:px-8 py-7" style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}><StudentBooksIcon size={16} className="text-white" /></div><span className="font-display font-bold text-sm text-slate-900">Education Portal</span></div>
          <p className="text-xs text-slate-500">A focused space for better classroom days.</p>
        </div>
      </footer>

      {/* ─── Teacher Portal Request Modal ─── */}
      {showTPR && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeTPR} />
          <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl animate-scale-in" style={{ background: '#ffffff', border: '1px solid rgba(203,213,225,0.6)', boxShadow: '0 12px 40px rgba(15,23,42,0.12)' }}>
            {tprSuccess ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: 'rgba(34,197,94,0.15)', border: '2px solid rgba(34,197,94,0.4)' }}>
                  <CheckCircle size={32} className="text-emerald-600" />
                </div>
                <h3 className="font-display font-bold text-xl text-main mb-3">Request Submitted!</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Your details have been sent to the admin. You will receive your teacher portal login credentials on your Gmail within a few days. Once you have your credentials, you can log in and add or register students at your own convenience.
                </p>
                <button onClick={closeTPR} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                  Close
                </button>
              </div>
            ) : (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                      <GraduationCap size={18} className="text-white" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-main">Teacher Portal Request</h3>
                  </div>
                  <button onClick={closeTPR} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-main transition-colors"><X size={18} /></button>
                </div>
                <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                  Fill out the form below to request access to the Teacher Portal. The admin will review your request and send your login credentials to your email.
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5"><User size={12} /> Full Name *</label>
                    <input
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-main placeholder-slate-400 transition-all focus:outline-none"
                      style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(203,213,225,0.4)' }}
                      value={tprName}
                      onChange={e => setTprName(e.target.value)}
                      placeholder="Enter your full name"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5"><Mail size={12} /> Email *</label>
                    <input
                      type="email"
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-main placeholder-slate-400 transition-all focus:outline-none"
                      style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(203,213,225,0.4)' }}
                      value={tprEmail}
                      onChange={e => setTprEmail(e.target.value)}
                      placeholder="your.email@gmail.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5"><Globe size={12} /> Country *</label>
                    <input
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-main placeholder-slate-400 transition-all focus:outline-none"
                      style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(203,213,225,0.4)' }}
                      value={tprCountry}
                      onChange={e => setTprCountry(e.target.value)}
                      placeholder="e.g. Pakistan"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1.5">Message (optional)</label>
                    <textarea
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-main placeholder-slate-400 transition-all focus:outline-none resize-none"
                      style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(203,213,225,0.4)' }}
                      value={tprMessage}
                      onChange={e => setTprMessage(e.target.value)}
                      placeholder="Anything else you'd like the admin to know?"
                      rows={3}
                      maxLength={500}
                    />
                  </div>
                  {tprError && (
                    <p className="text-xs text-rose-600 font-medium">{tprError}</p>
                  )}
                  <button
                    onClick={submitTPR}
                    disabled={tprSubmitting}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white transition-all duration-300 disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}
                  >
                    {tprSubmitting ? <><Loader2 size={16} className="animate-spin" /> Submitting…</> : <><Send size={15} /> Submit Request</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

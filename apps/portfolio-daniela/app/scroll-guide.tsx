'use client';

import { useEffect, useRef, useState } from 'react';
import './scroll-guide.css';

type PoseKey = 'camera' | 'beauty' | 'lifestyle';

interface ChapterKeyframe {
  id: string;
  label: string;
  note: string;
  pose: PoseKey;
  /** Horizontal offset from viewport center in vw */
  xVw: number;
  /** Vertical offset from viewport bottom in vh */
  yVh: number;
  scale: number;
  rotate: number;
  opacity: number;
  showBubble: boolean;
  bubbleSide: 'left' | 'right';
}

const POSES: Record<PoseKey, { src: string; alt: string }> = {
  camera: {
    src: '/images/daniela-camera.webp',
    alt: 'Daniela con su cámara presentando el portafolio',
  },
  beauty: {
    src: '/images/daniela-beauty.webp',
    alt: 'Daniela en pose editorial de belleza',
  },
  lifestyle: {
    src: '/images/daniela-lifestyle.webp',
    alt: 'Daniela en pose editorial lifestyle',
  },
};

const FIRST_CHAPTER: ChapterKeyframe = {
  id: 'inicio',
  label: 'Inicio',
  note: '',
  pose: 'camera',
  xVw: 21,
  yVh: -12,
  scale: 1.08,
  rotate: 0,
  opacity: 1,
  showBubble: false,
  bubbleSide: 'left',
};

const CHAPTERS: ChapterKeyframe[] = [
  FIRST_CHAPTER,
  {
    id: 'destacados',
    label: 'Destacados',
    note: '01 · Mis colaboraciones favoritas',
    pose: 'beauty',
    xVw: 38,
    yVh: -4,
    scale: 0.62,
    rotate: -2,
    opacity: 0.96,
    showBubble: true,
    bubbleSide: 'left',
  },
  {
    id: 'portafolio',
    label: 'Videos UGC',
    note: '02 · Reels y videos UGC',
    pose: 'camera',
    xVw: -39,
    yVh: -3,
    scale: 0.58,
    rotate: 2.5,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  {
    id: 'fotografia',
    label: 'Fotografía',
    note: '03 · Fotografía con luz natural',
    pose: 'lifestyle',
    xVw: 39,
    yVh: -4,
    scale: 0.6,
    rotate: -2,
    opacity: 0.95,
    showBubble: true,
    bubbleSide: 'left',
  },
  {
    id: 'servicios',
    label: 'Servicios',
    note: '04 · Paquetes para tu marca',
    pose: 'beauty',
    xVw: -38,
    yVh: -4,
    scale: 0.6,
    rotate: 2,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  {
    id: 'proceso',
    label: 'Proceso',
    note: '05 · Así trabajamos juntas',
    pose: 'camera',
    xVw: 38,
    yVh: -4,
    scale: 0.62,
    rotate: -1.5,
    opacity: 0.95,
    showBubble: true,
    bubbleSide: 'left',
  },
  {
    id: 'sobre-mi',
    label: 'Sobre mí',
    note: '06 · La persona tras la cámara',
    pose: 'lifestyle',
    xVw: 41,
    yVh: -6,
    scale: 0.54,
    rotate: 0,
    opacity: 0.22,
    showBubble: false,
    bubbleSide: 'left',
  },
  {
    id: 'testimonios',
    label: 'Testimonios',
    note: '07 · Lo que dicen las marcas',
    pose: 'lifestyle',
    xVw: -38,
    yVh: -4,
    scale: 0.58,
    rotate: 2,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  {
    id: 'contacto',
    label: 'Contacto',
    note: '08 · ¿Creamos tu próxima campaña?',
    pose: 'camera',
    xVw: 31,
    yVh: -8,
    scale: 0.8,
    rotate: -1,
    opacity: 1,
    showBubble: true,
    bubbleSide: 'left',
  },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function ScrollGuide() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [desktopReady, setDesktopReady] = useState(false);

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1025px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncMode = () => {
      const active = enabled && mqDesktop.matches && !mqReduce.matches;
      setDesktopReady(active);
      document.documentElement.classList.toggle('has-scroll-guide', active);
    };

    syncMode();
    mqDesktop.addEventListener('change', syncMode);
    mqReduce.addEventListener('change', syncMode);

    return () => {
      mqDesktop.removeEventListener('change', syncMode);
      mqReduce.removeEventListener('change', syncMode);
      document.documentElement.classList.remove('has-scroll-guide');
    };
  }, [enabled]);

  useEffect(() => {
    if (!desktopReady) return;
    const stage = stageRef.current;
    if (!stage) return;

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let velocity = 0;

    let currX = FIRST_CHAPTER.xVw;
    let currY = FIRST_CHAPTER.yVh;
    let currScale = FIRST_CHAPTER.scale;
    let currRot = FIRST_CHAPTER.rotate;
    let currOpacity = FIRST_CHAPTER.opacity;

    let mouseX = 0;
    let mouseY = 0;
    let currMouseX = 0;
    let currMouseY = 0;

    let sectionTops: number[] = [];

    const measureSections = () => {
      const vh = window.innerHeight;
      sectionTops = CHAPTERS.map((ch, idx) => {
        if (idx === 0) return 0;
        const el = document.getElementById(ch.id);
        if (!el) return idx * vh;
        const rect = el.getBoundingClientRect();
        return Math.max(0, rect.top + window.scrollY - vh * 0.28);
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    measureSections();
    window.addEventListener('resize', measureSections, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureSections())
        : null;
    resizeObserver?.observe(document.body);

    let lastActive = 0;

    const tick = (now: number) => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const docProgress = Math.max(0, Math.min(1, y / maxScroll));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${docProgress.toFixed(4)})`;
      }

      const rawVel = y - lastScrollY;
      lastScrollY = y;
      velocity += (rawVel - velocity) * 0.12;

      // Determine segment between chapters
      let segIndex = 0;
      for (let i = 0; i < sectionTops.length - 1; i++) {
        if (y >= (sectionTops[i] ?? 0)) {
          segIndex = i;
        }
      }

      const startY = sectionTops[segIndex] ?? 0;
      const endY = sectionTops[segIndex + 1] ?? maxScroll;
      const span = Math.max(1, endY - startY);
      const rawT = Math.max(0, Math.min(1, (y - startY) / span));
      const easedT = easeInOutCubic(rawT);

      const from = CHAPTERS[segIndex] ?? FIRST_CHAPTER;
      const to = CHAPTERS[Math.min(segIndex + 1, CHAPTERS.length - 1)] ?? from;

      const targetX = lerp(from.xVw, to.xVw, easedT);
      const targetY = lerp(from.yVh, to.yVh, easedT);
      const targetScale = lerp(from.scale, to.scale, easedT);
      const targetRot = lerp(from.rotate, to.rotate, easedT);
      const targetOpacity = lerp(from.opacity, to.opacity, easedT);

      // Silky inertia smoothing
      currX += (targetX - currX) * 0.1;
      currY += (targetY - currY) * 0.1;
      currScale += (targetScale - currScale) * 0.1;
      currRot += (targetRot - currRot) * 0.1;
      currOpacity += (targetOpacity - currOpacity) * 0.12;

      currMouseX += (mouseX - currMouseX) * 0.06;
      currMouseY += (mouseY - currMouseY) * 0.06;

      // Subtle living float + scroll lean
      const floatY = Math.sin(now * 0.0018) * 5;
      const lean = Math.max(-4.5, Math.min(4.5, velocity * 0.06));
      const px = currMouseX * 14;
      const py = currMouseY * 9 + floatY;

      stage.style.setProperty('--sg-x', `${currX.toFixed(3)}vw`);
      stage.style.setProperty('--sg-y', `${currY.toFixed(3)}vh`);
      stage.style.setProperty('--sg-px', `${px.toFixed(2)}px`);
      stage.style.setProperty('--sg-py', `${py.toFixed(2)}px`);
      stage.style.setProperty('--sg-scale', currScale.toFixed(4));
      stage.style.setProperty('--sg-rot', `${(currRot + lean).toFixed(3)}deg`);
      stage.style.setProperty('--sg-opacity', currOpacity.toFixed(4));

      const nextActive = rawT > 0.55 ? Math.min(segIndex + 1, CHAPTERS.length - 1) : segIndex;
      if (nextActive !== lastActive) {
        lastActive = nextActive;
        setActiveIndex(nextActive);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureSections);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver?.disconnect();
    };
  }, [desktopReady]);

  const activeChapter = CHAPTERS[activeIndex] ?? FIRST_CHAPTER;

  const scrollToChapter = (id: string) => {
    if (id === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {desktopReady && (
        <div className="sg-layer" aria-hidden="true">
          <div ref={stageRef} className="sg-actor">
            <span className="sg-aura" />

            <div className="sg-poses">
              {(Object.keys(POSES) as PoseKey[]).map((key) => (
                <img
                  key={key}
                  src={POSES[key].src}
                  alt=""
                  className={`sg-pose${activeChapter.pose === key ? ' is-active' : ''}`}
                  width="482"
                  height="799"
                />
              ))}
            </div>

            <div
              className={`sg-bubble sg-bubble-${activeChapter.bubbleSide}${
                activeChapter.showBubble ? ' is-shown' : ''
              }`}
            >
              <span className="sg-bubble-dot" />
              <span>{activeChapter.note}</span>
            </div>
          </div>
        </div>
      )}

      {/* Sleek vertical chapter progress rail on desktop */}
      <aside className="sg-rail" aria-label="Recorrido del portafolio">
        <div className="sg-rail-track" aria-hidden="true">
          <span ref={progressBarRef} className="sg-rail-fill" />
        </div>
        <ul className="sg-rail-dots">
          {CHAPTERS.map((ch, idx) => (
            <li key={ch.id}>
              <button
                type="button"
                className={idx === activeIndex ? 'is-active' : undefined}
                onClick={() => scrollToChapter(ch.id)}
                aria-label={`Ir a ${ch.label}`}
                title={ch.label}
              >
                <span className="sg-rail-label">{ch.label}</span>
                <i aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Discreet toggle to pause/resume immersive guide */}
      <button
        type="button"
        className="sg-toggle"
        onClick={() => setEnabled((v) => !v)}
        aria-pressed={enabled}
        title={enabled ? 'Desactivar guía inmersiva' : 'Activar guía inmersiva'}
      >
        <span className={`sg-toggle-dot${enabled ? ' is-on' : ''}`} aria-hidden="true" />
        <span>Guía Dani: {enabled ? 'ON' : 'OFF'}</span>
      </button>
    </>
  );
}

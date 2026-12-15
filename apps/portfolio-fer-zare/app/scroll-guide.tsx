'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SITE_CONFIG,
  normalizeSectionOrder,
  type PortfolioSectionId,
} from '@ugc/shared';
import { useSite } from './site-provider';
import './scroll-guide.css';

type PoseKey = 'camera' | 'beauty' | 'lifestyle';
type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface ChapterKeyframe {
  id: string;
  label: string;
  note: string;
  shortNote: string;
  pose: PoseKey;
  /** Desktop coordinates (vw from center, vh offset from bottom) */
  xVw: number;
  yVh: number;
  scale: number;
  /** Compact (tablet/mobile) coordinates */
  compactXVw: number;
  compactYVh: number;
  compactScale: number;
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
  shortNote: '',
  pose: 'camera',
  xVw: 38,
  yVh: -10,
  scale: 0.72,
  compactXVw: 36,
  compactYVh: -6,
  compactScale: 0.58,
  rotate: 0,
  opacity: 0,
  showBubble: false,
  bubbleSide: 'left',
};

const SECTION_CHAPTERS: Partial<Record<PortfolioSectionId, ChapterKeyframe>> = {
  featuredReels: {
    id: 'destacados',
    label: 'Destacados',
    note: 'Mis colaboraciones favoritas',
    shortNote: 'Destacados',
    pose: 'beauty',
    xVw: 38,
    yVh: -4,
    scale: 0.62,
    compactXVw: 35,
    compactYVh: -2,
    compactScale: 0.56,
    rotate: -2,
    opacity: 0.96,
    showBubble: true,
    bubbleSide: 'left',
  },
  featuredPhotos: {
    id: 'fotos-destacadas',
    label: 'Fotos destacadas',
    note: 'Selección de fotos editoriales',
    shortNote: 'Fotos',
    pose: 'lifestyle',
    xVw: -38,
    yVh: -4,
    scale: 0.6,
    compactXVw: -35,
    compactYVh: -2,
    compactScale: 0.54,
    rotate: 2,
    opacity: 0.95,
    showBubble: true,
    bubbleSide: 'right',
  },
  videos: {
    id: 'portafolio',
    label: 'Videos UGC',
    note: 'Reels y videos UGC',
    shortNote: 'Videos UGC',
    pose: 'camera',
    xVw: -39,
    yVh: -3,
    scale: 0.58,
    compactXVw: -35,
    compactYVh: -2,
    compactScale: 0.54,
    rotate: 2.5,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  photography: {
    id: 'fotografia',
    label: 'Fotografía',
    note: 'Fotografía con luz natural',
    shortNote: 'Fotografía',
    pose: 'lifestyle',
    xVw: 39,
    yVh: -4,
    scale: 0.6,
    compactXVw: 35,
    compactYVh: -2,
    compactScale: 0.56,
    rotate: -2,
    opacity: 0.95,
    showBubble: true,
    bubbleSide: 'left',
  },
  services: {
    id: 'servicios',
    label: 'Servicios',
    note: 'Paquetes para tu marca',
    shortNote: 'Servicios',
    pose: 'beauty',
    xVw: -38,
    yVh: -4,
    scale: 0.6,
    compactXVw: -35,
    compactYVh: -2,
    compactScale: 0.54,
    rotate: 2,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  process: {
    id: 'proceso',
    label: 'Proceso',
    note: 'Así trabajamos juntas',
    shortNote: 'Proceso',
    pose: 'camera',
    xVw: 38,
    yVh: -4,
    scale: 0.62,
    compactXVw: 35,
    compactYVh: -2,
    compactScale: 0.56,
    rotate: -1.5,
    opacity: 0.95,
    showBubble: true,
    bubbleSide: 'left',
  },
  about: {
    id: 'sobre-mi',
    label: 'Sobre mí',
    note: 'La persona tras la cámara',
    shortNote: 'Sobre mí',
    pose: 'lifestyle',
    xVw: 41,
    yVh: -6,
    scale: 0.54,
    compactXVw: 38,
    compactYVh: -4,
    compactScale: 0.48,
    rotate: 0,
    opacity: 0.22,
    showBubble: false,
    bubbleSide: 'left',
  },
  testimonials: {
    id: 'testimonios',
    label: 'Testimonios',
    note: 'Lo que dicen las marcas',
    shortNote: 'Testimonios',
    pose: 'lifestyle',
    xVw: -38,
    yVh: -4,
    scale: 0.58,
    compactXVw: -35,
    compactYVh: -2,
    compactScale: 0.54,
    rotate: 2,
    opacity: 0.94,
    showBubble: true,
    bubbleSide: 'right',
  },
  contact: {
    id: 'contacto',
    label: 'Contacto',
    note: '¿Creamos tu próxima campaña?',
    shortNote: 'Hablemos',
    pose: 'camera',
    xVw: 31,
    yVh: -8,
    scale: 0.8,
    compactXVw: 32,
    compactYVh: -4,
    compactScale: 0.68,
    rotate: -1,
    opacity: 1,
    showBubble: true,
    bubbleSide: 'left',
  },
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getViewportMode(width: number): ViewportMode {
  if (width >= 1025) return 'desktop';
  if (width >= 601) return 'tablet';
  return 'mobile';
}

export default function ScrollGuide() {
  const { config } = useSite();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportMode, setViewportMode] = useState<ViewportMode>('desktop');

  useEffect(() => {
    setEnabled(config.theme.animations.scrollGuide);
  }, [config.theme.animations.scrollGuide]);

  useEffect(() => {
    setMounted(true);
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncViewport = () => {
      setReducedMotion(mqReduce.matches);
      setViewportMode(getViewportMode(window.innerWidth));
    };

    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    mqReduce.addEventListener('change', syncViewport);

    return () => {
      window.removeEventListener('resize', syncViewport);
      mqReduce.removeEventListener('change', syncViewport);
    };
  }, []);

  const chapters = useMemo<ChapterKeyframe[]>(() => {
    const ordered = normalizeSectionOrder(config.sectionOrder);
    const list: ChapterKeyframe[] = [FIRST_CHAPTER];
    let num = 1;
    for (const sec of ordered) {
      if (!sec.visible) continue;
      const tpl = SECTION_CHAPTERS[sec.id];
      if (!tpl) continue;
      const prefix = String(num).padStart(2, '0');
      list.push({
        ...tpl,
        note: `${prefix} · ${tpl.note}`,
        shortNote: `${prefix} · ${tpl.shortNote}`,
      });
      num += 1;
    }
    return list;
  }, [config.sectionOrder]);

  const guideActive = mounted && enabled && !reducedMotion;

  useEffect(() => {
    if (!guideActive) return;
    const stage = stageRef.current;
    if (!stage) return;

    const isCompact = viewportMode !== 'desktop';
    const isMobile = viewportMode === 'mobile';

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let velocity = 0;

    let currX = isCompact ? FIRST_CHAPTER.compactXVw : FIRST_CHAPTER.xVw;
    let currY = isCompact ? FIRST_CHAPTER.compactYVh : FIRST_CHAPTER.yVh;
    let currScale = isCompact ? FIRST_CHAPTER.compactScale : FIRST_CHAPTER.scale;
    let currRot = FIRST_CHAPTER.rotate;
    let currOpacity = 0;

    let mouseX = 0;
    let mouseY = 0;
    let currMouseX = 0;
    let currMouseY = 0;

    let sectionTops: number[] = [];

    const measureSections = () => {
      const vh = window.innerHeight;
      sectionTops = chapters.map((ch, idx) => {
        if (idx === 0) return 0;
        const el = document.getElementById(ch.id);
        if (!el) return idx * vh;
        const rect = el.getBoundingClientRect();
        return Math.max(0, rect.top + window.scrollY - vh * 0.3);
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

      const from = chapters[segIndex] ?? FIRST_CHAPTER;
      const to = chapters[Math.min(segIndex + 1, chapters.length - 1)] ?? from;

      const fromX = isCompact ? from.compactXVw : from.xVw;
      const toX = isCompact ? to.compactXVw : to.xVw;
      const fromY = isCompact ? from.compactYVh : from.yVh;
      const toY = isCompact ? to.compactYVh : to.yVh;
      const fromS = isCompact ? from.compactScale : from.scale;
      const toS = isCompact ? to.compactScale : to.scale;

      // Keep the Hero completely clean at the top; smoothly reveal ScrollGuide once scrolling past the Hero.
      const heroRevealT =
        segIndex === 0 ? Math.max(0, Math.min(1, (rawT - 0.35) / 0.65)) : 1;
      const targetOpacity =
        segIndex === 0
          ? lerp(0, to.opacity, easeInOutCubic(heroRevealT))
          : lerp(from.opacity, to.opacity, easedT);

      const targetX = lerp(fromX, toX, easedT);
      const targetY = lerp(fromY, toY, easedT);
      const targetScale = lerp(fromS, toS, easedT);
      const targetRot = lerp(from.rotate, to.rotate, easedT);

      currX += (targetX - currX) * 0.11;
      currY += (targetY - currY) * 0.11;
      currScale += (targetScale - currScale) * 0.11;
      currRot += (targetRot - currRot) * 0.11;
      currOpacity += (targetOpacity - currOpacity) * 0.12;

      currMouseX += (mouseX - currMouseX) * 0.06;
      currMouseY += (mouseY - currMouseY) * 0.06;

      const floatY = Math.sin(now * 0.0018) * (isMobile ? 3.5 : 5);
      const lean = Math.max(-4.5, Math.min(4.5, velocity * 0.06));
      const px = isMobile ? 0 : currMouseX * 14;
      const py = (isMobile ? 0 : currMouseY * 9) + floatY;

      stage.style.setProperty('--sg-x', `${currX.toFixed(3)}vw`);
      stage.style.setProperty('--sg-y', `${currY.toFixed(3)}vh`);
      stage.style.setProperty('--sg-px', `${px.toFixed(2)}px`);
      stage.style.setProperty('--sg-py', `${py.toFixed(2)}px`);
      stage.style.setProperty('--sg-scale', currScale.toFixed(4));
      stage.style.setProperty('--sg-rot', `${(currRot + lean).toFixed(3)}deg`);
      stage.style.setProperty('--sg-opacity', currOpacity.toFixed(4));

      const nextActive =
        rawT > 0.55 ? Math.min(segIndex + 1, chapters.length - 1) : segIndex;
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
  }, [guideActive, viewportMode, chapters]);

  const safeIndex = Math.min(activeIndex, chapters.length - 1);
  const activeChapter = chapters[safeIndex] ?? FIRST_CHAPTER;
  const isCompact = viewportMode !== 'desktop';
  const scrollGuideCfg = config.scrollGuide ?? DEFAULT_SITE_CONFIG.scrollGuide!;
  const fallbackPose = config.hero.portraitUrl || '';
  const poseUrls: Record<PoseKey, string> = {
    camera: scrollGuideCfg.poses.cameraUrl || fallbackPose,
    beauty: scrollGuideCfg.poses.beautyUrl || scrollGuideCfg.poses.cameraUrl || fallbackPose,
    lifestyle: scrollGuideCfg.poses.lifestyleUrl || scrollGuideCfg.poses.cameraUrl || fallbackPose,
  };
  const hasAnyPose = Boolean(poseUrls.camera || poseUrls.beauty || poseUrls.lifestyle);
  const rawFirst = (config.hero.firstName || 'UGC').trim();
  const guideLabel = rawFirst.slice(0, 1).toUpperCase() + rawFirst.slice(1).toLowerCase();
  const noteBySectionId: Record<string, string | undefined> = {
    destacados: scrollGuideCfg.notes?.featuredReels,
    'fotos-destacadas': scrollGuideCfg.notes?.featuredPhotos,
    portafolio: scrollGuideCfg.notes?.videos,
    fotografia: scrollGuideCfg.notes?.photography,
    servicios: scrollGuideCfg.notes?.services,
    proceso: scrollGuideCfg.notes?.process,
    'sobre-mi': scrollGuideCfg.notes?.about,
    testimonios: scrollGuideCfg.notes?.testimonials,
    contacto: scrollGuideCfg.notes?.contact,
  };
  const customNote = noteBySectionId[activeChapter.id];
  const displayNote =
    customNote && customNote.trim().length > 0
      ? customNote
      : isCompact
        ? activeChapter.shortNote
        : activeChapter.note;

  const scrollToChapter = (id: string) => {
    if (id === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!mounted || !config.theme.animations.scrollGuide) return null;

  return (
    <>
      {guideActive && hasAnyPose && (
        <div className={`sg-layer sg-mode-${viewportMode}`} aria-hidden="true">
          <div ref={stageRef} className="sg-actor">
            <span className="sg-aura" />

            <div className="sg-poses">
              {(Object.keys(POSES) as PoseKey[]).map((key) =>
                poseUrls[key] ? (
                  <img
                    key={key}
                    src={poseUrls[key]}
                    alt=""
                    className={`sg-pose${activeChapter.pose === key ? ' is-active' : ''}`}
                    width="482"
                    height="799"
                  />
                ) : null
              )}
            </div>

            <div
              className={`sg-bubble sg-bubble-${activeChapter.bubbleSide}${
                activeChapter.showBubble ? ' is-shown' : ''
              }`}
            >
              <span className="sg-bubble-dot" />
              <span>{displayNote}</span>
            </div>
          </div>
        </div>
      )}

      {/* Sleek vertical chapter progress rail */}
      <aside className="sg-rail" aria-label="Recorrido del portafolio">
        <div className="sg-rail-track" aria-hidden="true">
          <span ref={progressBarRef} className="sg-rail-fill" />
        </div>
        <ul className="sg-rail-dots">
          {chapters.map((ch, idx) => (
            <li key={ch.id}>
              <button
                type="button"
                className={idx === safeIndex ? 'is-active' : undefined}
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
      {!reducedMotion && hasAnyPose && (
        <button
          type="button"
          className="sg-toggle"
          onClick={() => setEnabled((v) => !v)}
          aria-pressed={enabled}
          title={enabled ? 'Desactivar guía inmersiva' : 'Activar guía inmersiva'}
        >
          <span className={`sg-toggle-dot${enabled ? ' is-on' : ''}`} aria-hidden="true" />
          <span>Guía {guideLabel}: {enabled ? 'ON' : 'OFF'}</span>
        </button>
      )}
    </>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SITE_CONFIG } from '@ugc/shared';
import { useSite } from './site-provider';
import { SocialIcon } from './social-icon';
import './hero.css';

export default function Hero() {
  const { config } = useSite();
  const { hero, contact, theme } = config;
  const floatingFrames =
    hero.floatingFrames && hero.floatingFrames.length > 0
      ? hero.floatingFrames
      : DEFAULT_SITE_CONFIG.hero.floatingFrames!;
  const heroParallaxEnabled = theme.animations.heroParallax;
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let spotX = 50;
    let spotY = 45;
    let currentSpotX = 50;
    let currentSpotY = 45;

    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduceMotion.matches || !heroParallaxEnabled || e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      targetX = (nx - 0.5) * 2; // -1..1
      targetY = (ny - 0.5) * 2; // -1..1
      spotX = Math.max(0, Math.min(100, nx * 100));
      spotY = Math.max(0, Math.min(100, ny * 100));
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      spotX = 50;
      spotY = 45;
    };

    const tick = () => {
      if (!reduceMotion.matches) {
        currentX += (targetX - currentX) * 0.065;
        currentY += (targetY - currentY) * 0.065;
        currentSpotX += (spotX - currentSpotX) * 0.08;
        currentSpotY += (spotY - currentSpotY) * 0.08;

        el.style.setProperty('--mx', currentX.toFixed(4));
        el.style.setProperty('--my', currentY.toFixed(4));
        el.style.setProperty('--spot-x', `${currentSpotX.toFixed(2)}%`);
        el.style.setProperty('--spot-y', `${currentSpotY.toFixed(2)}%`);
      }
      rafId = requestAnimationFrame(tick);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    if (!reduceMotion.matches) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, [heroParallaxEnabled]);

  return (
    <>
      {/* Glassmorphic navigation — outside .dm-hero stacking context so it always stays above every section */}
      <nav className={`dm-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`} aria-label="Principal">
        <a className="dm-mark" href="#" aria-label="Fer Zare, inicio" onClick={() => setMenuOpen(false)}>
          {hero.brandMark}
          <span>.</span>
        </a>
        <div className="dm-links">
          <a href="#portafolio">Portafolio</a>
          <a href="#sobre-mi">Sobre mí</a>
          <a href="#servicios">Servicios</a>
          <a href="#contacto" className="dm-nav-cta">
            {hero.navCtaLabel || 'Hablemos'} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <button
          type="button"
          className="dm-burger"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
        {menuOpen && (
          <div className="dm-mobile-menu" role="menu">
            <a href="#portafolio" onClick={() => setMenuOpen(false)}>Portafolio</a>
            <a href="#sobre-mi" onClick={() => setMenuOpen(false)}>Sobre mí</a>
            <a href="#servicios" onClick={() => setMenuOpen(false)}>Servicios</a>
            <a href="#contacto" className="dm-mobile-cta" onClick={() => setMenuOpen(false)}>
              {hero.navCtaLabel || 'Hablemos'} <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </nav>

      <section ref={sectionRef} className="dm-hero" aria-labelledby="nombre">
        {/* Ambient interactive atmosphere */}
        <div className="dm-atmosphere" aria-hidden="true">
          <span className="dm-orb dm-orb-1" />
          <span className="dm-orb dm-orb-2" />
          <span className="dm-orb dm-orb-3" />
          <span className="dm-spotlight" />
          <span className="dm-grain" />
        </div>

        {/* Architectural halo rings behind portrait */}
        <div className="dm-halo" aria-hidden="true">
          <span className="dm-ring dm-ring-outer" />
          <span className="dm-ring dm-ring-inner" />
        </div>

      {/* Main studio portrait with multi-layer parallax */}
      {hero.portraitUrl && (
        <div className="dm-portrait">
          <img
            src={hero.portraitUrl}
            alt={hero.portraitAlt}
            width="482"
            height="799"
            fetchPriority="high"
          />
        </div>
      )}

      {/* Floating immersive UGC preview cards — only render visible frames with uploaded images */}
      <div className="dm-float-layer" aria-hidden="true">
        {floatingFrames.map((frame, index) => {
          if (frame.visible === false || !frame.imageUrl) return null;
          const layerClass = frame.layer === 'front' ? 'is-front' : 'is-back';
          return (
            <a
              key={frame.id}
              href="#portafolio"
              tabIndex={-1}
              className={`dm-float-card dm-float-card-${index + 1} ${layerClass}`}
            >
              <div className="dm-float-media">
                <img src={frame.imageUrl} alt="" loading="eager" />
                <span className="dm-float-rec">
                  <i />
                  REC
                </span>
              </div>
              <div className="dm-float-meta">
                <span>{frame.tag}</span>
                <span>{frame.duration}</span>
              </div>
            </a>
          );
        })}
      </div>

      {/* Translucent luminous editorial veil */}
      <div className="dm-veil" aria-hidden="true" />

      {/* Left-aligned kinetic editorial typography */}
      <div className="dm-editorial">
        <div className="dm-kicker">
          <span className="dm-status-dot" aria-hidden="true" />
          <p className="dm-location">{hero.location}</p>
          {hero.availability && (
            <>
              <span className="dm-kicker-sep" aria-hidden="true">·</span>
              <span className="dm-kicker-avail">{hero.availability}</span>
            </>
          )}
        </div>

        <div className="dm-title">
          <h1 id="nombre">
            <span className="dm-line">
              <span className="dm-line-inner">{hero.firstName}</span>
            </span>
            <span className="dm-line">
              <span className="dm-line-inner">{hero.lastName}</span>
            </span>
          </h1>
        </div>

        <p className="dm-subtitle">
          {hero.role} <span>·</span> {hero.specialty}
        </p>

        <div className="dm-rule" aria-hidden="true" />

        <p className="dm-description">{hero.description}</p>

        <div className="dm-actions">
          <a className="dm-cta" href="#contacto">
            <span className="dm-cta-label">{hero.ctaLabel}</span>
            <span className="dm-cta-arrow" aria-hidden="true">↗</span>
          </a>
          <a className="dm-cta-ghost" href="#portafolio">
            {hero.secondaryCtaLabel} <span aria-hidden="true">↓</span>
          </a>
        </div>

        <ul className="dm-highlights" aria-label="Especialidades">
          {hero.highlights.map((item) => (
            <li key={item.value}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>

        <div className="dm-socials">
          {contact.socials.map((s) => (
            <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <SocialIcon name={s.icon} size={13} />
              {s.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>

      {/* Rotating editorial seal */}
      <div className="dm-seal" aria-hidden="true">
        <svg viewBox="0 0 180 180">
          <defs>
            <path
              id="dm-seal-circle"
              d="M90,90 m-68,0 a68,68 0 1,1 136,0 a68,68 0 1,1 -136,0"
            />
          </defs>
          <text>
            <textPath href="#dm-seal-circle" textLength="425">
              {hero.sealText}
            </textPath>
          </text>
        </svg>
        <span>{hero.brandMark}.</span>
      </div>

      {/* Bottom cue */}
      <div className="dm-bottom">
        <span className="dm-bottom-note">SCROLL PARA EXPLORAR</span>
        <a className="dm-scroll" href="#portafolio" aria-label="Bajar al portafolio">
          ↓
        </a>
      </div>
    </section>
    </>
  );
}

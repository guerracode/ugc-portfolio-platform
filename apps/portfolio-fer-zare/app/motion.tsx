'use client';

import { useEffect } from 'react';

export default function Motion() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const move = () => {
      if (media.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty(
          '--parallax',
          `${Math.min(window.scrollY, 900) * 0.08}px`
        );
      });
    };

    window.addEventListener('scroll', move, { passive: true });

    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (media.matches || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return () => {
        window.removeEventListener('scroll', move);
        cancelAnimationFrame(frame);
        document.documentElement.style.removeProperty('--parallax');
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    targets.forEach((el) => observer.observe(el));

    return () => {
      window.removeEventListener('scroll', move);
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.documentElement.style.removeProperty('--parallax');
    };
  }, []);

  return null;
}

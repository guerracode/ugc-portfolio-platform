'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_SITE_CONFIG,
  publicPortfolioSchema,
  slugSchema,
  type PublicPortfolio,
  type SiteConfig,
} from '@ugc/shared';
import { DEMO_SITE_CONTENT } from './demo-data';

const DISPLAY_FONT_VARS: Record<SiteConfig['theme']['fontDisplay'], string> = {
  cormorant: 'var(--font-cormorant), Didot, Georgia, serif',
  playfair: 'var(--font-playfair), Georgia, serif',
  bodoni: 'var(--font-bodoni), "Bodoni MT", Didot, serif',
  'dm-serif': 'var(--font-dm-serif), Georgia, serif',
  syne: 'var(--font-syne), Arial, sans-serif',
};

const BODY_FONT_VARS: Record<SiteConfig['theme']['fontBody'], string> = {
  jakarta: 'var(--font-jakarta), Arial, sans-serif',
  inter: 'var(--font-inter), Arial, sans-serif',
  'dm-sans': 'var(--font-dm-sans), Arial, sans-serif',
  manrope: 'var(--font-manrope), Arial, sans-serif',
};

interface SiteContextValue {
  config: SiteConfig;
  portfolio: PublicPortfolio;
  isDemoPreview: boolean;
}

const SiteContext = createContext<SiteContextValue>({
  config: DEFAULT_SITE_CONFIG,
  portfolio: DEMO_SITE_CONTENT.portfolio,
  isDemoPreview: true,
});

export function SiteProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [portfolio, setPortfolio] = useState<PublicPortfolio>(DEMO_SITE_CONTENT.portfolio);
  const [isDemoPreview, setIsDemoPreview] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    const timer = setTimeout(() => controller.abort(), 8000);

    (async () => {
      try {
        const slug = slugSchema.parse(
          process.env.NEXT_PUBLIC_PORTFOLIO_SLUG ?? 'daniela-morales'
        );
        const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';
        const response = await fetch(
          `${base.replace(/\/$/, '')}/api/public/portfolios/${encodeURIComponent(slug)}`,
          { signal: controller.signal, credentials: 'omit' }
        );
        if (!response.ok) return;
        const parsed = publicPortfolioSchema.parse(await response.json());
        if (!alive) return;
        if (parsed.siteConfig) {
          setConfig(parsed.siteConfig);
        }
        if (parsed.items.length > 0 || parsed.siteConfig) {
          setPortfolio((prev) => ({
            ...parsed,
            items: parsed.items.length > 0 ? parsed.items : prev.items,
            categories: parsed.categories.length > 0 ? parsed.categories : prev.categories,
            brands: parsed.siteConfig?.brandsSection.items.length
              ? parsed.siteConfig.brandsSection.items
              : parsed.brands.length > 0
                ? parsed.brands
                : prev.brands,
            services: parsed.siteConfig?.servicesSection.items.length
              ? parsed.siteConfig.servicesSection.items
              : parsed.services.length > 0
                ? parsed.services
                : prev.services,
          }));
          if (parsed.items.length > 0) setIsDemoPreview(false);
        }
      } catch {
        // Keep default editorial preview when local API is offline or tenant is draft.
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const { colors, fontDisplay, fontBody, animations } = config.theme;
    root.style.setProperty('--ivory', colors.bg);
    root.style.setProperty('--blush', colors.surface);
    root.style.setProperty('--rose', colors.accent);
    root.style.setProperty('--mauve', colors.muted);
    root.style.setProperty('--plum', colors.ink);
    root.style.setProperty('--font-display', DISPLAY_FONT_VARS[fontDisplay]);
    root.style.setProperty('--font-sans', BODY_FONT_VARS[fontBody]);
    root.dataset.animMarquee = animations.marquee ? 'on' : 'off';
    root.dataset.animReveal = animations.scrollReveal ? 'on' : 'off';
    root.dataset.animIntensity = animations.intensity;
  }, [config.theme]);

  return (
    <SiteContext.Provider value={{ config, portfolio, isDemoPreview }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}

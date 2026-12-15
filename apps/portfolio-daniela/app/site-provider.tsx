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

const DEFAULT_SLUG = process.env.NEXT_PUBLIC_PORTFOLIO_SLUG ?? 'daniela-morales';
const NEXT_BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

export function assetUrl(path: string): string {
  if (!path || !NEXT_BASE_PATH || !path.startsWith('/')) return path;
  return `${NEXT_BASE_PATH}${path}`;
}

function extractSlugFromPath(pathname: string): string | null {
  const parts = pathname.split('/').filter(Boolean);
  const first = parts[0];
  if (!first || first === 'tarifario') return null;
  const parsed = slugSchema.safeParse(first);
  return parsed.success ? parsed.data : null;
}

interface SiteContextValue {
  activeSlug: string;
  basePath: string;
  config: SiteConfig;
  portfolio: PublicPortfolio;
  isDemoPreview: boolean;
}

const SiteContext = createContext<SiteContextValue>({
  activeSlug: DEFAULT_SLUG,
  basePath: '',
  config: DEFAULT_SITE_CONFIG,
  portfolio: DEMO_SITE_CONTENT.portfolio,
  isDemoPreview: true,
});

export function SiteProvider({ children }: { children: ReactNode }) {
  const [activeSlug, setActiveSlug] = useState<string>(DEFAULT_SLUG);
  const [basePath, setBasePath] = useState<string>('');
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [portfolio, setPortfolio] = useState<PublicPortfolio>(DEMO_SITE_CONTENT.portfolio);
  const [isDemoPreview, setIsDemoPreview] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    const timer = setTimeout(() => controller.abort(), 8000);

    (async () => {
      try {
        const base = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787').replace(/\/$/, '');
        const pathSlug = extractSlugFromPath(window.location.pathname);
        let resolvedSlug = pathSlug ?? DEFAULT_SLUG;

        if (pathSlug) {
          if (alive) setBasePath(NEXT_BASE_PATH ? '' : `/${pathSlug}`);
        } else {
          const host = window.location.hostname.toLowerCase();
          const isPlatformHost =
            host === 'localhost' ||
            host === '127.0.0.1' ||
            host === 'getbaselink.com' ||
            host.endsWith('.getbaselink.com') ||
            host.endsWith('.workers.dev') ||
            host.endsWith('.ugcstudio.app') ||
            host === 'ugcstudio.app';
          if (!isPlatformHost) {
            const hostRes = await fetch(
              `${base}/api/public/resolve-host?host=${encodeURIComponent(host)}`,
              { signal: controller.signal, credentials: 'omit' }
            );
            if (hostRes.ok) {
              const hostJson = (await hostRes.json()) as { slug?: string };
              if (hostJson.slug) resolvedSlug = hostJson.slug;
            }
          }
          if (alive) setBasePath('');
        }

        const slug = slugSchema.parse(resolvedSlug);
        if (alive) setActiveSlug(slug);

        const response = await fetch(
          `${base}/api/public/portfolios/${encodeURIComponent(slug)}`,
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
        if (alive) setReady(true);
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
    <SiteContext.Provider value={{ activeSlug, basePath, config, portfolio, isDemoPreview }}>
      {ready ? (
        children
      ) : (
        <div
          aria-busy="true"
          aria-label="Cargando portafolio"
          style={{
            minHeight: '100svh',
            background: 'var(--ivory, #faf5f1)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '2px solid rgba(80, 57, 67, 0.14)',
              borderTopColor: 'var(--mauve, #a87580)',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        </div>
      )}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}

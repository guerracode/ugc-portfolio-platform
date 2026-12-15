'use client';

import { useEffect, useState } from 'react';
import { publicPortfolioSchema, slugSchema, type PublicPortfolio } from '@ugc/shared';
import { DEMO_SITE_CONTENT } from './demo-data';
import { useSite } from './site-provider';

type Item = PublicPortfolio['items'][number];

function ProjectCard({
  item,
  index,
  onSelect,
  variant = 'default',
}: {
  item: Item;
  index: number;
  onSelect: (item: Item) => void;
  variant?: 'default' | 'reel';
}) {
  const isVideo = item.media?.kind === 'video';
  return (
    <article className={`project${variant === 'reel' ? ' project-reel' : ''}`}>
      <div className="project-frame">
        {isVideo && item.media ? (
          <video
            controls
            playsInline
            preload="metadata"
            poster={item.thumbnail?.url}
            aria-label={item.title}
            src={
              item.thumbnail?.url || item.media.url.includes('#')
                ? item.media.url
                : `${item.media.url}#t=0.1`
            }
          />
        ) : item.media ? (
          <button
            type="button"
            className="project-image-trigger"
            onClick={() => onSelect(item)}
            aria-label={`Ver ${item.title} en grande`}
          >
            <img
              loading="lazy"
              src={item.media.url}
              alt={item.media.alt}
              width="640"
              height="800"
            />
            <span className="project-hover-pill" aria-hidden="true">
              Ver detalle ↗
            </span>
          </button>
        ) : (
          <div className="no-media">Imagen no disponible</div>
        )}
        <span className="project-kind-badge">
          {isVideo ? 'VIDEO UGC' : 'FOTOGRAFÍA'}
        </span>
      </div>
      <div className="project-caption">
        <span className="project-index">0{index + 1}</span>
        <div>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          {(item.publishedDate || item.metricsLabel) && (
            <div className="project-meta-pills">
              {item.publishedDate && <span className="project-meta-date">{item.publishedDate}</span>}
              {item.metricsLabel && <span className="project-meta-reach">{item.metricsLabel}</span>}
            </div>
          )}
        </div>
        <button
          type="button"
          className="project-expand"
          onClick={() => onSelect(item)}
          aria-label={`Abrir ${item.title}`}
        >
          ↗
        </button>
      </div>
    </article>
  );
}

export type PortfolioBlock = 'videos' | 'photography' | 'brands' | 'services' | 'all';

export default function Portfolio({ section = 'all' }: { section?: PortfolioBlock }) {
  const { config, activeSlug } = useSite();
  const [data, setData] = useState<PublicPortfolio>(DEMO_SITE_CONTENT.portfolio);
  const [isDemoPreview, setIsDemoPreview] = useState(true);
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<Item | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    const timer = setTimeout(() => controller.abort(), 8000);

    (async () => {
      try {
        const slug = slugSchema.parse(
          activeSlug || (process.env.NEXT_PUBLIC_PORTFOLIO_SLUG ?? 'daniela-morales')
        );
        const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';
        const response = await fetch(
          `${base.replace(/\/$/, '')}/api/public/portfolios/${encodeURIComponent(slug)}`,
          { signal: controller.signal, credentials:'omit' }
        );
        if (!response.ok) return;
        const value = publicPortfolioSchema.parse(await response.json());
        if (alive && value.items.length > 0) {
          setData(value);
          setIsDemoPreview(false);
        }
      } catch {
        // Keep demo preview content when local API is unavailable or tenant is still draft.
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeSlug]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const items = data.items;
  const videos = items.filter((i) => i.media?.kind === 'video');
  const photos = items.filter((i) => i.media?.kind === 'image');
  const filteredVideos =
    category === 'all' ? videos : videos.filter((i) => i.categorySlug === category);

  const brands: { name: string; logoUrl?: string | undefined }[] =
    config.brandsSection.items.length
      ? config.brandsSection.items
      : data.brands;
  const services = config.servicesSection.items.length
    ? config.servicesSection.items
    : data.services;

  const showVideos = section === 'all' || section === 'videos';
  const showPhotos = section === 'all' || section === 'photography';
  const showBrands = section === 'all' || section === 'brands';
  const showServices = section === 'all' || section === 'services';

  return (
    <>
      {showVideos && (
        <section className="section work" id="portafolio">
          <div className="section-heading" data-reveal>
            <div className="section-heading-top">
              <p className="eyebrow">{config.portfolioSection.eyebrow}</p>
              {isDemoPreview && (
                <span className="demo-pill">Vista con contenido de prueba</span>
              )}
            </div>
            <h2>
              {config.portfolioSection.titleLine1}
              <br />
              <em>{config.portfolioSection.titleEmphasis}</em>
            </h2>
            <p>{config.portfolioSection.description}</p>
          </div>

          <div className="filters" role="group" aria-label="Filtrar videos por nicho">
            <button
              type="button"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              Todo ({videos.length})
            </button>
            {data.categories.map((c) => {
              const count = videos.filter((i) => i.categorySlug === c.slug).length;
              return (
                <button
                  type="button"
                  key={c.slug}
                  aria-pressed={category === c.slug}
                  onClick={() => setCategory(c.slug)}
                >
                  {c.name} ({count})
                </button>
              );
            })}
          </div>

          {filteredVideos.length ? (
            <div className="reel-grid">
              {filteredVideos.map((item, i) => (
                <ProjectCard
                  key={item.slug}
                  item={item}
                  index={i}
                  onSelect={setSelected}
                  variant="reel"
                />
              ))}
            </div>
          ) : (
            <p className="empty">Este nicho todavía no tiene videos publicados.</p>
          )}
        </section>
      )}

      {showPhotos && (
        <section className="section photography" id="fotografia">
          <div className="section-heading" data-reveal>
            <p className="eyebrow">{config.photographySection.eyebrow}</p>
            <h2>
              {config.photographySection.titleLine1}
              <br />
              <em>{config.photographySection.titleEmphasis}</em>
            </h2>
            <p>{config.photographySection.description}</p>
          </div>
          {photos.length ? (
            <div className="project-grid">
              {photos.map((item, i) => (
                <ProjectCard
                  key={item.slug}
                  item={item}
                  index={i}
                  onSelect={setSelected}
                />
              ))}
            </div>
          ) : (
            <p className="empty">La colección de fotografía está en preparación.</p>
          )}
        </section>
      )}

      {showBrands && brands.length > 0 && (
        <section className="section brands" aria-label="Marcas colaboradoras">
          <p className="eyebrow" data-reveal>
            {config.brandsSection.eyebrow}
          </p>
          <div className="brands-marquee" data-reveal>
            <ul className="brands-track">
              {[...brands, ...brands].map((b, i) => (
                <li key={`${b.name}-${i}`} className="brand-item">
                  {b.logoUrl && (
                    <img
                      src={b.logoUrl}
                      alt={`Logo de ${b.name}`}
                      className="brand-logo"
                      loading="lazy"
                    />
                  )}
                  <span>{b.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {showServices && (
        <section className="section services" id="servicios">
          <div className="section-heading" data-reveal>
            <p className="eyebrow">{config.servicesSection.eyebrow}</p>
            <h2>
              {config.servicesSection.titleLine1}
              <br />
              <em>{config.servicesSection.titleEmphasis}</em>
            </h2>
            <p>{config.servicesSection.description}</p>
          </div>
          {services.length ? (
            <div className="service-grid" data-reveal>
              {services.map((s, i) => (
                <article key={`${s.title}-${i}`}>
                  <span>0{i + 1} /</span>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                  <a className="service-link" href="#contacto">
                    {config.servicesSection.ctaLabel || 'Cotizar paquete'} ↗
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty">
              La selección de servicios se publicará cuando Daniela confirme su propuesta.
            </p>
          )}
        </section>
      )}

      {selected && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setSelected(null)}
              aria-label="Cerrar vista ampliada"
            >
              ✕
            </button>
            <div className="lightbox-media">
              {selected.media?.kind === 'video' ? (
                <video
                  controls
                  autoPlay
                  playsInline
                  poster={selected.thumbnail?.url}
                  src={selected.media.url}
                />
              ) : selected.media ? (
                <img src={selected.media.url} alt={selected.media.alt} />
              ) : null}
            </div>
            <div className="lightbox-copy">
              <p className="eyebrow">
                {selected.categorySlug?.toUpperCase() ?? 'PROYECTO'} ·{' '}
                {selected.media?.kind === 'video' ? 'VIDEO UGC' : 'FOTOGRAFÍA'}
                {selected.publishedDate ? ` · ${selected.publishedDate}` : ''}
              </p>
              <h3>{selected.title}</h3>
              {selected.metricsLabel && (
                <div className="project-meta-pills">
                  <span className="project-meta-reach">{selected.metricsLabel}</span>
                </div>
              )}
              <p>{selected.description}</p>
              <a
                className="button"
                href="#contacto"
                onClick={() => setSelected(null)}
              >
                Quiero algo así para mi marca <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

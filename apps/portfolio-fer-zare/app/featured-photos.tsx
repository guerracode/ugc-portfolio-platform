'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@ugc/shared';
import { useSite } from './site-provider';

type FeaturedPhotoItem = NonNullable<SiteConfig['featuredPhotos']>['items'][number];

export default function FeaturedPhotos() {
  const { config } = useSite();
  const featuredPhotos =
    config.featuredPhotos ?? DEFAULT_SITE_CONFIG.featuredPhotos!;
  const [selected, setSelected] = useState<FeaturedPhotoItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  if (!featuredPhotos.enabled || featuredPhotos.items.length === 0) return null;

  return (
    <section className="section featured-photos" id="fotos-destacadas">
      <div className="featured-reels-header" data-reveal>
        <div>
          <p className="eyebrow">{featuredPhotos.eyebrow}</p>
          <h2>
            {featuredPhotos.titleLine1}
            <br />
            <em>{featuredPhotos.titleEmphasis}</em>
          </h2>
        </div>
        <div className="featured-reels-intro">
          <p>{featuredPhotos.description}</p>
          <a className="text-link" href="#fotografia">
            {featuredPhotos.ctaLabel || 'Explorar toda la fotografía'} ↗
          </a>
        </div>
      </div>

      <div className="featured-reels-grid" data-reveal>
        {featuredPhotos.items.map((photo, index) => (
          <article
            key={photo.id}
            className={`featured-reel-card${index === 1 ? ' is-center' : ''}`}
          >
            <button
              type="button"
              className="featured-photo-shell"
              onClick={() => setSelected(photo)}
              aria-label={`Ver ${photo.title} de ${photo.brand}`}
            >
              <img
                src={photo.imageUrl || '/demo/images/ugc-skincare.jpg'}
                alt={photo.imageAlt || photo.title}
                loading="lazy"
              />
              <div className="featured-reel-top" aria-hidden="true">
                <span className="featured-reel-brand">{photo.brand}</span>
                <span className="featured-reel-duration">FOTO</span>
              </div>
              <div className="featured-reel-overlay">
                <span className="featured-reel-cat">{photo.category}</span>
                <h3>{photo.title}</h3>
                <p>{photo.highlight}</p>
              </div>
            </button>
          </article>
        ))}
      </div>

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
              <img
                src={selected.imageUrl || '/demo/images/ugc-skincare.jpg'}
                alt={selected.imageAlt || selected.title}
              />
            </div>
            <div className="lightbox-copy">
              <p className="eyebrow">
                {selected.brand} · {selected.category}
              </p>
              <h3>{selected.title}</h3>
              <p>{selected.highlight}</p>
              <a
                className="button"
                href="#contacto"
                onClick={() => setSelected(null)}
              >
                Quiero una sesión así <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

'use client';

import { useState } from 'react';
import type { SiteConfig } from '@ugc/shared';
import type { Media } from '../cms-types';
import { MediaPicker } from './media-picker';

type Tab = 'hero' | 'reels' | 'about' | 'sections' | 'social';

export function ContentEditor({
  config,
  media,
  api,
  disabled,
  onChange,
}: {
  config: SiteConfig;
  media: Media[];
  api: string;
  disabled?: boolean;
  onChange: (next: SiteConfig) => void;
}) {
  const [tab, setTab] = useState<Tab>('hero');

  return (
    <div className="cms-stack">
      <div className="filter-bar" role="tablist" aria-label="Secciones del portafolio">
        {(
          [
            ['hero', 'Portada (Hero)'],
            ['reels', 'Reels destacados'],
            ['about', 'Sobre mí'],
            ['sections', 'Marcas, Servicios y Proceso'],
            ['social', 'Testimonios y Contacto'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'filter active' : 'filter'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'hero' && (
        <section className="surface cms-form-grid">
          <h2>Portada principal (Hero)</h2>
          <div className="two-col">
            <label>
              Nombre (línea 1)
              <input
                disabled={disabled}
                value={config.hero.firstName}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, firstName: e.target.value } })
                }
              />
            </label>
            <label>
              Apellido (línea 2)
              <input
                disabled={disabled}
                value={config.hero.lastName}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, lastName: e.target.value } })
                }
              />
            </label>
            <label>
              Monograma / Marca
              <input
                disabled={disabled}
                maxLength={16}
                value={config.hero.brandMark}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, brandMark: e.target.value } })
                }
              />
            </label>
            <label>
              Ubicación
              <input
                disabled={disabled}
                value={config.hero.location}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, location: e.target.value } })
                }
              />
            </label>
            <label>
              Estado / Disponibilidad
              <input
                disabled={disabled}
                value={config.hero.availability}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, availability: e.target.value } })
                }
              />
            </label>
            <label>
              Rol principal
              <input
                disabled={disabled}
                value={config.hero.role}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, role: e.target.value } })
                }
              />
            </label>
            <label>
              Especialidad
              <input
                disabled={disabled}
                value={config.hero.specialty}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, specialty: e.target.value } })
                }
              />
            </label>
            <label>
              Texto del sello giratorio
              <input
                disabled={disabled}
                value={config.hero.sealText}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, sealText: e.target.value } })
                }
              />
            </label>
          </div>

          <label>
            Descripción del Hero
            <textarea
              disabled={disabled}
              rows={3}
              value={config.hero.description}
              onChange={(e) =>
                onChange({ ...config, hero: { ...config.hero, description: e.target.value } })
              }
            />
          </label>

          <div className="two-col">
            <label>
              Texto botón principal
              <input
                disabled={disabled}
                value={config.hero.ctaLabel}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, ctaLabel: e.target.value } })
                }
              />
            </label>
            <label>
              Texto botón secundario
              <input
                disabled={disabled}
                value={config.hero.secondaryCtaLabel}
                onChange={(e) =>
                  onChange({
                    ...config,
                    hero: { ...config.hero, secondaryCtaLabel: e.target.value },
                  })
                }
              />
            </label>
          </div>

          <MediaPicker
            label="Foto principal del Hero (de tu biblioteca)"
            kind="image"
            value={config.hero.portraitMediaId}
            media={media}
            api={api}
            disabled={disabled}
            onChange={(portraitMediaId) =>
              onChange({ ...config, hero: { ...config.hero, portraitMediaId } })
            }
          />

          <label>
            Frases de la cinta animada (una por línea)
            <textarea
              disabled={disabled}
              rows={4}
              value={config.hero.ticker.join('\n')}
              onChange={(e) =>
                onChange({
                  ...config,
                  hero: {
                    ...config.hero,
                    ticker: e.target.value
                      .split('\n')
                      .map((v) => v.trim())
                      .filter(Boolean)
                      .slice(0, 10),
                  },
                })
              }
            />
          </label>
        </section>
      )}

      {tab === 'reels' && (
        <section className="surface cms-form-grid">
          <div className="section-heading">
            <div>
              <h2>Colaboraciones destacadas (Reels)</h2>
              <p>Aparecen justo debajo del Hero para mostrar tus mejores campañas.</p>
            </div>
            <button
              type="button"
              className="button secondary"
              disabled={disabled || config.featuredReels.items.length >= 6}
              onClick={() =>
                onChange({
                  ...config,
                  featuredReels: {
                    ...config.featuredReels,
                    items: [
                      ...config.featuredReels.items,
                      {
                        id: `feat-${Date.now()}`,
                        brand: 'Nueva marca',
                        title: 'Nombre de la campaña',
                        category: 'UGC',
                        highlight: 'Orgánico & Ads',
                        duration: '00:20',
                        videoMediaId: null,
                        posterMediaId: null,
                      },
                    ],
                  },
                })
              }
            >
              + Añadir reel destacado
            </button>
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              disabled={disabled}
              checked={config.featuredReels.enabled}
              onChange={(e) =>
                onChange({
                  ...config,
                  featuredReels: { ...config.featuredReels, enabled: e.target.checked },
                })
              }
            />
            Mostrar sección de Colaboraciones Destacadas
          </label>

          <div className="two-col">
            <label>
              Título línea 1
              <input
                disabled={disabled}
                value={config.featuredReels.titleLine1}
                onChange={(e) =>
                  onChange({
                    ...config,
                    featuredReels: { ...config.featuredReels, titleLine1: e.target.value },
                  })
                }
              />
            </label>
            <label>
              Título énfasis (cursiva)
              <input
                disabled={disabled}
                value={config.featuredReels.titleEmphasis}
                onChange={(e) =>
                  onChange({
                    ...config,
                    featuredReels: { ...config.featuredReels, titleEmphasis: e.target.value },
                  })
                }
              />
            </label>
          </div>

          {config.featuredReels.items.map((reel, idx) => (
            <div key={reel.id} className="repeater-card">
              <div className="repeater-head">
                <strong>Reel destacado #{idx + 1}</strong>
                <button
                  type="button"
                  className="text-button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...config,
                      featuredReels: {
                        ...config.featuredReels,
                        items: config.featuredReels.items.filter((x) => x.id !== reel.id),
                      },
                    })
                  }
                >
                  Eliminar
                </button>
              </div>
              <div className="two-col">
                <label>
                  Marca
                  <input
                    disabled={disabled}
                    value={reel.brand}
                    onChange={(e) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, brand: e.target.value };
                      onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                    }}
                  />
                </label>
                <label>
                  Título
                  <input
                    disabled={disabled}
                    value={reel.title}
                    onChange={(e) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, title: e.target.value };
                      onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                    }}
                  />
                </label>
                <label>
                  Categoría
                  <input
                    disabled={disabled}
                    value={reel.category}
                    onChange={(e) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, category: e.target.value };
                      onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                    }}
                  />
                </label>
                <label>
                  Duración
                  <input
                    disabled={disabled}
                    value={reel.duration}
                    onChange={(e) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, duration: e.target.value };
                      onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                    }}
                  />
                </label>
              </div>
              <label>
                Nota / Resultado destacado
                <input
                  disabled={disabled}
                  value={reel.highlight}
                  onChange={(e) => {
                    const items = [...config.featuredReels.items];
                    items[idx] = { ...reel, highlight: e.target.value };
                    onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                  }}
                />
              </label>
              <div className="two-col">
                <MediaPicker
                  label="Video (de tu biblioteca)"
                  kind="video"
                  value={reel.videoMediaId}
                  media={media}
                  api={api}
                  disabled={disabled}
                  onChange={(videoMediaId) => {
                    const items = [...config.featuredReels.items];
                    items[idx] = { ...reel, videoMediaId };
                    onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                  }}
                />
                <MediaPicker
                  label="Portada del video (opcional)"
                  kind="image"
                  value={reel.posterMediaId}
                  media={media}
                  api={api}
                  disabled={disabled}
                  onChange={(posterMediaId) => {
                    const items = [...config.featuredReels.items];
                    items[idx] = { ...reel, posterMediaId };
                    onChange({ ...config, featuredReels: { ...config.featuredReels, items } });
                  }}
                />
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === 'about' && (
        <section className="surface cms-form-grid">
          <h2>Sección «Sobre mí»</h2>
          <div className="two-col">
            <label>
              Título línea 1
              <input
                disabled={disabled}
                value={config.about.titleLine1}
                onChange={(e) =>
                  onChange({ ...config, about: { ...config.about, titleLine1: e.target.value } })
                }
              />
            </label>
            <label>
              Título énfasis (cursiva)
              <input
                disabled={disabled}
                value={config.about.titleEmphasis}
                onChange={(e) =>
                  onChange({
                    ...config,
                    about: { ...config.about, titleEmphasis: e.target.value },
                  })
                }
              />
            </label>
          </div>
          <label>
            Frase introductoria
            <input
              disabled={disabled}
              value={config.about.intro}
              onChange={(e) =>
                onChange({ ...config, about: { ...config.about, intro: e.target.value } })
              }
            />
          </label>
          <label>
            Párrafos de biografía (separados por una línea en blanco)
            <textarea
              disabled={disabled}
              rows={6}
              value={config.about.paragraphs.join('\n\n')}
              onChange={(e) =>
                onChange({
                  ...config,
                  about: {
                    ...config.about,
                    paragraphs: e.target.value
                      .split(/\n\s*\n/)
                      .map((v) => v.trim())
                      .filter(Boolean)
                      .slice(0, 6),
                  },
                })
              }
            />
          </label>
          <label>
            Puntos fuertes (uno por línea)
            <textarea
              disabled={disabled}
              rows={3}
              value={config.about.highlights.join('\n')}
              onChange={(e) =>
                onChange({
                  ...config,
                  about: {
                    ...config.about,
                    highlights: e.target.value
                      .split('\n')
                      .map((v) => v.trim())
                      .filter(Boolean)
                      .slice(0, 6),
                  },
                })
              }
            />
          </label>
          <div className="two-col">
            <MediaPicker
              label="Foto principal de «Sobre mí»"
              kind="image"
              value={config.about.imageMediaId}
              media={media}
              api={api}
              disabled={disabled}
              onChange={(imageMediaId) =>
                onChange({ ...config, about: { ...config.about, imageMediaId } })
              }
            />
            <MediaPicker
              label="Foto secundaria flotante"
              kind="image"
              value={config.about.accentImageMediaId}
              media={media}
              api={api}
              disabled={disabled}
              onChange={(accentImageMediaId) =>
                onChange({ ...config, about: { ...config.about, accentImageMediaId } })
              }
            />
          </div>
        </section>
      )}

      {tab === 'sections' && (
        <div className="cms-stack">
          <section className="surface cms-form-grid">
            <h2>Marcas colaboradoras</h2>
            <label>
              Encabezado
              <input
                disabled={disabled}
                value={config.brandsSection.eyebrow}
                onChange={(e) =>
                  onChange({
                    ...config,
                    brandsSection: { ...config.brandsSection, eyebrow: e.target.value },
                  })
                }
              />
            </label>
            <label>
              Lista de marcas (una por línea)
              <textarea
                disabled={disabled}
                rows={4}
                value={config.brandsSection.items.map((b) => b.name).join('\n')}
                onChange={(e) =>
                  onChange({
                    ...config,
                    brandsSection: {
                      ...config.brandsSection,
                      items: e.target.value
                        .split('\n')
                        .map((v) => v.trim())
                        .filter(Boolean)
                        .slice(0, 20)
                        .map((name) => ({ name })),
                    },
                  })
                }
              />
            </label>
          </section>

          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <h2>Servicios mostrados en el portafolio</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || config.servicesSection.items.length >= 10}
                onClick={() =>
                  onChange({
                    ...config,
                    servicesSection: {
                      ...config.servicesSection,
                      items: [
                        ...config.servicesSection.items,
                        { title: 'Nuevo servicio', description: 'Describe qué incluye.' },
                      ],
                    },
                  })
                }
              >
                + Añadir servicio
              </button>
            </div>
            {config.servicesSection.items.map((srv, idx) => (
              <div key={idx} className="repeater-card">
                <div className="repeater-head">
                  <strong>Servicio #{idx + 1}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...config,
                        servicesSection: {
                          ...config.servicesSection,
                          items: config.servicesSection.items.filter((_, i) => i !== idx),
                        },
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <label>
                  Título
                  <input
                    disabled={disabled}
                    value={srv.title}
                    onChange={(e) => {
                      const items = [...config.servicesSection.items];
                      items[idx] = { ...srv, title: e.target.value };
                      onChange({
                        ...config,
                        servicesSection: { ...config.servicesSection, items },
                      });
                    }}
                  />
                </label>
                <label>
                  Descripción
                  <textarea
                    disabled={disabled}
                    rows={2}
                    value={srv.description}
                    onChange={(e) => {
                      const items = [...config.servicesSection.items];
                      items[idx] = { ...srv, description: e.target.value };
                      onChange({
                        ...config,
                        servicesSection: { ...config.servicesSection, items },
                      });
                    }}
                  />
                </label>
              </div>
            ))}
          </section>

          <section className="surface cms-form-grid">
            <h2>Proceso de trabajo</h2>
            <label>
              Introducción
              <textarea
                disabled={disabled}
                rows={2}
                value={config.process.intro}
                onChange={(e) =>
                  onChange({ ...config, process: { ...config.process, intro: e.target.value } })
                }
              />
            </label>
            {config.process.steps.map((step, idx) => (
              <div key={idx} className="repeater-card">
                <div className="two-col">
                  <label>
                    Paso ({step.number}) — Título
                    <input
                      disabled={disabled}
                      value={step.title}
                      onChange={(e) => {
                        const steps = [...config.process.steps];
                        steps[idx] = { ...step, title: e.target.value };
                        onChange({ ...config, process: { ...config.process, steps } });
                      }}
                    />
                  </label>
                  <label>
                    Descripción
                    <input
                      disabled={disabled}
                      value={step.description}
                      onChange={(e) => {
                        const steps = [...config.process.steps];
                        steps[idx] = { ...step, description: e.target.value };
                        onChange({ ...config, process: { ...config.process, steps } });
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'social' && (
        <div className="cms-stack">
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <h2>Testimonios</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || config.testimonials.items.length >= 12}
                onClick={() =>
                  onChange({
                    ...config,
                    testimonials: {
                      ...config.testimonials,
                      items: [
                        ...config.testimonials.items,
                        {
                          id: `t-${Date.now()}`,
                          quote: 'Testimonio de la marca.',
                          author: 'Nombre',
                          role: 'Cargo',
                          brand: 'Marca',
                        },
                      ],
                    },
                  })
                }
              >
                + Añadir testimonio
              </button>
            </div>
            {config.testimonials.items.map((t, idx) => (
              <div key={t.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>Testimonio #{idx + 1}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...config,
                        testimonials: {
                          ...config.testimonials,
                          items: config.testimonials.items.filter((x) => x.id !== t.id),
                        },
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <label>
                  Cita
                  <textarea
                    disabled={disabled}
                    rows={2}
                    value={t.quote}
                    onChange={(e) => {
                      const items = [...config.testimonials.items];
                      items[idx] = { ...t, quote: e.target.value };
                      onChange({ ...config, testimonials: { ...config.testimonials, items } });
                    }}
                  />
                </label>
                <div className="three-col">
                  <label>
                    Autora / Autor
                    <input
                      disabled={disabled}
                      value={t.author}
                      onChange={(e) => {
                        const items = [...config.testimonials.items];
                        items[idx] = { ...t, author: e.target.value };
                        onChange({ ...config, testimonials: { ...config.testimonials, items } });
                      }}
                    />
                  </label>
                  <label>
                    Cargo
                    <input
                      disabled={disabled}
                      value={t.role}
                      onChange={(e) => {
                        const items = [...config.testimonials.items];
                        items[idx] = { ...t, role: e.target.value };
                        onChange({ ...config, testimonials: { ...config.testimonials, items } });
                      }}
                    />
                  </label>
                  <label>
                    Marca
                    <input
                      disabled={disabled}
                      value={t.brand}
                      onChange={(e) => {
                        const items = [...config.testimonials.items];
                        items[idx] = { ...t, brand: e.target.value };
                        onChange({ ...config, testimonials: { ...config.testimonials, items } });
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>

          <section className="surface cms-form-grid">
            <h2>Contacto y Redes Sociales</h2>
            <div className="two-col">
              <label>
                Correo de contacto
                <input
                  disabled={disabled}
                  value={config.contact.email}
                  onChange={(e) =>
                    onChange({ ...config, contact: { ...config.contact, email: e.target.value } })
                  }
                />
              </label>
              <label>
                Disponibilidad
                <input
                  disabled={disabled}
                  value={config.contact.availability}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      contact: { ...config.contact, availability: e.target.value },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Ubicación y envíos
              <input
                disabled={disabled}
                value={config.contact.location}
                onChange={(e) =>
                  onChange({
                    ...config,
                    contact: { ...config.contact, location: e.target.value },
                  })
                }
              />
            </label>

            <div className="section-heading">
              <h3>Redes sociales</h3>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || config.contact.socials.length >= 8}
                onClick={() =>
                  onChange({
                    ...config,
                    contact: {
                      ...config.contact,
                      socials: [
                        ...config.contact.socials,
                        { label: 'Instagram', handle: '@usuario', url: 'https://instagram.com' },
                      ],
                    },
                  })
                }
              >
                + Añadir red
              </button>
            </div>
            {config.contact.socials.map((s, idx) => (
              <div key={idx} className="repeater-card">
                <div className="three-col">
                  <label>
                    Red
                    <input
                      disabled={disabled}
                      value={s.label}
                      onChange={(e) => {
                        const socials = [...config.contact.socials];
                        socials[idx] = { ...s, label: e.target.value };
                        onChange({ ...config, contact: { ...config.contact, socials } });
                      }}
                    />
                  </label>
                  <label>
                    Usuario (@)
                    <input
                      disabled={disabled}
                      value={s.handle}
                      onChange={(e) => {
                        const socials = [...config.contact.socials];
                        socials[idx] = { ...s, handle: e.target.value };
                        onChange({ ...config, contact: { ...config.contact, socials } });
                      }}
                    />
                  </label>
                  <label>
                    URL (https://...)
                    <input
                      disabled={disabled}
                      value={s.url}
                      onChange={(e) => {
                        const socials = [...config.contact.socials];
                        socials[idx] = { ...s, url: e.target.value };
                        onChange({ ...config, contact: { ...config.contact, socials } });
                      }}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="text-button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...config,
                      contact: {
                        ...config.contact,
                        socials: config.contact.socials.filter((_, i) => i !== idx),
                      },
                    })
                  }
                >
                  Quitar red
                </button>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import {
  DEFAULT_SITE_CONFIG,
  normalizeSectionOrder,
  type PortfolioSectionId,
  type SiteConfig,
  type SocialIconId,
} from '@ugc/shared';
import { Icon } from '../icons';
import { MediaPreview } from '../media-preview';
import { statusLabels, type Category, type Overview, type Project } from '../cms-types';
import { MediaPicker } from './media-picker';

type BuilderBlock = 'hero' | 'scrollGuide' | PortfolioSectionId;

const SECTION_META: Record<
  PortfolioSectionId,
  { name: string; hint: string }
> = {
  ticker: { name: 'Cinta animada', hint: 'Frases en movimiento bajo el Hero' },
  featuredReels: { name: 'Reels destacados', hint: 'Tus mejores videos al inicio' },
  featuredPhotos: { name: 'Fotos destacadas', hint: 'Selección visual principal' },
  videos: { name: 'Videos UGC', hint: 'Catálogo de videos + filtros' },
  photography: { name: 'Fotografía UGC', hint: 'Galería de fotos + filtros' },
  brands: { name: 'Marcas', hint: 'Marcas con las que colaboras' },
  services: { name: 'Servicios', hint: 'Paquetes visibles en portafolio' },
  process: { name: 'Proceso', hint: 'Cómo trabajas paso a paso' },
  about: { name: 'Sobre mí', hint: 'Tu historia y retratos' },
  testimonials: { name: 'Testimonios', hint: 'Reseñas de clientes' },
  contact: { name: 'Contacto y redes', hint: 'Correo, ubicación y redes' },
};

export function PortfolioBuilder({
  config,
  data,
  api,
  writable,
  busy,
  onChange,
  onNewProject,
  onEditProject,
  onToggleProject,
  onDeleteProject,
  onSaveCategory,
  onDeleteCategory,
}: {
  config: SiteConfig;
  data: Overview;
  api: string;
  writable: boolean;
  busy: boolean;
  onChange: (next: SiteConfig) => void;
  onNewProject: (kind: 'video' | 'image') => void;
  onEditProject: (project: Project, kind: 'video' | 'image') => void;
  onToggleProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onSaveCategory: (name: string, visible: boolean, existing?: Category) => Promise<boolean>;
  onDeleteCategory: (cat: Category) => void;
}) {
  const [selected, setSelected] = useState<BuilderBlock>('hero');
  const [newCatName, setNewCatName] = useState('');
  const disabled = !writable || busy;

  const order = normalizeSectionOrder(config.sectionOrder);
  const featuredPhotos =
    config.featuredPhotos ?? DEFAULT_SITE_CONFIG.featuredPhotos!;
  const scrollGuide = config.scrollGuide ?? DEFAULT_SITE_CONFIG.scrollGuide!;
  const floatingFrames =
    config.hero.floatingFrames ?? DEFAULT_SITE_CONFIG.hero.floatingFrames!;

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    onChange({ ...config, sectionOrder: next });
  };

  const toggleSectionVisible = (id: PortfolioSectionId) => {
    const next = order.map((item) =>
      item.id === id ? { ...item, visible: !item.visible } : item
    );
    onChange({ ...config, sectionOrder: next });
  };

  const mediaById = new Map(data.media.map((m) => [m.id, m]));
  const videoProjects = data.projects.filter((p) => {
    const m = p.mediaId ? mediaById.get(p.mediaId) : undefined;
    return !m || m.kind === 'video';
  });
  const photoProjects = data.projects.filter((p) => {
    const m = p.mediaId ? mediaById.get(p.mediaId) : undefined;
    return m?.kind === 'image';
  });

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const ok = await onSaveCategory(trimmed, true);
    if (ok) setNewCatName('');
  }

  function renderProjectList(projects: Project[], kindLabel: string, kind: 'video' | 'image') {
    return (
      <div className="builder-projects-box">
        <div className="section-heading">
          <div>
            <h3>{kindLabel} publicados y borradores</h3>
            <p>Agrega, edita, publica u oculta piezas directamente en esta sección.</p>
          </div>
          {writable && (
            <button
              type="button"
              className="button primary"
              disabled={busy}
              onClick={() => onNewProject(kind)}
            >
              <Icon name="plus" size={16} />
              Agregar a {kindLabel}
            </button>
          )}
        </div>

        {projects.length ? (
          <div className="project-grid">
            {projects.map((p) => (
              <article className="project-card" key={p.id}>
                <div className="project-cover">
                  <MediaPreview
                    media={data.media.find(
                      (m) => m.id === (p.thumbnailId || p.mediaId)
                    )}
                    api={api}
                  />
                  <span className={`badge ${p.status}`}>{statusLabels[p.status]}</span>
                </div>
                <div className="project-card-body">
                  <span className="card-category">
                    {data.categories.find((c) => c.id === p.categoryId)?.name ??
                      'Sin etiqueta'}
                  </span>
                  <h3>{p.title}</h3>
                  <p>{p.description || 'Sin descripción.'}</p>
                  {writable && (
                    <div className="card-actions">
                      <button
                        type="button"
                        disabled={busy}
                        className="text-button"
                        onClick={() => onEditProject(p, kind)}
                      >
                        <Icon name="edit" size={14} /> Editar
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="text-button"
                        onClick={() => onToggleProject(p)}
                      >
                        {p.status === 'published' ? 'Ocultar' : 'Publicar'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="icon-button danger"
                        aria-label={`Eliminar ${p.title}`}
                        onClick={() => onDeleteProject(p)}
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state small">
            <h3>Aún no hay piezas aquí</h3>
            <p>Sube tus archivos en «Fotos y vídeos» o agrégalos directo al crear un proyecto.</p>
          </div>
        )}

        {/* Inline Categories / Tags manager */}
        <div className="builder-tags-box">
          <h4>Etiquetas / Categorías de filtro</h4>
          <div className="builder-tags-list">
            {data.categories.map((c) => (
              <span key={c.id} className="builder-tag-pill">
                {c.name}
                {writable && (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Eliminar etiqueta ${c.name}`}
                    onClick={() => onDeleteCategory(c)}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          {writable && (
            <form onSubmit={handleAddCategory} className="builder-tag-form">
              <input
                value={newCatName}
                disabled={busy}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nueva etiqueta (ej. Skincare, Beauty, Lifestyle…)"
                maxLength={100}
              />
              <button type="submit" className="button secondary" disabled={busy || !newCatName.trim()}>
                + Añadir etiqueta
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="builder-layout">
      {/* Left: Live page map (order + visibility) */}
      <aside className="surface builder-map" aria-label="Mapa de secciones del portafolio">
        <div className="builder-map-head">
          <span className="eyebrow">MAPA DE TU PÁGINA</span>
          <p className="muted">
            Elige una sección para editarla, cambia su orden con ↑/↓ o ocúltala.
          </p>
        </div>

        <div className="builder-map-group">
          <button
            type="button"
            className={`builder-map-item${selected === 'hero' ? ' is-active' : ''}`}
            onClick={() => setSelected('hero')}
          >
            <div>
              <strong>Portada (Hero)</strong>
              <small>Siempre al inicio</small>
            </div>
          </button>
          <button
            type="button"
            className={`builder-map-item${selected === 'scrollGuide' ? ' is-active' : ''}`}
            onClick={() => setSelected('scrollGuide')}
          >
            <div>
              <strong>Guía animada (Scroll)</strong>
              <small>Fotos animadas y notas</small>
            </div>
          </button>
        </div>

        <div className="builder-map-divider">SECCIONES EN ORDEN</div>

        <ul className="builder-order-list">
          {order.map((item, idx) => {
            const meta = SECTION_META[item.id];
            return (
              <li
                key={item.id}
                className={`builder-order-row${selected === item.id ? ' is-active' : ''}${
                  !item.visible ? ' is-hidden' : ''
                }`}
              >
                <button
                  type="button"
                  className="builder-order-select"
                  onClick={() => setSelected(item.id)}
                >
                  <strong>{meta.name}</strong>
                  <small>{item.visible ? meta.hint : 'Oculta en la página'}</small>
                </button>
                {writable && (
                  <div className="builder-order-controls">
                    <button
                      type="button"
                      disabled={disabled || idx === 0}
                      title="Subir sección"
                      aria-label={`Subir ${meta.name}`}
                      onClick={() => moveSection(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={disabled || idx === order.length - 1}
                      title="Bajar sección"
                      aria-label={`Bajar ${meta.name}`}
                      onClick={() => moveSection(idx, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      className={item.visible ? 'is-on' : ''}
                      title={item.visible ? 'Ocultar sección' : 'Mostrar sección'}
                      aria-label={`${item.visible ? 'Ocultar' : 'Mostrar'} ${meta.name}`}
                      onClick={() => toggleSectionVisible(item.id)}
                    >
                      {item.visible ? 'Visible' : 'Oculta'}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Right: Editor for the selected section */}
      <div className="builder-editor">
        {selected === 'hero' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO PORTADA</span>
                <h2>Portada principal (Hero)</h2>
                <p>Lo primero que ven las marcas al abrir tu portafolio.</p>
              </div>
            </div>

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
                Monograma / Logo texto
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
                Etiqueta de disponibilidad
                <input
                  disabled={disabled}
                  value={config.hero.availability}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      hero: { ...config.hero, availability: e.target.value },
                    })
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
              Descripción principal
              <textarea
                disabled={disabled}
                rows={3}
                value={config.hero.description}
                onChange={(e) =>
                  onChange({ ...config, hero: { ...config.hero, description: e.target.value } })
                }
              />
            </label>

            <div className="three-col">
              <label>
                Botón principal
                <input
                  disabled={disabled}
                  value={config.hero.ctaLabel}
                  onChange={(e) =>
                    onChange({ ...config, hero: { ...config.hero, ctaLabel: e.target.value } })
                  }
                />
              </label>
              <label>
                Botón secundario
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
              <label>
                Botón del menú superior
                <input
                  disabled={disabled}
                  value={config.hero.navCtaLabel ?? 'Hablemos'}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      hero: { ...config.hero, navCtaLabel: e.target.value },
                    })
                  }
                />
              </label>
            </div>

            <MediaPicker
              label="Foto principal de la portada (Hero)"
              kind="image"
              value={config.hero.portraitMediaId}
              media={data.media}
              api={api}
              disabled={disabled}
              onChange={(portraitMediaId) =>
                onChange({ ...config, hero: { ...config.hero, portraitMediaId } })
              }
            />

            <div className="section-heading">
              <h3>Tarjetas flotantes animadas del Hero</h3>
            </div>
            {floatingFrames.map((frame, idx) => (
              <div key={frame.id} className="repeater-card">
                <strong>Tarjeta flotante #{idx + 1}</strong>
                <div className="two-col">
                  <label>
                    Etiqueta
                    <input
                      disabled={disabled}
                      value={frame.tag}
                      onChange={(e) => {
                        const next = [...floatingFrames];
                        next[idx] = { ...frame, tag: e.target.value };
                        onChange({ ...config, hero: { ...config.hero, floatingFrames: next } });
                      }}
                    />
                  </label>
                  <label>
                    Duración / Dato
                    <input
                      disabled={disabled}
                      value={frame.duration}
                      onChange={(e) => {
                        const next = [...floatingFrames];
                        next[idx] = { ...frame, duration: e.target.value };
                        onChange({ ...config, hero: { ...config.hero, floatingFrames: next } });
                      }}
                    />
                  </label>
                </div>
                <div className="two-col">
                  <label>
                    Posición respecto a la foto principal
                    <select
                      disabled={disabled}
                      value={frame.layer ?? 'back'}
                      onChange={(e) => {
                        const next = [...floatingFrames];
                        next[idx] = {
                          ...frame,
                          layer: e.target.value === 'front' ? 'front' : 'back',
                        };
                        onChange({ ...config, hero: { ...config.hero, floatingFrames: next } });
                      }}
                    >
                      <option value="back">Detrás de la foto</option>
                      <option value="front">Al frente de la foto</option>
                    </select>
                  </label>
                  <label>
                    Visibilidad
                    <select
                      disabled={disabled}
                      value={frame.visible === false ? 'hidden' : 'visible'}
                      onChange={(e) => {
                        const next = [...floatingFrames];
                        next[idx] = {
                          ...frame,
                          visible: e.target.value !== 'hidden',
                        };
                        onChange({ ...config, hero: { ...config.hero, floatingFrames: next } });
                      }}
                    >
                      <option value="visible">Mostrar tarjeta</option>
                      <option value="hidden">Ocultar tarjeta</option>
                    </select>
                  </label>
                </div>
                <MediaPicker
                  label="Imagen de la tarjeta"
                  kind="image"
                  value={frame.imageMediaId}
                  media={data.media}
                  api={api}
                  disabled={disabled}
                  onChange={(imageMediaId) => {
                    const next = [...floatingFrames];
                    next[idx] = { ...frame, imageMediaId };
                    onChange({ ...config, hero: { ...config.hero, floatingFrames: next } });
                  }}
                />
              </div>
            ))}

            <div className="section-heading">
              <h3>Indicadores destacados del Hero</h3>
            </div>
            <div className="three-col">
              {config.hero.highlights.map((h, idx) => (
                <div key={idx} className="repeater-card">
                  <label>
                    Valor #{idx + 1}
                    <input
                      disabled={disabled}
                      value={h.value}
                      onChange={(e) => {
                        const highlights = [...config.hero.highlights];
                        highlights[idx] = { ...h, value: e.target.value };
                        onChange({ ...config, hero: { ...config.hero, highlights } });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta
                    <input
                      disabled={disabled}
                      value={h.label}
                      onChange={(e) => {
                        const highlights = [...config.hero.highlights];
                        highlights[idx] = { ...h, label: e.target.value };
                        onChange({ ...config, hero: { ...config.hero, highlights } });
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </section>
        )}

        {selected === 'scrollGuide' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO GUÍA ANIMADA</span>
                <h2>Imágenes animadas al hacer scroll</h2>
                <p>
                  Elige las 3 fotos recortadas (PNG/WebP con fondo transparente) que van cambiando
                  mientras el visitante recorre tu portafolio, o desactívala si prefieres no mostrarla.
                </p>
              </div>
              <button
                type="button"
                className={config.theme.animations.scrollGuide ? 'button secondary' : 'button primary'}
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...config,
                    theme: {
                      ...config.theme,
                      animations: {
                        ...config.theme.animations,
                        scrollGuide: !config.theme.animations.scrollGuide,
                      },
                    },
                  })
                }
              >
                {config.theme.animations.scrollGuide
                  ? 'Desactivar guía animada'
                  : 'Activar guía animada'}
              </button>
            </div>
            {!config.theme.animations.scrollGuide && (
              <p className="notice info">
                La guía animada está <strong>desactivada</strong>. No aparecerá en tu portafolio público hasta que vuelvas a activarla y guardes cambios.
              </p>
            )}

            <div className="three-col">
              <MediaPicker
                label="Pose 1 (Principal / Cámara)"
                kind="image"
                value={scrollGuide.poses.cameraMediaId}
                media={data.media}
                api={api}
                disabled={disabled}
                onChange={(cameraMediaId) =>
                  onChange({
                    ...config,
                    scrollGuide: {
                      ...scrollGuide,
                      poses: { ...scrollGuide.poses, cameraMediaId },
                    },
                  })
                }
              />
              <MediaPicker
                label="Pose 2 (Destacados / Servicios)"
                kind="image"
                value={scrollGuide.poses.beautyMediaId}
                media={data.media}
                api={api}
                disabled={disabled}
                onChange={(beautyMediaId) =>
                  onChange({
                    ...config,
                    scrollGuide: {
                      ...scrollGuide,
                      poses: { ...scrollGuide.poses, beautyMediaId },
                    },
                  })
                }
              />
              <MediaPicker
                label="Pose 3 (Fotografía / Testimonios)"
                kind="image"
                value={scrollGuide.poses.lifestyleMediaId}
                media={data.media}
                api={api}
                disabled={disabled}
                onChange={(lifestyleMediaId) =>
                  onChange({
                    ...config,
                    scrollGuide: {
                      ...scrollGuide,
                      poses: { ...scrollGuide.poses, lifestyleMediaId },
                    },
                  })
                }
              />
            </div>

            <div className="section-heading">
              <h3>Burbujas de texto al presentar cada sección</h3>
            </div>
            <div className="two-col">
              {(
                [
                  ['featuredReels', 'Reels destacados'],
                  ['featuredPhotos', 'Fotos destacadas'],
                  ['videos', 'Videos UGC'],
                  ['photography', 'Fotografía UGC'],
                  ['services', 'Servicios'],
                  ['process', 'Proceso'],
                  ['testimonials', 'Testimonios'],
                  ['contact', 'Contacto'],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  Nota en {label}
                  <input
                    disabled={disabled}
                    value={scrollGuide.notes?.[key] ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        scrollGuide: {
                          ...scrollGuide,
                          notes: { ...(scrollGuide.notes ?? {}), [key]: e.target.value },
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        {selected === 'ticker' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO CINTA ANIMADA</span>
            <h2>Frases de la cinta (Ticker)</h2>
            <label>
              Una frase por línea
              <textarea
                disabled={disabled}
                rows={6}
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

        {selected === 'featuredReels' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO REELS DESTACADOS</span>
                <h2>Colaboraciones destacadas (Video)</h2>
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
                          title: 'Campaña destacada',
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
                + Añadir reel
              </button>
            </div>

            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.featuredReels.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredReels: { ...config.featuredReels, eyebrow: e.target.value },
                    })
                  }
                />
              </label>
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
                Título énfasis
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

            <div className="two-col">
              <label>
                Descripción
                <textarea
                  disabled={disabled}
                  rows={2}
                  value={config.featuredReels.description}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredReels: { ...config.featuredReels, description: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Texto del botón / enlace
                <input
                  disabled={disabled}
                  value={config.featuredReels.ctaLabel ?? 'Explorar todos los videos'}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredReels: { ...config.featuredReels, ctaLabel: e.target.value },
                    })
                  }
                />
              </label>
            </div>

            {config.featuredReels.items.map((reel, idx) => (
              <div key={reel.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>Reel #{idx + 1} · {reel.brand}</strong>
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
                        onChange({
                          ...config,
                          featuredReels: { ...config.featuredReels, items },
                        });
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
                        onChange({
                          ...config,
                          featuredReels: { ...config.featuredReels, items },
                        });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta / Categoría
                    <input
                      disabled={disabled}
                      value={reel.category}
                      onChange={(e) => {
                        const items = [...config.featuredReels.items];
                        items[idx] = { ...reel, category: e.target.value };
                        onChange({
                          ...config,
                          featuredReels: { ...config.featuredReels, items },
                        });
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
                        onChange({
                          ...config,
                          featuredReels: { ...config.featuredReels, items },
                        });
                      }}
                    />
                  </label>
                </div>
                <label>
                  Nota / Resultado
                  <input
                    disabled={disabled}
                    value={reel.highlight}
                    onChange={(e) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, highlight: e.target.value };
                      onChange({
                        ...config,
                        featuredReels: { ...config.featuredReels, items },
                      });
                    }}
                  />
                </label>
                <div className="two-col">
                  <MediaPicker
                    label="Video (de tu biblioteca)"
                    kind="video"
                    value={reel.videoMediaId}
                    media={data.media}
                    api={api}
                    disabled={disabled}
                    onChange={(videoMediaId) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, videoMediaId };
                      onChange({
                        ...config,
                        featuredReels: { ...config.featuredReels, items },
                      });
                    }}
                  />
                  <MediaPicker
                    label="Portada del video"
                    kind="image"
                    value={reel.posterMediaId}
                    media={data.media}
                    api={api}
                    disabled={disabled}
                    onChange={(posterMediaId) => {
                      const items = [...config.featuredReels.items];
                      items[idx] = { ...reel, posterMediaId };
                      onChange({
                        ...config,
                        featuredReels: { ...config.featuredReels, items },
                      });
                    }}
                  />
                </div>
              </div>
            ))}
          </section>
        )}

        {selected === 'featuredPhotos' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO FOTOS DESTACADAS</span>
                <h2>Colaboraciones destacadas (Fotografía)</h2>
                <p>Igual que Reels destacados, pero dedicada exclusivamente a tus mejores fotos.</p>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || featuredPhotos.items.length >= 6}
                onClick={() =>
                  onChange({
                    ...config,
                    featuredPhotos: {
                      ...featuredPhotos,
                      items: [
                        ...featuredPhotos.items,
                        {
                          id: `fphoto-${Date.now()}`,
                          brand: 'Nueva marca',
                          title: 'Serie editorial',
                          category: 'Fotografía',
                          highlight: 'Luz natural · Producto',
                          imageMediaId: null,
                        },
                      ],
                    },
                  })
                }
              >
                + Añadir foto destacada
              </button>
            </div>

            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={featuredPhotos.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredPhotos: { ...featuredPhotos, eyebrow: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={featuredPhotos.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredPhotos: { ...featuredPhotos, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={featuredPhotos.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredPhotos: { ...featuredPhotos, titleEmphasis: e.target.value },
                    })
                  }
                />
              </label>
            </div>

            <div className="two-col">
              <label>
                Descripción
                <textarea
                  disabled={disabled}
                  rows={2}
                  value={featuredPhotos.description}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredPhotos: { ...featuredPhotos, description: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Texto del botón / enlace
                <input
                  disabled={disabled}
                  value={featuredPhotos.ctaLabel ?? 'Explorar toda la fotografía'}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      featuredPhotos: { ...featuredPhotos, ctaLabel: e.target.value },
                    })
                  }
                />
              </label>
            </div>

            {featuredPhotos.items.map((photo, idx) => (
              <div key={photo.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>Foto destacada #{idx + 1} · {photo.brand}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...config,
                        featuredPhotos: {
                          ...featuredPhotos,
                          items: featuredPhotos.items.filter((x) => x.id !== photo.id),
                        },
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <div className="three-col">
                  <label>
                    Marca
                    <input
                      disabled={disabled}
                      value={photo.brand}
                      onChange={(e) => {
                        const items = [...featuredPhotos.items];
                        items[idx] = { ...photo, brand: e.target.value };
                        onChange({ ...config, featuredPhotos: { ...featuredPhotos, items } });
                      }}
                    />
                  </label>
                  <label>
                    Título
                    <input
                      disabled={disabled}
                      value={photo.title}
                      onChange={(e) => {
                        const items = [...featuredPhotos.items];
                        items[idx] = { ...photo, title: e.target.value };
                        onChange({ ...config, featuredPhotos: { ...featuredPhotos, items } });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta / Categoría
                    <input
                      disabled={disabled}
                      value={photo.category}
                      onChange={(e) => {
                        const items = [...featuredPhotos.items];
                        items[idx] = { ...photo, category: e.target.value };
                        onChange({ ...config, featuredPhotos: { ...featuredPhotos, items } });
                      }}
                    />
                  </label>
                </div>
                <label>
                  Nota / Contexto
                  <input
                    disabled={disabled}
                    value={photo.highlight}
                    onChange={(e) => {
                      const items = [...featuredPhotos.items];
                      items[idx] = { ...photo, highlight: e.target.value };
                      onChange({ ...config, featuredPhotos: { ...featuredPhotos, items } });
                    }}
                  />
                </label>
                <MediaPicker
                  label="Imagen (de tu biblioteca)"
                  kind="image"
                  value={photo.imageMediaId}
                  media={data.media}
                  api={api}
                  disabled={disabled}
                  onChange={(imageMediaId) => {
                    const items = [...featuredPhotos.items];
                    items[idx] = { ...photo, imageMediaId };
                    onChange({ ...config, featuredPhotos: { ...featuredPhotos, items } });
                  }}
                />
              </div>
            ))}
          </section>
        )}

        {selected === 'videos' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO SECCIÓN VIDEOS UGC</span>
            <h2>Textos y proyectos de Videos UGC</h2>
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.portfolioSection.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      portfolioSection: { ...config.portfolioSection, eyebrow: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={config.portfolioSection.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      portfolioSection: {
                        ...config.portfolioSection,
                        titleLine1: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={config.portfolioSection.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      portfolioSection: {
                        ...config.portfolioSection,
                        titleEmphasis: e.target.value,
                      },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Descripción de la sección
              <textarea
                disabled={disabled}
                rows={2}
                value={config.portfolioSection.description}
                onChange={(e) =>
                  onChange({
                    ...config,
                    portfolioSection: {
                      ...config.portfolioSection,
                      description: e.target.value,
                    },
                  })
                }
              />
            </label>
            {renderProjectList(videoProjects, 'Videos UGC', 'video')}
          </section>
        )}

        {selected === 'photography' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO SECCIÓN FOTOGRAFÍA UGC</span>
            <h2>Textos y proyectos de Fotografía UGC</h2>
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.photographySection.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      photographySection: {
                        ...config.photographySection,
                        eyebrow: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={config.photographySection.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      photographySection: {
                        ...config.photographySection,
                        titleLine1: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={config.photographySection.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      photographySection: {
                        ...config.photographySection,
                        titleEmphasis: e.target.value,
                      },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Descripción de la sección
              <textarea
                disabled={disabled}
                rows={2}
                value={config.photographySection.description}
                onChange={(e) =>
                  onChange({
                    ...config,
                    photographySection: {
                      ...config.photographySection,
                      description: e.target.value,
                    },
                  })
                }
              />
            </label>
            {renderProjectList(photoProjects, 'Fotografía UGC', 'image')}
          </section>
        )}

        {selected === 'brands' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO MARCAS</span>
                <h2>Marcas colaboradoras (Carrusel)</h2>
                <p>Agrega el nombre y opcionalmente el logo de cada marca; se muestran en un carrusel animado.</p>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || config.brandsSection.items.length >= 20}
                onClick={() =>
                  onChange({
                    ...config,
                    brandsSection: {
                      ...config.brandsSection,
                      items: [
                        ...config.brandsSection.items,
                        { name: 'Nueva marca', logoMediaId: null },
                      ],
                    },
                  })
                }
              >
                + Añadir marca
              </button>
            </div>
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
            {config.brandsSection.items.map((brand, idx) => (
              <div key={idx} className="repeater-card">
                <div className="repeater-head">
                  <strong>Marca #{idx + 1} · {brand.name || 'Sin nombre'}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...config,
                        brandsSection: {
                          ...config.brandsSection,
                          items: config.brandsSection.items.filter((_, i) => i !== idx),
                        },
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <div className="two-col">
                  <label>
                    Nombre de la marca
                    <input
                      disabled={disabled}
                      value={brand.name}
                      onChange={(e) => {
                        const items = [...config.brandsSection.items];
                        items[idx] = { ...brand, name: e.target.value };
                        onChange({
                          ...config,
                          brandsSection: { ...config.brandsSection, items },
                        });
                      }}
                    />
                  </label>
                  <MediaPicker
                    label="Logo de la marca (opcional)"
                    kind="image"
                    value={brand.logoMediaId}
                    media={data.media}
                    api={api}
                    disabled={disabled}
                    onChange={(logoMediaId) => {
                      const items = [...config.brandsSection.items];
                      items[idx] = { ...brand, logoMediaId };
                      onChange({
                        ...config,
                        brandsSection: { ...config.brandsSection, items },
                      });
                    }}
                  />
                </div>
              </div>
            ))}
          </section>
        )}

        {selected === 'services' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO SERVICIOS</span>
                <h2>Servicios visibles en el portafolio</h2>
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
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.servicesSection.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      servicesSection: { ...config.servicesSection, eyebrow: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Texto del botón en cada servicio
                <input
                  disabled={disabled}
                  value={config.servicesSection.ctaLabel ?? 'Cotizar paquete'}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      servicesSection: { ...config.servicesSection, ctaLabel: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={config.servicesSection.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      servicesSection: { ...config.servicesSection, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={config.servicesSection.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      servicesSection: {
                        ...config.servicesSection,
                        titleEmphasis: e.target.value,
                      },
                    })
                  }
                />
              </label>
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
        )}

        {selected === 'process' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO PROCESO</span>
            <h2>Proceso de trabajo</h2>
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.process.eyebrow}
                  onChange={(e) =>
                    onChange({ ...config, process: { ...config.process, eyebrow: e.target.value } })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={config.process.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      process: { ...config.process, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={config.process.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      process: { ...config.process, titleEmphasis: e.target.value },
                    })
                  }
                />
              </label>
            </div>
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
                    Paso {step.number} — Título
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
        )}

        {selected === 'about' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO SOBRE MÍ</span>
            <h2>Sección «Sobre mí»</h2>
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.about.eyebrow}
                  onChange={(e) =>
                    onChange({ ...config, about: { ...config.about, eyebrow: e.target.value } })
                  }
                />
              </label>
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
                Título énfasis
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
              Intro
              <input
                disabled={disabled}
                value={config.about.intro}
                onChange={(e) =>
                  onChange({ ...config, about: { ...config.about, intro: e.target.value } })
                }
              />
            </label>
            <label>
              Párrafos (separados por línea en blanco)
              <textarea
                disabled={disabled}
                rows={5}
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
            <label>
              Texto del botón inferior (Sobre mí)
              <input
                disabled={disabled}
                value={config.about.ctaLabel}
                onChange={(e) =>
                  onChange({ ...config, about: { ...config.about, ctaLabel: e.target.value } })
                }
                placeholder="Ej. Hagamos una historia juntas"
              />
            </label>
            <div className="two-col">
              <MediaPicker
                label="Foto principal de «Sobre mí»"
                kind="image"
                value={config.about.imageMediaId}
                media={data.media}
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
                media={data.media}
                api={api}
                disabled={disabled}
                onChange={(accentImageMediaId) =>
                  onChange({ ...config, about: { ...config.about, accentImageMediaId } })
                }
              />
            </div>
          </section>
        )}

        {selected === 'testimonials' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO TESTIMONIOS</span>
                <h2>Voces de marcas</h2>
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
                          quote: 'Testimonio de cliente.',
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
        )}

        {selected === 'contact' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO CONTACTO Y REDES</span>
            <h2>Contacto y redes sociales</h2>
            <div className="three-col">
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={config.contact.eyebrow}
                  onChange={(e) =>
                    onChange({ ...config, contact: { ...config.contact, eyebrow: e.target.value } })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={config.contact.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      contact: { ...config.contact, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={config.contact.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      contact: { ...config.contact, titleEmphasis: e.target.value },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Descripción
              <textarea
                disabled={disabled}
                rows={2}
                value={config.contact.description}
                onChange={(e) =>
                  onChange({
                    ...config,
                    contact: { ...config.contact, description: e.target.value },
                  })
                }
              />
            </label>
            <div className="two-col">
              <label>
                Correo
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
                  onChange({ ...config, contact: { ...config.contact, location: e.target.value } })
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
                        { label: 'Instagram', handle: '@usuario', url: 'https://instagram.com', icon: 'instagram' },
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
                <div className="two-col">
                  <label>
                    Icono de la red
                    <select
                      disabled={disabled}
                      value={s.icon ?? 'instagram'}
                      onChange={(e) => {
                        const socials = [...config.contact.socials];
                        socials[idx] = { ...s, icon: e.target.value as SocialIconId };
                        onChange({ ...config, contact: { ...config.contact, socials } });
                      }}
                    >
                      <option value="instagram">Instagram</option>
                      <option value="tiktok">TikTok</option>
                      <option value="pinterest">Pinterest</option>
                      <option value="youtube">YouTube</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="x">X / Twitter</option>
                      <option value="web">Sitio web / Enlace</option>
                    </select>
                  </label>
                  <label>
                    Nombre visible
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
                    URL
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
        )}
      </div>
    </div>
  );
}

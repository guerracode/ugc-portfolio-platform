'use client';

import { useState } from 'react';
import {
  normalizeTarifarioSectionOrder,
  type SiteTarifario,
  type TarifarioSectionId,
} from '@ugc/shared';

type TarifarioBlock = 'cover' | TarifarioSectionId;

const SECTION_META: Record<TarifarioSectionId, { name: string; hint: string }> = {
  about: { name: 'Quién está detrás', hint: 'Tu historia y nota personal' },
  packages: { name: 'Videos y paquetes', hint: 'Individual, x3, x5, x10' },
  extras: { name: 'Extras y derechos', hint: 'Hooks, pauta y licencias' },
  monthlyPlans: { name: 'Planes mensuales', hint: 'Starter, Pro, Premium' },
  clientMessages: { name: 'Mensajes de clientes', hint: 'Reseñas y aprobaciones' },
  cta: { name: 'Cierre y cotización', hint: 'Correo y notas comerciales' },
};

export function TarifarioEditor({
  tarifario,
  disabled,
  onChange,
}: {
  tarifario: SiteTarifario;
  disabled?: boolean;
  onChange: (next: SiteTarifario) => void;
}) {
  const [selected, setSelected] = useState<TarifarioBlock>('cover');
  const order = normalizeTarifarioSectionOrder(tarifario.sectionOrder);

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    onChange({ ...tarifario, sectionOrder: next });
  };

  const toggleVisible = (id: TarifarioSectionId) => {
    const next = order.map((item) =>
      item.id === id ? { ...item, visible: !item.visible } : item
    );
    onChange({ ...tarifario, sectionOrder: next });
  };

  return (
    <div className="builder-layout">
      {/* Left: Visual Map of /tarifario */}
      <aside className="surface builder-map" aria-label="Mapa de secciones del tarifario">
        <div className="builder-map-head">
          <span className="eyebrow">MAPA DE TU TARIFARIO</span>
          <p className="muted">
            Organiza, oculta y edita cada bloque de tu ruta privada <code>/tarifario</code>.
          </p>
        </div>

        <label className="visibility-switch" style={{ padding: 13 }}>
          <input
            type="checkbox"
            disabled={disabled}
            checked={tarifario.enabled}
            onChange={(e) => onChange({ ...tarifario, enabled: e.target.checked })}
          />
          <span>
            <strong>Ruta /tarifario activa</strong>
            <small>Solo accesible por enlace directo.</small>
          </span>
        </label>

        <div className="builder-map-group">
          <button
            type="button"
            className={`builder-map-item${selected === 'cover' ? ' is-active' : ''}`}
            onClick={() => setSelected('cover')}
          >
            <div>
              <strong>Portada y métricas</strong>
              <small>Siempre al inicio</small>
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
                  <small>{item.visible ? meta.hint : 'Oculta en /tarifario'}</small>
                </button>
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
                    onClick={() => toggleVisible(item.id)}
                  >
                    {item.visible ? 'Visible' : 'Oculta'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Right: Section editor */}
      <div className="builder-editor">
        {selected === 'cover' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO PORTADA DEL TARIFARIO</span>
            <h2>Portada y métricas principales</h2>
            <div className="two-col">
              <label>
                Año / Edición
                <input
                  disabled={disabled}
                  value={tarifario.year}
                  onChange={(e) => onChange({ ...tarifario, year: e.target.value })}
                />
              </label>
              <label>
                Etiqueta superior
                <input
                  disabled={disabled}
                  value={tarifario.eyebrow}
                  onChange={(e) => onChange({ ...tarifario, eyebrow: e.target.value })}
                />
              </label>
              <label>
                Rol
                <input
                  disabled={disabled}
                  value={tarifario.role}
                  onChange={(e) => onChange({ ...tarifario, role: e.target.value })}
                />
              </label>
              <label>
                Subtítulo
                <input
                  disabled={disabled}
                  value={tarifario.subtitle}
                  onChange={(e) => onChange({ ...tarifario, subtitle: e.target.value })}
                />
              </label>
            </div>
            <label>
              Titular comercial
              <input
                disabled={disabled}
                value={tarifario.headline}
                onChange={(e) => onChange({ ...tarifario, headline: e.target.value })}
              />
            </label>
            <label>
              Subtitular (cursiva)
              <input
                disabled={disabled}
                value={tarifario.subheadline}
                onChange={(e) => onChange({ ...tarifario, subheadline: e.target.value })}
              />
            </label>
            <div className="section-heading">
              <h3>Métricas destacadas</h3>
            </div>
            <div className="three-col">
              {tarifario.metrics.map((m, idx) => (
                <div key={idx} className="repeater-card">
                  <label>
                    Valor #{idx + 1}
                    <input
                      disabled={disabled}
                      value={m.value}
                      onChange={(e) => {
                        const metrics = [...tarifario.metrics];
                        metrics[idx] = { ...m, value: e.target.value };
                        onChange({ ...tarifario, metrics });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta
                    <input
                      disabled={disabled}
                      value={m.label}
                      onChange={(e) => {
                        const metrics = [...tarifario.metrics];
                        metrics[idx] = { ...m, label: e.target.value };
                        onChange({ ...tarifario, metrics });
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </section>
        )}

        {selected === 'about' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO QUIÉN ESTÁ DETRÁS</span>
            <h2>Presentación profesional</h2>
            <div className="three-col">
              <label>
                Etiqueta
                <input
                  disabled={disabled}
                  value={tarifario.about.eyebrow}
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      about: { ...tarifario.about, eyebrow: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={tarifario.about.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      about: { ...tarifario.about, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={tarifario.about.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      about: { ...tarifario.about, titleEmphasis: e.target.value },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Párrafos (separados por una línea en blanco)
              <textarea
                disabled={disabled}
                rows={6}
                value={tarifario.about.paragraphs.join('\n\n')}
                onChange={(e) =>
                  onChange({
                    ...tarifario,
                    about: {
                      ...tarifario.about,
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
              Nota personal final
              <input
                disabled={disabled}
                value={tarifario.about.personalNote}
                onChange={(e) =>
                  onChange({
                    ...tarifario,
                    about: { ...tarifario.about, personalNote: e.target.value },
                  })
                }
              />
            </label>
          </section>
        )}

        {selected === 'packages' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO PAQUETES</span>
                <h2>Videos individuales y paquetes</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || tarifario.packages.length >= 8}
                onClick={() =>
                  onChange({
                    ...tarifario,
                    packages: [
                      ...tarifario.packages,
                      {
                        id: `pkg-${Date.now()}`,
                        tier: 'package',
                        name: 'Nuevo paquete',
                        subtitle: 'Descripción corta',
                        priceMxn: 2500,
                        deliverables: ['1 guion personalizado', 'Edición vertical'],
                      },
                    ],
                  })
                }
              >
                + Añadir paquete
              </button>
            </div>

            {tarifario.packages.map((pkg, idx) => (
              <div key={pkg.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>{pkg.name || `Paquete #${idx + 1}`}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...tarifario,
                        packages: tarifario.packages.filter((p) => p.id !== pkg.id),
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <div className="three-col">
                  <label>
                    Nombre
                    <input
                      disabled={disabled}
                      value={pkg.name}
                      onChange={(e) => {
                        const packages = [...tarifario.packages];
                        packages[idx] = { ...pkg, name: e.target.value };
                        onChange({ ...tarifario, packages });
                      }}
                    />
                  </label>
                  <label>
                    Precio (MXN)
                    <input
                      type="number"
                      min={0}
                      disabled={disabled}
                      value={pkg.priceMxn}
                      onChange={(e) => {
                        const packages = [...tarifario.packages];
                        packages[idx] = { ...pkg, priceMxn: Number(e.target.value) || 0 };
                        onChange({ ...tarifario, packages });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta / Ahorro
                    <input
                      disabled={disabled}
                      value={pkg.badge ?? ''}
                      onChange={(e) => {
                        const packages = [...tarifario.packages];
                        packages[idx] = { ...pkg, badge: e.target.value || undefined };
                        onChange({ ...tarifario, packages });
                      }}
                    />
                  </label>
                </div>
                <label>
                  Subtítulo
                  <input
                    disabled={disabled}
                    value={pkg.subtitle}
                    onChange={(e) => {
                      const packages = [...tarifario.packages];
                      packages[idx] = { ...pkg, subtitle: e.target.value };
                      onChange({ ...tarifario, packages });
                    }}
                  />
                </label>
                <label>
                  Entregables (uno por línea)
                  <textarea
                    disabled={disabled}
                    rows={4}
                    value={pkg.deliverables.join('\n')}
                    onChange={(e) => {
                      const packages = [...tarifario.packages];
                      packages[idx] = {
                        ...pkg,
                        deliverables: e.target.value
                          .split('\n')
                          .map((v) => v.trim())
                          .filter(Boolean)
                          .slice(0, 12),
                      };
                      onChange({ ...tarifario, packages });
                    }}
                  />
                </label>
              </div>
            ))}
          </section>
        )}

        {selected === 'extras' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO EXTRAS</span>
                <h2>Extras y derechos de uso</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || tarifario.extras.length >= 12}
                onClick={() =>
                  onChange({
                    ...tarifario,
                    extras: [
                      ...tarifario.extras,
                      {
                        id: `extra-${Date.now()}`,
                        name: 'Nuevo extra',
                        description: 'Describe el beneficio.',
                        priceMxn: 500,
                      },
                    ],
                  })
                }
              >
                + Añadir extra
              </button>
            </div>
            {tarifario.extras.map((ex, idx) => (
              <div key={ex.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>{ex.name}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...tarifario,
                        extras: tarifario.extras.filter((x) => x.id !== ex.id),
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <div className="two-col">
                  <label>
                    Nombre
                    <input
                      disabled={disabled}
                      value={ex.name}
                      onChange={(e) => {
                        const extras = [...tarifario.extras];
                        extras[idx] = { ...ex, name: e.target.value };
                        onChange({ ...tarifario, extras });
                      }}
                    />
                  </label>
                  <label>
                    Precio (MXN)
                    <input
                      type="number"
                      min={0}
                      disabled={disabled}
                      value={ex.priceMxn}
                      onChange={(e) => {
                        const extras = [...tarifario.extras];
                        extras[idx] = { ...ex, priceMxn: Number(e.target.value) || 0 };
                        onChange({ ...tarifario, extras });
                      }}
                    />
                  </label>
                </div>
                <label>
                  Descripción
                  <input
                    disabled={disabled}
                    value={ex.description}
                    onChange={(e) => {
                      const extras = [...tarifario.extras];
                      extras[idx] = { ...ex, description: e.target.value };
                      onChange({ ...tarifario, extras });
                    }}
                  />
                </label>
              </div>
            ))}
          </section>
        )}

        {selected === 'monthlyPlans' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO PLANES MENSUALES</span>
                <h2>Planes mensuales UGC</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || tarifario.monthlyPlans.length >= 6}
                onClick={() =>
                  onChange({
                    ...tarifario,
                    monthlyPlans: [
                      ...tarifario.monthlyPlans,
                      {
                        id: `plan-${Date.now()}`,
                        tier: 'monthly',
                        badge: 'Nuevo plan',
                        name: 'Plan Mensual',
                        subtitle: '4 videos UGC al mes',
                        priceMxn: 8500,
                        deliverables: ['1 video por semana', 'Subtítulos incluidos'],
                      },
                    ],
                  })
                }
              >
                + Añadir plan mensual
              </button>
            </div>
            {tarifario.monthlyPlans.map((plan, idx) => (
              <div key={plan.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>{plan.name}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...tarifario,
                        monthlyPlans: tarifario.monthlyPlans.filter((p) => p.id !== plan.id),
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <div className="three-col">
                  <label>
                    Nombre
                    <input
                      disabled={disabled}
                      value={plan.name}
                      onChange={(e) => {
                        const monthlyPlans = [...tarifario.monthlyPlans];
                        monthlyPlans[idx] = { ...plan, name: e.target.value };
                        onChange({ ...tarifario, monthlyPlans });
                      }}
                    />
                  </label>
                  <label>
                    Precio mensual (MXN)
                    <input
                      type="number"
                      min={0}
                      disabled={disabled}
                      value={plan.priceMxn}
                      onChange={(e) => {
                        const monthlyPlans = [...tarifario.monthlyPlans];
                        monthlyPlans[idx] = { ...plan, priceMxn: Number(e.target.value) || 0 };
                        onChange({ ...tarifario, monthlyPlans });
                      }}
                    />
                  </label>
                  <label>
                    Etiqueta
                    <input
                      disabled={disabled}
                      value={plan.badge ?? ''}
                      onChange={(e) => {
                        const monthlyPlans = [...tarifario.monthlyPlans];
                        monthlyPlans[idx] = { ...plan, badge: e.target.value || undefined };
                        onChange({ ...tarifario, monthlyPlans });
                      }}
                    />
                  </label>
                </div>
                <div className="two-col">
                  <label>
                    Subtítulo (ej. 12 videos UGC al mes)
                    <input
                      disabled={disabled}
                      value={plan.subtitle}
                      onChange={(e) => {
                        const monthlyPlans = [...tarifario.monthlyPlans];
                        monthlyPlans[idx] = { ...plan, subtitle: e.target.value };
                        onChange({ ...tarifario, monthlyPlans });
                      }}
                    />
                  </label>
                  <label>
                    Ahorro / Precio por video
                    <input
                      disabled={disabled}
                      value={plan.savingsLabel ?? ''}
                      onChange={(e) => {
                        const monthlyPlans = [...tarifario.monthlyPlans];
                        monthlyPlans[idx] = {
                          ...plan,
                          savingsLabel: e.target.value || undefined,
                        };
                        onChange({ ...tarifario, monthlyPlans });
                      }}
                    />
                  </label>
                </div>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={!!plan.featured}
                    onChange={(e) => {
                      const monthlyPlans = [...tarifario.monthlyPlans];
                      monthlyPlans[idx] = { ...plan, featured: e.target.checked };
                      onChange({ ...tarifario, monthlyPlans });
                    }}
                  />
                  Destacar este plan como el más contratado
                </label>
                <label>
                  Entregables (uno por línea)
                  <textarea
                    disabled={disabled}
                    rows={4}
                    value={plan.deliverables.join('\n')}
                    onChange={(e) => {
                      const monthlyPlans = [...tarifario.monthlyPlans];
                      monthlyPlans[idx] = {
                        ...plan,
                        deliverables: e.target.value
                          .split('\n')
                          .map((v) => v.trim())
                          .filter(Boolean)
                          .slice(0, 12),
                      };
                      onChange({ ...tarifario, monthlyPlans });
                    }}
                  />
                </label>
              </div>
            ))}
          </section>
        )}

        {selected === 'clientMessages' && (
          <section className="surface cms-form-grid">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EDITANDO MENSAJES DE CLIENTES</span>
                <h2>Lo que dicen de mi trabajo</h2>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || tarifario.clientMessages.length >= 10}
                onClick={() =>
                  onChange({
                    ...tarifario,
                    clientMessages: [
                      ...tarifario.clientMessages,
                      {
                        id: `msg-${Date.now()}`,
                        tag: 'Feedback de marca',
                        text: 'Mensaje real de un cliente satisfecho.',
                      },
                    ],
                  })
                }
              >
                + Añadir mensaje
              </button>
            </div>
            {tarifario.clientMessages.map((msg, idx) => (
              <div key={msg.id} className="repeater-card">
                <div className="repeater-head">
                  <strong>Mensaje #{idx + 1}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...tarifario,
                        clientMessages: tarifario.clientMessages.filter((x) => x.id !== msg.id),
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
                <label>
                  Etiqueta
                  <input
                    disabled={disabled}
                    value={msg.tag}
                    onChange={(e) => {
                      const clientMessages = [...tarifario.clientMessages];
                      clientMessages[idx] = { ...msg, tag: e.target.value };
                      onChange({ ...tarifario, clientMessages });
                    }}
                  />
                </label>
                <label>
                  Mensaje
                  <textarea
                    disabled={disabled}
                    rows={2}
                    value={msg.text}
                    onChange={(e) => {
                      const clientMessages = [...tarifario.clientMessages];
                      clientMessages[idx] = { ...msg, text: e.target.value };
                      onChange({ ...tarifario, clientMessages });
                    }}
                  />
                </label>
              </div>
            ))}
          </section>
        )}

        {selected === 'cta' && (
          <section className="surface cms-form-grid">
            <span className="eyebrow">EDITANDO CIERRE Y COTIZACIÓN</span>
            <h2>Llamado a la acción y notas comerciales</h2>
            <div className="two-col">
              <label>
                Título línea 1
                <input
                  disabled={disabled}
                  value={tarifario.cta.titleLine1}
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      cta: { ...tarifario.cta, titleLine1: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Título énfasis
                <input
                  disabled={disabled}
                  value={tarifario.cta.titleEmphasis}
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      cta: { ...tarifario.cta, titleEmphasis: e.target.value },
                    })
                  }
                />
              </label>
            </div>
            <div className="two-col">
              <label>
                Correo para cotizaciones
                <input
                  disabled={disabled}
                  value={tarifario.cta.email}
                  onChange={(e) =>
                    onChange({ ...tarifario, cta: { ...tarifario.cta, email: e.target.value } })
                  }
                />
              </label>
              <label>
                WhatsApp para cotizaciones <span className="optional">opcional</span>
                <input
                  disabled={disabled}
                  value={tarifario.cta.whatsapp ?? ''}
                  placeholder="Ej. 523312345678"
                  onChange={(e) =>
                    onChange({
                      ...tarifario,
                      cta: { ...tarifario.cta, whatsapp: e.target.value },
                    })
                  }
                />
                <small>Código de país + número sin espacios para activar la opción de WhatsApp.</small>
              </label>
            </div>
            <label>
              Descripción de cierre
              <textarea
                disabled={disabled}
                rows={2}
                value={tarifario.cta.description}
                onChange={(e) =>
                  onChange({
                    ...tarifario,
                    cta: { ...tarifario.cta, description: e.target.value },
                  })
                }
              />
            </label>
            <label>
              Notas comerciales (una por línea)
              <textarea
                disabled={disabled}
                rows={3}
                value={tarifario.cta.notes.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...tarifario,
                    cta: {
                      ...tarifario.cta,
                      notes: e.target.value
                        .split('\n')
                        .map((v) => v.trim())
                        .filter(Boolean)
                        .slice(0, 8),
                    },
                  })
                }
              />
            </label>
          </section>
        )}
      </div>
    </div>
  );
}

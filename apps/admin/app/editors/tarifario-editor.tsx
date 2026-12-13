'use client';

import { useState } from 'react';
import type { SiteTarifario } from '@ugc/shared';

type Tab = 'general' | 'packages' | 'extras' | 'monthly' | 'messages';

export function TarifarioEditor({
  tarifario,
  disabled,
  onChange,
}: {
  tarifario: SiteTarifario;
  disabled?: boolean;
  onChange: (next: SiteTarifario) => void;
}) {
  const [tab, setTab] = useState<Tab>('general');

  return (
    <div className="cms-stack">
      <div className="surface">
        <label className="visibility-switch">
          <input
            type="checkbox"
            disabled={disabled}
            checked={tarifario.enabled}
            onChange={(e) => onChange({ ...tarifario, enabled: e.target.checked })}
          />
          <span>
            <strong>Habilitar ruta privada /tarifario</strong>
            <small>
              No se muestra en el menú público; solo la ven las empresas a quienes les envíes el
              enlace directo.
            </small>
          </span>
        </label>
      </div>

      <div className="filter-bar" role="tablist" aria-label="Secciones del tarifario">
        {(
          [
            ['general', 'Portada y Bio'],
            ['packages', `Paquetes (${tarifario.packages.length})`],
            ['extras', `Extras (${tarifario.extras.length})`],
            ['monthly', `Planes Mensuales (${tarifario.monthlyPlans.length})`],
            ['messages', 'Mensajes y Cierre'],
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

      {tab === 'general' && (
        <section className="surface cms-form-grid">
          <h2>Portada y presentación del tarifario</h2>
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
          <label>
            Párrafos de «Quién está detrás» (separados por línea en blanco)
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

      {tab === 'packages' && (
        <section className="surface cms-form-grid">
          <div className="section-heading">
            <h2>Videos individuales y paquetes</h2>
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

      {tab === 'extras' && (
        <section className="surface cms-form-grid">
          <div className="section-heading">
            <h2>Extras y derechos de uso</h2>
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

      {tab === 'monthly' && (
        <section className="surface cms-form-grid">
          <div className="section-heading">
            <h2>Planes mensuales UGC</h2>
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

      {tab === 'messages' && (
        <section className="surface cms-form-grid">
          <h2>Mensajes de clientes y cierre</h2>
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
  );
}

'use client';

import type { SiteTheme } from '@ugc/shared';

const PRESETS: { name: string; colors: SiteTheme['colors'] }[] = [
  {
    name: 'Ivory & Rose (Editorial)',
    colors: {
      bg: '#faf5f1',
      surface: '#f0ddda',
      accent: '#d7a8a9',
      muted: '#a87580',
      ink: '#503943',
    },
  },
  {
    name: 'Arena & Olivo',
    colors: {
      bg: '#f7f4ee',
      surface: '#ebe5d8',
      accent: '#c5b79c',
      muted: '#7a7d63',
      ink: '#2d3128',
    },
  },
  {
    name: 'Terracota Cálida',
    colors: {
      bg: '#fbf5ef',
      surface: '#f3e1d4',
      accent: '#d89c7c',
      muted: '#9b624c',
      ink: '#45281f',
    },
  },
  {
    name: 'Minimal Monocromo',
    colors: {
      bg: '#fafafa',
      surface: '#efefef',
      accent: '#d4d4d8',
      muted: '#71717a',
      ink: '#18181b',
    },
  },
  {
    name: 'Lavanda & Ciruela',
    colors: {
      bg: '#f9f7fc',
      surface: '#ede7f6',
      accent: '#cbbce6',
      muted: '#7e66a4',
      ink: '#35264a',
    },
  },
];

const DISPLAY_FONTS: { id: SiteTheme['fontDisplay']; label: string; sample: string }[] = [
  { id: 'cormorant', label: 'Cormorant Garamond', sample: 'Editorial & Sofisticada' },
  { id: 'playfair', label: 'Playfair Display', sample: 'Clásica de Revista' },
  { id: 'bodoni', label: 'Bodoni Moda', sample: 'Alta Moda & Contraste' },
  { id: 'dm-serif', label: 'DM Serif Display', sample: 'Moderna & Firme' },
  { id: 'syne', label: 'Syne', sample: 'Vanguardista & Audaz' },
];

const BODY_FONTS: { id: SiteTheme['fontBody']; label: string; sample: string }[] = [
  { id: 'jakarta', label: 'Plus Jakarta Sans', sample: 'Limpia y elegante' },
  { id: 'inter', label: 'Inter', sample: 'Neutra y precisa' },
  { id: 'dm-sans', label: 'DM Sans', sample: 'Geométrica y amigable' },
  { id: 'manrope', label: 'Manrope', sample: 'Moderna y estilizada' },
];

export function DesignEditor({
  theme,
  disabled,
  onChange,
}: {
  theme: SiteTheme;
  disabled?: boolean;
  onChange: (next: SiteTheme) => void;
}) {
  const setColor = (key: keyof SiteTheme['colors'], value: string) => {
    onChange({ ...theme, colors: { ...theme.colors, [key]: value } });
  };

  const setAnim = <K extends keyof SiteTheme['animations']>(
    key: K,
    value: SiteTheme['animations'][K]
  ) => {
    onChange({ ...theme, animations: { ...theme.animations, [key]: value } });
  };

  return (
    <div className="cms-stack">
      <section className="surface">
        <div className="section-heading">
          <div>
            <h2>Paleta de colores</h2>
            <p>Elige una paleta predefinida o ajusta cada color para personalizar tu marca.</p>
          </div>
        </div>

        <div className="preset-row">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              disabled={disabled}
              className="preset-chip"
              onClick={() => onChange({ ...theme, colors: preset.colors })}
            >
              <span className="preset-swatches" aria-hidden="true">
                {Object.values(preset.colors).map((hex, i) => (
                  <i key={i} style={{ background: hex }} />
                ))}
              </span>
              <span>{preset.name}</span>
            </button>
          ))}
        </div>

        <div className="color-grid">
          {(
            [
              ['bg', 'Fondo principal'],
              ['surface', 'Secciones alternas'],
              ['accent', 'Acento / Degradados'],
              ['muted', 'Detalles y subtítulos'],
              ['ink', 'Texto y botones'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="color-field">
              <span>{label}</span>
              <div className="color-input-row">
                <input
                  type="color"
                  disabled={disabled}
                  value={theme.colors[key]}
                  onChange={(e) => setColor(key, e.target.value)}
                />
                <input
                  type="text"
                  disabled={disabled}
                  value={theme.colors[key]}
                  maxLength={7}
                  onChange={(e) => {
                    if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) {
                      setColor(key, e.target.value);
                    }
                  }}
                />
              </div>
            </label>
          ))}
        </div>

        <div
          className="theme-preview-box"
          style={{
            background: theme.colors.bg,
            color: theme.colors.ink,
            borderColor: theme.colors.accent,
          }}
        >
          <span
            className="theme-preview-pill"
            style={{ background: theme.colors.surface, color: theme.colors.ink }}
          >
            VISTA PREVIA EN VIVO
          </span>
          <strong style={{ color: theme.colors.ink }}>
            Historias hechas <em style={{ color: theme.colors.muted }}>para conectar.</em>
          </strong>
          <span
            className="theme-preview-btn"
            style={{ background: theme.colors.ink, color: theme.colors.bg }}
          >
            TRABAJEMOS JUNTOS ↗
          </span>
        </div>
      </section>

      <section className="surface">
        <div className="section-heading">
          <div>
            <h2>Tipografía</h2>
            <p>Combina una fuente editorial para titulares y una fuente limpia para textos.</p>
          </div>
        </div>
        <div className="two-col">
          <label>
            Fuente de títulos (Display)
            <select
              disabled={disabled}
              value={theme.fontDisplay}
              onChange={(e) =>
                onChange({
                  ...theme,
                  fontDisplay: e.target.value as SiteTheme['fontDisplay'],
                })
              }
            >
              {DISPLAY_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {f.sample}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fuente de textos (Cuerpo)
            <select
              disabled={disabled}
              value={theme.fontBody}
              onChange={(e) =>
                onChange({
                  ...theme,
                  fontBody: e.target.value as SiteTheme['fontBody'],
                })
              }
            >
              {BODY_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {f.sample}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="surface">
        <div className="section-heading">
          <div>
            <h2>Animaciones inmersivas</h2>
            <p>Activa o desactiva cada efecto de movimiento en tu portafolio.</p>
          </div>
        </div>
        <div className="toggle-grid">
          <label className="visibility-switch">
            <input
              type="checkbox"
              disabled={disabled}
              checked={theme.animations.scrollGuide}
              onChange={(e) => setAnim('scrollGuide', e.target.checked)}
            />
            <span>
              <strong>Guía animada al hacer scroll</strong>
              <small>Tu figura recortada acompaña al visitante sección por sección.</small>
            </span>
          </label>
          <label className="visibility-switch">
            <input
              type="checkbox"
              disabled={disabled}
              checked={theme.animations.heroParallax}
              onChange={(e) => setAnim('heroParallax', e.target.checked)}
            />
            <span>
              <strong>Parallax 3D y luz en el Hero</strong>
              <small>Efecto de profundidad y foco luminoso al mover el cursor.</small>
            </span>
          </label>
          <label className="visibility-switch">
            <input
              type="checkbox"
              disabled={disabled}
              checked={theme.animations.scrollReveal}
              onChange={(e) => setAnim('scrollReveal', e.target.checked)}
            />
            <span>
              <strong>Revelación suave de secciones</strong>
              <small>Las tarjetas y textos aparecen con movimiento al bajar.</small>
            </span>
          </label>
          <label className="visibility-switch">
            <input
              type="checkbox"
              disabled={disabled}
              checked={theme.animations.marquee}
              onChange={(e) => setAnim('marquee', e.target.checked)}
            />
            <span>
              <strong>Cinta de texto animada (Ticker)</strong>
              <small>Banda continua con tus frases clave debajo del Hero.</small>
            </span>
          </label>
        </div>

        <label style={{ maxWidth: 280, marginTop: 18 }}>
          Intensidad de animaciones
          <select
            disabled={disabled}
            value={theme.animations.intensity}
            onChange={(e) =>
              setAnim(
                'intensity',
                e.target.value as SiteTheme['animations']['intensity']
              )
            }
          >
            <option value="subtle">Sutil (muy discreta)</option>
            <option value="normal">Normal (equilibrada)</option>
            <option value="cinematic">Cinematográfica (más marcada)</option>
          </select>
        </label>
      </section>
    </div>
  );
}

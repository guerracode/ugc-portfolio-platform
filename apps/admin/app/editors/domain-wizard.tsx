'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from '../icons';

type Provider = 'godaddy' | 'namecheap' | 'cloudflare' | 'other';

const PROVIDERS: { id: Provider; name: string; steps: string[] }[] = [
  {
    id: 'godaddy',
    name: 'GoDaddy',
    steps: [
      'Inicia sesión en tu cuenta de GoDaddy y entra a «Mis productos».',
      'Junto a tu dominio, haz clic en «DNS» (Administrar DNS).',
      'Elimina cualquier registro A o CNAME antiguo que apunte a otro sitio en @ o www.',
      'Haz clic en «Agregar nuevo registro» y copia los valores de la tabla de abajo.',
    ],
  },
  {
    id: 'namecheap',
    name: 'Namecheap',
    steps: [
      'Entra a tu panel de Namecheap → «Domain List» → «Manage».',
      'Abre la pestaña «Advanced DNS».',
      'Haz clic en «Add New Record» y crea los registros mostrados abajo.',
      'Guarda los cambios con la palomita verde.',
    ],
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    steps: [
      'Inicia sesión en Cloudflare y selecciona tu dominio.',
      'En el menú izquierdo entra a «DNS» → «Records».',
      'Haz clic en «Add record» y agrega el CNAME con proxy activado (nube naranja) o DNS Only.',
      'Guarda y espera un par de minutos a que propague.',
    ],
  },
  {
    id: 'other',
    name: 'Hostinger / Otro',
    steps: [
      'Entra al panel donde compraste tu dominio y busca «Zona DNS» o «Administrar DNS».',
      'Busca la opción para agregar un registro nuevo de tipo CNAME.',
      'Copia exactamente el Nombre y Destino de la tabla inferior y guarda.',
    ],
  },
];

const HOSTNAME_REGEX = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

function cleanHostname(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

export function DomainWizard({
  currentDomain,
  busy,
  onClose,
  onSaveDomain,
}: {
  currentDomain: string;
  busy: boolean;
  onClose: () => void;
  onSaveDomain: (domain: string) => Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [rawDomain, setRawDomain] = useState(currentDomain);
  const [provider, setProvider] = useState<Provider>('godaddy');
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const targetHost =
    process.env.NEXT_PUBLIC_PLATFORM_CNAME_TARGET?.trim() || 'getbaselink.com';

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const normalized = cleanHostname(rawDomain);
  const parts = normalized.split('.');
  const isSubdomain = parts.length > 2 && parts[0] !== 'www';
  const subPrefix = isSubdomain ? parts.slice(0, -2).join('.') : '@';

  const dnsRecords = isSubdomain
    ? [{ type: 'CNAME', host: subPrefix, value: targetHost, ttl: 'Auto' }]
    : [
        { type: 'CNAME', host: '@', value: targetHost, ttl: 'Auto' },
        { type: 'CNAME', host: 'www', value: targetHost, ttl: 'Auto' },
      ];

  const activeProvider = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0]!;

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (step === 0) {
      if (!normalized || !HOSTNAME_REGEX.test(normalized)) {
        setError('Escribe un dominio válido, por ejemplo: danielamorales.com');
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    const ok = await onSaveDomain(normalized);
    if (ok) onClose();
  }

  async function handleDisconnect() {
    if (
      !window.confirm(
        '¿Desconectar tu dominio propio? Tu portafolio seguirá funcionando en tu enlace de BaseLink Studio.'
      )
    ) {
      return;
    }
    const ok = await onSaveDomain('');
    if (ok) onClose();
  }

  return (
    <dialog
      ref={dialog}
      className="editor-dialog"
      aria-labelledby="domain-wizard-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <span className="eyebrow">DOMINIO PROPIO</span>
          <h2 id="domain-wizard-title">Conecta tu dominio paso a paso</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Cerrar asistente"
        >
          <Icon name="close" />
        </button>
      </div>

      <ol className="wizard-steps">
        {['Tu dominio', 'Apuntar DNS', 'Confirmar'].map((label, idx) => (
          <li
            key={label}
            className={step === idx ? 'current' : step > idx ? 'complete' : ''}
            aria-current={step === idx ? 'step' : undefined}
          >
            <span>{step > idx ? <Icon name="check" size={14} /> : idx + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit}>
        <div className="dialog-body">
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}

          {step === 0 && (
            <>
              <h3>¿Qué dominio quieres conectar?</h3>
              <p className="muted">
                Usa tu propio dominio (comprado en GoDaddy, Namecheap, Cloudflare o Hostinger) para
                que tanto tu portafolio como tu <code>/tarifario</code> se abran con tu marca.
              </p>
              <label>
                Escribe tu dominio (sin https://)
                <input
                  autoFocus
                  value={rawDomain}
                  disabled={busy}
                  onChange={(e) => setRawDomain(e.target.value)}
                  placeholder="Ej. danielamorales.com o portafolio.tuweb.com"
                  maxLength={253}
                />
              </label>

              {normalized && HOSTNAME_REGEX.test(normalized) && (
                <div className="domain-preview-card">
                  <span className="eyebrow">ASÍ SE VERÁN TUS ENLACES</span>
                  <div>
                    <strong>Portafolio:</strong> <code>https://{normalized}</code>
                  </div>
                  <div>
                    <strong>Tarifario privado:</strong>{' '}
                    <code>https://{normalized}/tarifario</code>
                  </div>
                </div>
              )}

              {currentDomain && (
                <div className="domain-disconnect-row">
                  <small>Dominio actual conectado: <strong>{currentDomain}</strong></small>
                  <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    onClick={() => void handleDisconnect()}
                  >
                    Desconectar dominio
                  </button>
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h3>Apunta tu dominio a la plataforma</h3>
              <p className="muted">
                Elige dónde compraste tu dominio y copia los registros DNS de abajo.
              </p>

              <div className="filter-bar" role="tablist" aria-label="Proveedor de dominio">
                {PROVIDERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={provider === p.id}
                    className={provider === p.id ? 'filter active' : 'filter'}
                    onClick={() => setProvider(p.id)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>

              <ol className="domain-steps-list">
                {activeProvider.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>

              <div className="dns-table-wrap">
                <table className="dns-table">
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Nombre / Host</th>
                      <th>Destino / Apunta a</th>
                      <th>TTL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dnsRecords.map((rec, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="badge neutral">{rec.type}</span>
                        </td>
                        <td>
                          <div className="dns-copy-cell">
                            <code>{rec.host}</code>
                            <button
                              type="button"
                              className="dns-copy-btn"
                              onClick={() => void copyText(`h-${idx}`, rec.host)}
                            >
                              {copiedKey === `h-${idx}` ? '✓' : 'Copiar'}
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="dns-copy-cell">
                            <code>{rec.value}</code>
                            <button
                              type="button"
                              className="dns-copy-btn"
                              onClick={() => void copyText(`v-${idx}`, rec.value)}
                            >
                              {copiedKey === `v-${idx}` ? '✓' : 'Copiar'}
                            </button>
                          </div>
                        </td>
                        <td>{rec.ttl}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="notice info">
                Los cambios de DNS suelen tardar entre 5 y 30 minutos en reflejarse (en algunos
                proveedores hasta 24 h). El certificado SSL (HTTPS) se activa automáticamente.
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <h3>Todo listo para guardar tu dominio</h3>
              <p className="muted">
                Al guardar, vincularemos <strong>{normalized}</strong> a tu portafolio. En cuanto
                tus DNS propaguen, tu sitio responderá automáticamente en tu dominio.
              </p>
              <div className="domain-preview-card">
                <span className="eyebrow">RESUMEN DE CONEXIÓN</span>
                <div>
                  <strong>Dominio:</strong> <code>{normalized}</code>
                </div>
                <div>
                  <strong>Destino DNS (CNAME):</strong> <code>{targetHost}</code>
                </div>
                <div>
                  <strong>Portafolio:</strong> <code>https://{normalized}</code>
                </div>
                <div>
                  <strong>Tarifario privado:</strong>{' '}
                  <code>https://{normalized}/tarifario</code>
                </div>
              </div>
            </>
          )}
        </div>

        <footer className="dialog-footer">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => (step === 0 ? onClose() : setStep(step - 1))}
          >
            {step === 0 ? 'Cancelar' : 'Atrás'}
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Guardando…' : step < 2 ? 'Siguiente' : 'Guardar dominio'}
            {!busy && <Icon name={step < 2 ? 'arrow' : 'check'} size={16} />}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

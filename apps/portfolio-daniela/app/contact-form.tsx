'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSite } from './site-provider';

interface Challenge {
  question: string;
  token: string;
}

interface ContactFormProps {
  source?: 'portfolio' | 'tarifario';
  prefillService?: string;
  prefillBudget?: string;
  prefillMessage?: string;
  selectionSummary?: string;
}

export default function ContactForm({
  source = 'portfolio',
  prefillService,
  prefillBudget,
  prefillMessage,
  selectionSummary,
}: ContactFormProps = {}) {
  const { config, activeSlug } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [brand, setBrand] = useState('');
  const [service, setService] = useState(prefillService ?? '');
  const [budget, setBudget] = useState(prefillBudget ?? '');
  const [message, setMessage] = useState(prefillMessage ?? '');
  const [website, setWebsite] = useState(''); // Honeypot
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787').replace(/\/$/, '');
  const slug = activeSlug || (process.env.NEXT_PUBLIC_PORTFOLIO_SLUG ?? 'daniela-morales');

  const loadChallenge = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/api/contact/challenge`, {
        credentials: 'omit',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as Challenge;
      setChallenge(data);
      setChallengeAnswer('');
      setStartedAt(Date.now());
    } catch {
      setChallenge(null);
    }
  }, [apiBase]);

  useEffect(() => {
    void loadChallenge();
  }, [loadChallenge]);

  useEffect(() => {
    if (prefillService !== undefined) setService(prefillService);
  }, [prefillService]);

  useEffect(() => {
    if (prefillBudget !== undefined) setBudget(prefillBudget);
  }, [prefillBudget]);

  useEffect(() => {
    if (prefillMessage !== undefined) setMessage(prefillMessage);
  }, [prefillMessage]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!challenge) {
      setError('No pudimos cargar la verificación de seguridad. Intenta recargar.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/api/contact/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({
          name,
          email,
          phone,
          brand,
          service,
          budget,
          message,
          source,
          website,
          startedAt,
          challengeToken: challenge.token,
          challengeAnswer,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(body.error ?? 'No pudimos enviar tu mensaje. Inténtalo de nuevo.');
        await loadChallenge();
        return;
      }
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setBrand('');
      setService('');
      setBudget('');
      setMessage('');
      setChallengeAnswer('');
    } catch {
      setError('No pudimos conectar con el servidor. Inténtalo en un momento.');
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="contact-form-card contact-sent" role="status">
        <p className="eyebrow">MENSAJE RECIBIDO ✓</p>
        <h3>¡Gracias por escribir!</h3>
        <p>
          Tu mensaje llegó directo al buzón privado de {config.hero.firstName}. Te responderé muy
          pronto a tu correo.
        </p>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setSent(false);
            void loadChallenge();
          }}
        >
          Enviar otro mensaje ↗
        </button>
      </div>
    );
  }

  return (
    <form className="contact-form-card" onSubmit={handleSubmit}>
      {selectionSummary && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(168, 117, 128, 0.1)',
            border: '1px solid rgba(168, 117, 128, 0.28)',
            textAlign: 'left',
            fontSize: 13,
            color: 'var(--plum)',
          }}
        >
          <strong style={{ display: 'block', fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 4 }}>
            Selección del tarifario incluida:
          </strong>
          <span>{selectionSummary}</span>
        </div>
      )}
      <div className="contact-form-grid">
        <label>
          Tu nombre *
          <input
            required
            minLength={2}
            maxLength={120}
            value={name}
            disabled={submitting}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Sofía Mendoza"
          />
        </label>
        <label>
          Correo electrónico *
          <input
            type="email"
            required
            maxLength={180}
            value={email}
            disabled={submitting}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sofia@tumarca.com"
          />
        </label>
        <label>
          Teléfono o WhatsApp (opcional)
          <input
            type="tel"
            maxLength={40}
            value={phone}
            disabled={submitting}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ej. +52 33 1234 5678"
          />
        </label>
        <label>
          Marca o empresa
          <input
            maxLength={120}
            value={brand}
            disabled={submitting}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Ej. Aura Botánica"
          />
        </label>
        <label>
          ¿Qué te interesa cotizar?
          <select
            value={service}
            disabled={submitting}
            onChange={(e) => setService(e.target.value)}
          >
            <option value="">Selecciona una opción</option>
            {prefillService &&
              !config.servicesSection.items.some((s) => s.title === prefillService) &&
              prefillService !== 'Plan mensual UGC' &&
              prefillService !== 'Campaña personalizada' && (
                <option value={prefillService}>{prefillService}</option>
              )}
            {config.servicesSection.items.map((s) => (
              <option key={s.title} value={s.title}>
                {s.title}
              </option>
            ))}
            <option value="Plan mensual UGC">Plan mensual UGC</option>
            <option value="Campaña personalizada">Campaña personalizada</option>
          </select>
        </label>
      </div>

      <label>
        Presupuesto estimado (opcional)
        <select
          value={budget}
          disabled={submitting}
          onChange={(e) => setBudget(e.target.value)}
        >
          <option value="">Por definir</option>
          <option value="$2,500 – $7,500 MXN">$2,500 – $7,500 MXN</option>
          <option value="$8,500 – $20,000 MXN">$8,500 – $20,000 MXN</option>
          <option value="$20,000 – $35,000+ MXN">$20,000 – $35,000+ MXN</option>
        </select>
      </label>

      <label>
        Cuéntame sobre tu campaña *
        <textarea
          required
          minLength={10}
          maxLength={2500}
          rows={4}
          value={message}
          disabled={submitting}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Producto, objetivo, fechas aproximadas y cantidad de videos o fotos que tienes en mente..."
        />
      </label>

      {/* Honeypot invisible field for bots */}
      <div className="contact-hp" aria-hidden="true">
        <label>
          Sitio web
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      {/* Signed human verification */}
      <div className="contact-challenge">
        <label>
          <span>
            Verificación de seguridad:{' '}
            <strong>{challenge ? challenge.question : 'Cargando…'}</strong>
          </span>
          <input
            required
            inputMode="numeric"
            maxLength={10}
            value={challengeAnswer}
            disabled={submitting || !challenge}
            onChange={(e) => setChallengeAnswer(e.target.value)}
            placeholder="Tu respuesta"
          />
        </label>
        <button
          type="button"
          className="contact-challenge-refresh"
          disabled={submitting}
          onClick={() => void loadChallenge()}
        >
          Cambiar pregunta
        </button>
      </div>

      {error && (
        <p className="contact-form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="button contact-submit" disabled={submitting || !challenge}>
        {submitting ? 'Enviando mensaje…' : 'Enviar mensaje'} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}

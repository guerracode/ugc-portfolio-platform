'use client';

import Link from 'next/link';
import { Fragment, useMemo, useState } from 'react';
import {
  normalizeTarifarioSectionOrder,
  type SiteTarifario,
  type TarifarioSectionId,
} from '@ugc/shared';
import { useSite } from '../site-provider';
import ContactForm from '../contact-form';
import './tarifario.css';

type RatePackage = SiteTarifario['packages'][number];

function formatMxn(amount: number) {
  return `$${amount.toLocaleString('es-MX')} MXN`;
}

export default function TarifarioClient() {
  const { config, basePath } = useSite();
  const portfolioHome = basePath || '/';
  const data = config.tarifario;
  const allPackages = useMemo(
    () => [...data.packages, ...data.monthlyPlans],
    [data.packages, data.monthlyPlans]
  );

  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [showChannelModal, setShowChannelModal] = useState(false);

  const selectedPackage: RatePackage | null =
    allPackages.find((p) => p.id === selectedPackageId) ?? null;
  const selectedExtras = data.extras.filter((e) => selectedExtraIds.includes(e.id));

  const totalMxn =
    (selectedPackage?.priceMxn ?? 0) +
    selectedExtras.reduce((sum, item) => sum + item.priceMxn, 0);

  const togglePackage = (id: string) => {
    setSelectedPackageId((current) => (current === id ? null : id));
    setCopied(false);
  };

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
    setCopied(false);
  };

  const buildQuoteText = () => {
    const lines = [
      `Hola ${data.creatorName}, me interesa cotizar una colaboración UGC (Tarifario ${data.year}):`,
      '',
    ];
    if (selectedPackage) {
      lines.push(
        `• ${selectedPackage.name}: ${formatMxn(selectedPackage.priceMxn)}${
          selectedPackage.tier === 'monthly' ? ' / mes' : ''
        }`
      );
    }
    if (selectedExtras.length > 0) {
      lines.push('• Extras:');
      selectedExtras.forEach((e) => {
        lines.push(`  - ${e.name}: ${formatMxn(e.priceMxn)}`);
      });
    }
    lines.push('', `Total estimado: ${formatMxn(totalMxn)}`);
    lines.push('', '¿Podemos revisar disponibilidad y siguientes pasos?');
    return lines.join('\n');
  };

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(buildQuoteText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const hasSelection = Boolean(selectedPackage || selectedExtras.length > 0);
  const quoteBody = hasSelection
    ? buildQuoteText()
    : `Hola ${data.creatorName}, revisé tu tarifario ${data.year} y me gustaría cotizar una colaboración para nuestra marca.`;

  const mailtoHref = `mailto:${data.cta.email}?subject=${encodeURIComponent(
    `Cotización UGC ${data.year}${selectedPackage ? ` — ${selectedPackage.name}` : ''}`
  )}&body=${encodeURIComponent(quoteBody)}`;

  const whatsappDigits = (data.cta.whatsapp ?? '').replace(/[^\d]/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(quoteBody)}`
    : '';

  const selectionSummary = hasSelection
    ? [
        selectedPackage ? `${selectedPackage.name} (${formatMxn(selectedPackage.priceMxn)})` : null,
        selectedExtras.length > 0
          ? `Extras: ${selectedExtras.map((e) => e.name).join(', ')}`
          : null,
        `Total estimado: ${formatMxn(totalMxn)}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const prefillService = selectedPackage
    ? selectedPackage.name
    : selectedExtras.length > 0
      ? 'Extras UGC'
      : undefined;
  const prefillBudget = totalMxn > 0 ? formatMxn(totalMxn) : undefined;
  const prefillMessage = hasSelection ? buildQuoteText() : undefined;

  const openDirectForm = () => {
    setShowChannelModal(false);
    const target = document.getElementById('cotizar-form') ?? document.getElementById('cotizar');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!data.enabled) {
    return (
      <div className="tr-page">
        <main className="tr-main" style={{ paddingBlock: 120, textAlign: 'center' }}>
          <p className="tr-eyebrow">TARIFARIO PRIVADO</p>
          <h1>Tarifario no disponible temporalmente.</h1>
          <p style={{ marginBlock: 20 }}>
            Contáctame directamente desde el portafolio para recibir una propuesta actualizada.
          </p>
          <Link href="/" className="tr-btn-solid tr-btn-lg">
            Ir al portafolio ↗
          </Link>
        </main>
      </div>
    );
  }

  const orderedSections = normalizeTarifarioSectionOrder(data.sectionOrder);

  function renderTarifarioSection(id: TarifarioSectionId) {
    switch (id) {
      case 'about': {
        const aboutPhoto = config.about.imageUrl || config.hero.portraitUrl || '';
        return (
          <section className="tr-section tr-about">
            {aboutPhoto && (
              <div className="tr-about-photo">
                <img
                  src={aboutPhoto}
                  alt={data.creatorName}
                  width="450"
                  height="798"
                  loading="lazy"
                />
              </div>
            )}
            <div className="tr-about-copy">
              <p className="tr-eyebrow">{data.about.eyebrow}</p>
              <h2>
                {data.about.titleLine1}
                <br />
                <em>{data.about.titleEmphasis}</em>
              </h2>
              {data.about.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <p className="tr-personal-note">“{data.about.personalNote}”</p>
            </div>
          </section>
        );
      }
      case 'packages':
        return (
          <section id="paquetes" className="tr-section tr-packages">
            <div className="tr-section-header">
              <p className="tr-eyebrow">01 / VIDEOS INDIVIDUALES Y PAQUETES</p>
              <h2>
                Producción UGC
                <br />
                <em>a tu medida.</em>
              </h2>
              <p className="tr-section-desc">
                Haz clic en cualquier paquete para armar tu cotización estimada al instante.
              </p>
            </div>

            <div className="tr-package-grid">
              {data.packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                return (
                  <article
                    key={pkg.id}
                    className={`tr-card${pkg.featured ? ' is-featured' : ''}${
                      isSelected ? ' is-selected' : ''
                    }`}
                  >
                    <div className="tr-card-top">
                      {pkg.badge ? (
                        <span className="tr-badge">{pkg.badge}</span>
                      ) : (
                        <span className="tr-badge tr-badge-soft">Individual</span>
                      )}
                      <h3>{pkg.name}</h3>
                      <p className="tr-card-sub">{pkg.subtitle}</p>
                    </div>

                    <div className="tr-price-block">
                      <div className="tr-price-row">
                        <strong className="tr-price">{formatMxn(pkg.priceMxn)}</strong>
                        {pkg.originalPriceMxn && (
                          <span className="tr-price-old">
                            {formatMxn(pkg.originalPriceMxn)}
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="tr-list">
                      {pkg.deliverables.map((item) => (
                        <li key={item}>
                          <span aria-hidden="true">✓</span> {item}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      className={`tr-select-btn${isSelected ? ' is-selected' : ''}`}
                      onClick={() => togglePackage(pkg.id)}
                      aria-pressed={isSelected}
                    >
                      {isSelected ? 'Seleccionado ✓' : 'Seleccionar paquete'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        );
      case 'extras':
        return (
          <section id="extras" className="tr-section tr-extras">
            <div className="tr-section-header">
              <p className="tr-eyebrow">02 / EXTRAS & DERECHOS DE USO</p>
              <h2>
                Potencia tu
                <br />
                <em>campaña.</em>
              </h2>
              <p className="tr-section-desc">
                Complementa cualquier paquete individual o plan mensual según tus objetivos de pauta.
              </p>
            </div>

            <div className="tr-extras-grid">
              {data.extras.map((extra) => {
                const isSelected = selectedExtraIds.includes(extra.id);
                return (
                  <button
                    type="button"
                    key={extra.id}
                    className={`tr-extra-card${isSelected ? ' is-selected' : ''}`}
                    onClick={() => toggleExtra(extra.id)}
                    aria-pressed={isSelected}
                  >
                    <div className="tr-extra-head">
                      <h3>{extra.name}</h3>
                      <strong>+{formatMxn(extra.priceMxn)}</strong>
                    </div>
                    <p>{extra.description}</p>
                    <span className="tr-extra-status">
                      {isSelected ? 'Incluido en cotización ✓' : '+ Agregar a cotización'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      case 'monthlyPlans':
        return (
          <section id="planes-mensuales" className="tr-section tr-monthly">
            <div className="tr-section-header">
              <p className="tr-eyebrow">03 / PLANES MENSUALES UGC</p>
              <h2>
                Constancia que
                <br />
                <em>genera resultados.</em>
              </h2>
              <p className="tr-section-desc">
                Planes recomendados para marcas que buscan presencia continua, pruebas creativas
                constantes y mejor costo por pieza.
              </p>
            </div>

            <div className="tr-monthly-grid">
              {data.monthlyPlans.map((plan) => {
                const isSelected = selectedPackageId === plan.id;
                return (
                  <article
                    key={plan.id}
                    className={`tr-card tr-monthly-card${plan.featured ? ' is-hero-plan' : ''}${
                      isSelected ? ' is-selected' : ''
                    }`}
                  >
                    <div className="tr-card-top">
                      {plan.badge && <span className="tr-badge">{plan.badge}</span>}
                      <h3>{plan.name}</h3>
                      <p className="tr-card-sub">{plan.subtitle}</p>
                    </div>

                    <div className="tr-price-block">
                      <strong className="tr-price">
                        {formatMxn(plan.priceMxn)}
                        <span> / mes</span>
                      </strong>
                      {plan.unitPriceLabel && (
                        <p className="tr-unit-price">{plan.unitPriceLabel}</p>
                      )}
                      {plan.savingsLabel && (
                        <p className="tr-savings">{plan.savingsLabel}</p>
                      )}
                    </div>

                    <ul className="tr-list">
                      {plan.deliverables.map((item) => (
                        <li key={item}>
                          <span aria-hidden="true">✓</span> {item}
                        </li>
                      ))}
                    </ul>

                    {plan.footnote && <p className="tr-plan-note">{plan.footnote}</p>}

                    <button
                      type="button"
                      className={`tr-select-btn${isSelected ? ' is-selected' : ''}`}
                      onClick={() => togglePackage(plan.id)}
                      aria-pressed={isSelected}
                    >
                      {isSelected ? 'Plan seleccionado ✓' : 'Seleccionar plan'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        );
      case 'clientMessages':
        return (
          <section className="tr-section tr-feedback">
            <div className="tr-section-header tr-center">
              <p className="tr-eyebrow">04 / LO QUE DICEN DE MI TRABAJO</p>
              <h2>
                Resultados que
                <br />
                <em>se sienten.</em>
              </h2>
            </div>

            <div className="tr-messages-grid">
              {data.clientMessages.map((msg) => (
                <blockquote key={msg.id} className="tr-message-card">
                  <span className="tr-message-tag">{msg.tag}</span>
                  <p>“{msg.text}”</p>
                </blockquote>
              ))}
            </div>
          </section>
        );
      case 'cta':
        return (
          <section id="cotizar" className="tr-section tr-cta">
            <div className="tr-cta-box">
              <p className="tr-eyebrow">{data.cta.eyebrow}</p>
              <h2>
                {data.cta.titleLine1}
                <br />
                <em>{data.cta.titleEmphasis}</em>
              </h2>
              <p className="tr-cta-desc">{data.cta.description}</p>

              <div id="cotizar-form" className="tr-cta-form">
                <ContactForm
                  source="tarifario"
                  {...(prefillService ? { prefillService } : {})}
                  {...(prefillBudget ? { prefillBudget } : {})}
                  {...(prefillMessage ? { prefillMessage } : {})}
                  {...(selectionSummary ? { selectionSummary } : {})}
                />
              </div>

              <div className="tr-cta-actions">
                <a href={mailtoHref} className="tr-btn-outline tr-btn-lg">
                  Enviar por correo ↗
                </a>
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tr-btn-outline tr-btn-lg"
                  >
                    Solicitar por WhatsApp ↗
                  </a>
                )}
                <button
                  type="button"
                  className="tr-btn-outline tr-btn-lg"
                  onClick={handleCopyQuote}
                >
                  {copied ? 'Resumen copiado ✓' : 'Copiar resumen de cotización'}
                </button>
                <Link href={portfolioHome} className="tr-nav-link">
                  Explorar portafolio completo ↗
                </Link>
              </div>

              <ul className="tr-notes">
                {data.cta.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </section>
        );
    }
  }

  return (
    <div className="tr-page">
      {/* Top private bar */}
      <header className="tr-nav">
        <div className="tr-nav-left">
          <Link href={portfolioHome} className="tr-mark" aria-label={`Ir al portafolio de ${data.creatorName}`}>
            {config.hero.brandMark}<span>.</span>
          </Link>
          <span className="tr-private-badge">{data.eyebrow}</span>
        </div>
        <div className="tr-nav-actions">
          <Link href={portfolioHome} className="tr-nav-link">
            Ver portafolio ↗
          </Link>
          <button
            type="button"
            className="tr-btn-outline"
            onClick={() => window.print()}
          >
            Guardar PDF
          </button>
          <a href="#cotizar" className="tr-btn-solid">
            Cotizar ↗
          </a>
        </div>
      </header>

      <main className="tr-main">
        {/* Editorial Cover */}
        <section className="tr-hero">
          <div className="tr-hero-copy">
            <p className="tr-eyebrow">
              {data.role} · {data.year}
            </p>
            <h1>
              <span>{config.hero.firstName}</span>
              <span>{config.hero.lastName}</span>
            </h1>
            <p className="tr-subtitle">{data.subtitle}</p>
            <div className="tr-rule" aria-hidden="true" />
            <p className="tr-lead">
              {data.headline} <em>{data.subheadline}</em>
            </p>

            <ul className="tr-metrics" aria-label="Experiencia y resultados">
              {data.metrics.map((m) => (
                <li key={m.label}>
                  <strong>{m.value}</strong>
                  <span>{m.label}</span>
                </li>
              ))}
            </ul>

            <div className="tr-hero-cta">
              <a href="#paquetes" className="tr-btn-solid tr-btn-lg">
                Ver paquetes y precios ↓
              </a>
              <a href="#planes-mensuales" className="tr-btn-outline tr-btn-lg">
                Planes mensuales
              </a>
            </div>
          </div>

          {config.hero.portraitUrl && (
            <div className="tr-hero-visual">
              <div className="tr-portrait-card">
                <img
                  src={config.hero.portraitUrl}
                  alt={data.creatorName}
                  width="482"
                  height="799"
                />
                <div className="tr-portrait-caption">
                  <span>MEDIA KIT & TARIFARIO</span>
                  <strong>{data.year}</strong>
                </div>
              </div>
            </div>
          )}
        </section>

        {orderedSections
          .filter((s) => s.visible)
          .map((s) => (
            <Fragment key={s.id}>{renderTarifarioSection(s.id)}</Fragment>
          ))}
      </main>

      {/* Sticky Interactive Quote Bar */}
      {(selectedPackage || selectedExtras.length > 0) && (
        <aside className="tr-quote-bar" aria-label="Resumen de cotización">
          <div className="tr-quote-summary">
            <span className="tr-quote-kicker">TU COTIZACIÓN ESTIMADA</span>
            <div className="tr-quote-items">
              <strong>
                {selectedPackage ? selectedPackage.name : 'Solo extras seleccionados'}
              </strong>
              {selectedExtras.length > 0 && (
                <span>
                  + {selectedExtras.length}{' '}
                  {selectedExtras.length === 1 ? 'extra' : 'extras'}
                </span>
              )}
            </div>
          </div>

          <div className="tr-quote-total">
            <strong>{formatMxn(totalMxn)}</strong>
            <div className="tr-quote-btns">
              <button
                type="button"
                className="tr-btn-outline"
                onClick={handleCopyQuote}
              >
                {copied ? 'Copiado ✓' : 'Copiar'}
              </button>
              <button
                type="button"
                className="tr-btn-solid"
                onClick={() => setShowChannelModal(true)}
              >
                Solicitar ↗
              </button>
              <button
                type="button"
                className="tr-quote-clear"
                onClick={() => {
                  setSelectedPackageId(null);
                  setSelectedExtraIds([]);
                }}
                aria-label="Limpiar selección"
              >
                ✕
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Channel Chooser Modal when clicking Solicitar */}
      {showChannelModal && (
        <div
          className="tr-channel-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tr-channel-title"
          onClick={() => setShowChannelModal(false)}
        >
          <div className="tr-channel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-channel-head">
              <div>
                <p className="tr-eyebrow">SOLICITAR COTIZACIÓN</p>
                <h3 id="tr-channel-title">¿Cómo prefieres enviar tu solicitud?</h3>
              </div>
              <button
                type="button"
                className="tr-quote-clear"
                onClick={() => setShowChannelModal(false)}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            {selectionSummary && (
              <p className="tr-channel-summary">{selectionSummary}</p>
            )}

            <div className="tr-channel-options">
              <button
                type="button"
                className="tr-channel-option is-primary"
                onClick={openDirectForm}
              >
                <strong>Formulario directo en esta página</strong>
                <span>Llena tus datos aquí con tu selección ya precargada. Llega directo a {data.creatorName}.</span>
              </button>

              <a
                href={mailtoHref}
                className="tr-channel-option"
                onClick={() => setShowChannelModal(false)}
              >
                <strong>Enviar por correo electrónico ↗</strong>
                <span>Abre tu correo con el resumen y total estimado listos para enviar a {data.cta.email}.</span>
              </a>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tr-channel-option"
                  onClick={() => setShowChannelModal(false)}
                >
                  <strong>Enviar por WhatsApp ↗</strong>
                  <span>Abre un chat de WhatsApp con tu paquete y extras ya escritos.</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

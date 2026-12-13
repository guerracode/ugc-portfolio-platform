'use client';

import { Fragment, useState } from 'react';
import { normalizeSectionOrder, type PortfolioSectionId } from '@ugc/shared';
import Hero from './hero';
import FeaturedReels from './featured-reels';
import FeaturedPhotos from './featured-photos';
import Portfolio from './portfolio';
import Motion from './motion';
import ScrollGuide from './scroll-guide';
import ContactForm from './contact-form';
import { SocialIcon } from './social-icon';
import { useSite } from './site-provider';

export default function Page() {
  const { config } = useSite();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const { process, about, testimonials, contact, hero } = config;
  const ticker = hero.ticker;
  const orderedSections = normalizeSectionOrder(config.sectionOrder);

  function renderSection(id: PortfolioSectionId) {
    switch (id) {
      case 'ticker':
        return ticker.length > 0 ? (
          <div className="ticker" aria-hidden="true">
            <div className="ticker-track">
              {[...ticker, ...ticker].map((phrase, index) => (
                <span key={`${phrase}-${index}`} className="ticker-item">
                  {phrase} <i>✳</i>
                </span>
              ))}
            </div>
          </div>
        ) : null;

      case 'featuredReels':
        return <FeaturedReels />;

      case 'featuredPhotos':
        return <FeaturedPhotos />;

      case 'videos':
        return <Portfolio section="videos" />;

      case 'photography':
        return <Portfolio section="photography" />;

      case 'brands':
        return <Portfolio section="brands" />;

      case 'services':
        return <Portfolio section="services" />;

      case 'process':
        return (
          <section className="process section" id="proceso">
            <div className="section-heading" data-reveal>
              <p className="eyebrow">{process.eyebrow}</p>
              <h2>
                {process.titleLine1}
                <br />
                <em>{process.titleEmphasis}</em>
              </h2>
            </div>
            <div data-reveal>
              <p className="intro">{process.intro}</p>
              <ol className="steps">
                {process.steps.map((step) => (
                  <li key={step.number}>
                    <span>{step.number}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="small">{process.footnote}</p>
            </div>
          </section>
        );

      case 'about':
        return (
          <section id="sobre-mi" className="about section">
            <div className="about-visual" data-reveal>
              <div className="about-image">
                <img
                  src={about.imageUrl || '/images/daniela-lifestyle.webp'}
                  alt={about.imageAlt}
                  width="450"
                  height="798"
                  loading="lazy"
                />
              </div>
              <div className="about-accent-card">
                <img
                  src={about.accentImageUrl || '/images/daniela-camera.webp'}
                  alt={about.accentImageAlt}
                  width="482"
                  height="799"
                  loading="lazy"
                />
              </div>
            </div>

            <div className="about-copy" data-reveal>
              <p className="eyebrow">{about.eyebrow}</p>
              <h2>
                {about.titleLine1}
                <br />
                <em>{about.titleEmphasis}</em>
              </h2>
              <p className="intro">{about.intro}</p>
              {about.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              <ul className="about-highlights">
                {about.highlights.map((item) => (
                  <li key={item}>
                    <span aria-hidden="true">✦</span> {item}
                  </li>
                ))}
              </ul>
              <a className="text-link" href="#contacto">
                {about.ctaLabel} ↗
              </a>
            </div>
          </section>
        );

      case 'testimonials':
        return (
          <section className="testimonials section" id="testimonios">
            <div className="section-heading" data-reveal>
              <p className="eyebrow">{testimonials.eyebrow}</p>
              <h2>
                {testimonials.titleLine1}
                <br />
                <em>{testimonials.titleEmphasis}</em>
              </h2>
            </div>
            <div className="testimonial-grid" data-reveal>
              {testimonials.items.map((item) => (
                <blockquote key={item.id} className="testimonial-card">
                  <p className="testimonial-quote">“{item.quote}”</p>
                  <footer>
                    <strong>{item.author}</strong>
                    <span>
                      {item.role} · {item.brand}
                    </span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </section>
        );

      case 'contact':
        return (
          <section id="contacto" className="contact section">
            <div className="contact-inner" data-reveal>
              <p className="eyebrow">{contact.eyebrow}</p>
              <h2>
                {contact.titleLine1}
                <br />
                <em>{contact.titleEmphasis}</em>
              </h2>
              <p className="contact-desc">{contact.description}</p>
              <div className="contact-availability">{contact.availability}</div>
              <div className="contact-actions">
                <a
                  className="button"
                  href={`mailto:${contact.email}?subject=${encodeURIComponent(
                    `Colaboración UGC con ${hero.firstName} ${hero.lastName}`
                  )}`}
                >
                  {contact.email} <span aria-hidden="true">↗</span>
                </a>
                <button
                  type="button"
                  className="contact-copy-btn"
                  onClick={() => {
                    void navigator.clipboard?.writeText(contact.email);
                    setCopiedEmail(true);
                    setTimeout(() => setCopiedEmail(false), 2200);
                  }}
                >
                  {copiedEmail ? 'Correo copiado ✓' : 'Copiar correo'}
                </button>
              </div>
              <ContactForm />
              <div className="contact-socials">
                {contact.socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="social-label-row">
                      <SocialIcon name={s.icon} size={15} />
                      {s.label}
                    </span>
                    <em>{s.handle}</em>
                  </a>
                ))}
              </div>
              <p className="small contact-loc">{contact.location}</p>
            </div>
          </section>
        );
    }
  }

  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <main id="contenido">
        <Hero />
        {orderedSections
          .filter((item) => item.visible)
          .map((item) => (
            <Fragment key={item.id}>{renderSection(item.id)}</Fragment>
          ))}
      </main>

      <footer className="site-footer">
        <a className="monogram" href="#">
          {hero.brandMark}.
        </a>
        <p>
          {hero.firstName} {hero.lastName} · {contact.location}
        </p>
        <a href="#">Volver arriba ↑</a>
      </footer>
      <ScrollGuide />
      <Motion />
    </>
  );
}

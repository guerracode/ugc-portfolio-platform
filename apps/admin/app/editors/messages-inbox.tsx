'use client';

import { useState } from 'react';
import type { ContactMessageStatus } from '@ugc/shared';
import { Icon } from '../icons';
import type { ContactMessage } from '../cms-types';

const STATUS_LABELS: Record<ContactMessageStatus, string> = {
  unread: 'Sin leer',
  read: 'Leído',
  replied: 'Respondido',
  archived: 'Archivado',
};

export function MessagesInbox({
  messages,
  writable,
  busy,
  onRefresh,
  onSetStatus,
  onDelete,
}: {
  messages: ContactMessage[];
  writable: boolean;
  busy: boolean;
  onRefresh: () => void;
  onSetStatus: (id: string, status: ContactMessageStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | ContactMessageStatus>('all');

  const filtered = messages.filter((m) =>
    filter === 'all' ? m.status !== 'archived' : m.status === filter
  );
  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <div className="cms-stack">
      <div className="filter-bar" aria-label="Filtrar mensajes">
        {(
          [
            ['all', `Activos (${messages.filter((m) => m.status !== 'archived').length})`],
            ['unread', `Sin leer (${unreadCount})`],
            ['replied', 'Respondidos'],
            ['archived', 'Archivados'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={filter === id ? 'filter active' : 'filter'}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="text-button"
          style={{ marginLeft: 'auto' }}
          disabled={busy}
          onClick={onRefresh}
        >
          Actualizar bandeja
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="mail" size={28} />
          </span>
          <h2>
            {messages.length === 0
              ? 'Tu buzón de marcas está listo.'
              : 'No hay mensajes en esta vista.'}
          </h2>
          <p>
            Cada vez que una marca o cliente llene el formulario de contacto de tu portafolio, sus
            datos y mensaje llegarán aquí protegidos contra spam.
          </p>
        </div>
      ) : (
        <div className="inbox-list">
          {filtered.map((msg) => {
            const replyHref = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(
              `Re: Colaboración UGC${msg.brand ? ` — ${msg.brand}` : ''}`
            )}`;
            return (
              <article
                key={msg.id}
                className={`surface inbox-card${msg.status === 'unread' ? ' is-unread' : ''}`}
              >
                <div className="inbox-card-head">
                  <div>
                    <div className="inbox-sender">
                      <strong>{msg.name}</strong>
                      {msg.source === 'tarifario' ? (
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(168, 117, 128, 0.16)',
                            color: '#6b3d4a',
                            border: '1px solid rgba(168, 117, 128, 0.35)',
                          }}
                        >
                          Desde Tarifario
                        </span>
                      ) : (
                        <span className="badge neutral">Portafolio</span>
                      )}
                      {msg.brand && <span className="badge neutral">{msg.brand}</span>}
                      <span
                        className={`badge ${
                          msg.status === 'unread'
                            ? 'draft'
                            : msg.status === 'replied'
                              ? 'published'
                              : 'neutral'
                        }`}
                      >
                        {STATUS_LABELS[msg.status]}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center' }}>
                      <a className="inbox-email" href={replyHref}>
                        {msg.email}
                      </a>
                      {msg.phone && (
                        <>
                          <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>·</span>
                          <a
                            className="inbox-email"
                            href={
                              msg.phone.replace(/[^\d]/g, '').length >= 8
                                ? `https://wa.me/${msg.phone.replace(/[^\d]/g, '')}`
                                : `tel:${msg.phone}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            WhatsApp / Tel: {msg.phone} ↗
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                  <small className="inbox-date">
                    {new Date(msg.createdAt.replace(' ', 'T') + 'Z').toLocaleString('es-MX', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </small>
                </div>

                {(msg.service || msg.budget) && (
                  <div className="inbox-meta">
                    {msg.service && <span>Servicio: <strong>{msg.service}</strong></span>}
                    {msg.budget && <span>Presupuesto: <strong>{msg.budget}</strong></span>}
                  </div>
                )}

                <p className="inbox-body">{msg.message}</p>

                <div className="card-actions">
                  <a
                    href={replyHref}
                    className="button primary"
                    style={{ minHeight: 36, padding: '8px 14px' }}
                    onClick={() => {
                      if (writable && msg.status !== 'replied') {
                        onSetStatus(msg.id, 'replied');
                      }
                    }}
                  >
                    <Icon name="mail" size={15} />
                    Responder por correo ↗
                  </a>
                  {writable && msg.status === 'unread' && (
                    <button
                      type="button"
                      className="text-button"
                      disabled={busy}
                      onClick={() => onSetStatus(msg.id, 'read')}
                    >
                      Marcar leído
                    </button>
                  )}
                  {writable && msg.status !== 'archived' && (
                    <button
                      type="button"
                      className="text-button"
                      disabled={busy}
                      onClick={() => onSetStatus(msg.id, 'archived')}
                    >
                      Archivar
                    </button>
                  )}
                  {writable && (
                    <button
                      type="button"
                      className="icon-button danger"
                      disabled={busy}
                      aria-label={`Eliminar mensaje de ${msg.name}`}
                      onClick={() => onDelete(msg.id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

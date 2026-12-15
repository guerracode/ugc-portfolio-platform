'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon, type IconName } from './icons';
import { MediaPreview } from './media-preview';
import { ProjectEditor } from './project-editor';
import { sendPartWithRecovery,completeWithRecovery,DEFAULT_SITE_CONFIG,type UploadAcknowledgement,type SiteConfig,type ContactMessageStatus } from '@ugc/shared';
import { fileSize, newSlug, statusLabels, type Overview, type Project, type Category, type Media, type ContactMessage, type Notice } from './cms-types';
import { DesignEditor } from './editors/design-editor';
import { PortfolioBuilder } from './editors/portfolio-builder';
import { TarifarioEditor } from './editors/tarifario-editor';
import { MessagesInbox } from './editors/messages-inbox';
import { DomainWizard } from './editors/domain-wizard';

type View = 'home' | 'portfolio' | 'messages' | 'media' | 'design' | 'tarifario' | 'profile';
const navigation: { id: View; name: string; icon: IconName }[] = [
  { id: 'home', name: 'Inicio', icon: 'home' },
  { id: 'portfolio', name: 'Mi Portafolio', icon: 'projects' },
  { id: 'media', name: 'Fotos y vídeos', icon: 'media' },
  { id: 'design', name: 'Diseño y estilo', icon: 'spark' },
  { id: 'tarifario', name: 'Tarifario privado', icon: 'file' },
  { id: 'profile', name: 'Mi perfil', icon: 'user' },
  { id: 'messages', name: 'Mensajes', icon: 'mail' },
];
const headings: Record<View, [string, string]> = {
  home: ['Un espacio para lo que creas.', 'Organiza tu contenido y dale forma a tu portafolio, a tu ritmo.'],
  portfolio: ['Edita tu portafolio sección por sección.', 'Ordena, oculta y edita textos, etiquetas, fotos, videos y proyectos en el orden real de tu página.'],
  messages: ['Buzón de marcas y contactos.', 'Todas las personas y marcas que llenan el formulario de tu portafolio llegan aquí.'],
  media: ['Tus fotos y vídeos.', 'Guarda aquí tus archivos. Después úsalos en tu Hero, Reels, Fotos destacadas o proyectos.'],
  design: ['Colores, tipografía y movimiento.', 'Personaliza la identidad visual y las animaciones de tu portafolio.'],
  tarifario: ['Tu tarifario privado.', 'Actualiza precios, paquetes, extras y planes mensuales de tu ruta /tarifario.'],
  profile: ['Hazlo tuyo.', 'Tu nombre, tu presentación y la visibilidad general de tu portafolio.'],
};
const errorMessages: Record<number, string> = {
  400: 'Revisa los campos, el formato y el tamaño del archivo.', 403: 'No tienes permisos para esta acción o este portafolio.',
  404: 'Este elemento ya no está disponible.', 409: 'No se pudo completar. Revisa el espacio disponible o las cargas pendientes.',
  413: 'El archivo supera el tamaño permitido.', 422: 'El archivo no coincide con su formato o tamaño. Elimina la carga pendiente e inténtalo de nuevo.',
  503: 'El almacenamiento no está disponible por ahora. Inténtalo de nuevo en un momento.',
};
function UploadDialog({ busy, progress, notice, onClose, onUpload }: { busy: boolean; progress: number; notice: Notice; onClose: () => void; onUpload: (file: File, alt: string) => Promise<string | undefined> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File | null>(null), [alt, setAlt] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); if (file && await onUpload(file, alt)) onClose(); }
  return <dialog ref={dialog} className="editor-dialog upload-dialog" aria-labelledby="upload-title" onCancel={e => { if (busy) e.preventDefault(); else onClose(); }}>
    <div className="dialog-header"><div><span className="eyebrow">PRIMERO, TU CONTENIDO</span><h2 id="upload-title">Sube algo que te represente.</h2></div><button className="icon-button" disabled={busy} onClick={onClose} aria-label="Cerrar carga"><Icon name="close"/></button></div>
    <form onSubmit={submit}><div className="dialog-body"><p className="muted">Una foto, un vídeo de producto, una colaboración… Subir un archivo no lo publica: solo lo guarda para ti.</p>
      {notice?.tone === 'error' && <p className="notice error" role="alert">{notice.text}</p>}
      <label className="dropzone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy) setFile(e.dataTransfer.files[0] ?? null); }}>
        <span className="upload-symbol"><Icon name={file ? 'check' : 'upload'} size={27}/></span><strong>{file ? file.name : 'Arrastra tu archivo aquí'}</strong><span>{file ? `${fileSize(file.size)} · Haz clic si quieres cambiarlo` : 'o haz clic para elegir una foto o un vídeo'}</span><small>MP4 / WebM hasta 300 MB · JPG / PNG / WebP hasta 15 MB</small>
        <input type="file" aria-label="Elegir archivo" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)}/>
      </label>
      <p className="notice info"><strong>Tip de rendimiento:</strong> optimiza o comprime tus vídeos antes de subirlos (MP4 en 1080p suele pesar entre 10 y 40 MB) para que tu portafolio cargue rápido en celulares.</p><label>¿Qué se ve en el archivo? <span className="optional">opcional</span><input value={alt} onChange={e => setAlt(e.target.value)} placeholder="Ej. Una crema hidratante sobre una mesa" maxLength={500}/><small>Esta descripción ayuda a quienes usan lectores de pantalla.</small></label>
      {busy && <div className="upload-progress" role="status"><progress aria-label="Avance de la carga" max={100} value={progress}/><span>{progress === 100 ? 'Preparando tu archivo…' : `Subiendo… ${progress}%`}</span></div>}
    </div><footer className="dialog-footer"><button className="button secondary" type="button" disabled={busy} onClick={onClose}>Cancelar</button><button className="button primary" disabled={busy || !file}><Icon name="upload" size={17}/>{busy ? 'Subiendo…' : 'Guardar en mis archivos'}</button></footer></form>
  </dialog>;
}
function EditMediaDialog({
  media,
  api,
  busy,
  progress,
  notice,
  onClose,
  onRename,
  onReplace,
}: {
  media: Media;
  api: string;
  busy: boolean;
  progress: number;
  notice: Notice;
  onClose: () => void;
  onRename: (id: string, filename: string, alt: string) => Promise<boolean>;
  onReplace: (oldId: string, file: File, alt: string) => Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [filename, setFilename] = useState(media.filename || '');
  const [alt, setAlt] = useState(media.alt || '');
  const [replacement, setReplacement] = useState<File | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (replacement) {
      if (await onReplace(media.id, replacement, alt)) onClose();
      return;
    }
    if (filename.trim() && (await onRename(media.id, filename.trim(), alt))) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialog}
      className="editor-dialog upload-dialog"
      aria-labelledby="edit-media-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <span className="eyebrow">BIBLIOTECA DE ARCHIVOS</span>
          <h2 id="edit-media-title">Editar archivo</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Cerrar edición"
        >
          <Icon name="close" />
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="dialog-body">
          {notice?.tone === 'error' && (
            <p className="notice error" role="alert">
              {notice.text}
            </p>
          )}
          <div className="cover-preview" style={{ width: '100%', height: 180 }}>
            <MediaPreview media={media} api={api} controls />
          </div>
          <label>
            Nombre del archivo
            <input
              value={filename}
              disabled={busy || !!replacement}
              onChange={(e) => setFilename(e.target.value)}
              required={!replacement}
              maxLength={180}
            />
          </label>
          <label>
            Descripción (texto alternativo)
            <input
              value={alt}
              disabled={busy}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Ej. Reel de skincare con luz natural"
              maxLength={500}
            />
          </label>
          <label className="dropzone compact">
            <Icon name={replacement ? 'check' : 'upload'} size={22} />
            <strong>
              {replacement
                ? `Se reemplazará por: ${replacement.name}`
                : 'Opcional: reemplazar este archivo por uno nuevo'}
            </strong>
            <span>Haz clic para subir una versión nueva ({media.kind === 'video' ? 'MP4 / WebM hasta 300 MB' : 'JPG / PNG / WebP hasta 15 MB'})</span>
            <input
              type="file"
              disabled={busy}
              accept={
                media.kind === 'video'
                  ? 'video/mp4,video/webm'
                  : 'image/jpeg,image/png,image/webp'
              }
              onChange={(e) => setReplacement(e.target.files?.[0] ?? null)}
            />
          </label>
          {media.kind === 'video' && (
            <p className="notice info">
              <strong>Tip:</strong> optimiza o comprime tus vídeos antes de subirlos (MP4 en 1080p) para que tu portafolio cargue rápido.
            </p>
          )}
          {busy && (
            <div className="upload-progress" role="status">
              <progress aria-label="Avance" max={100} value={progress} />
              <span>{progress === 100 ? 'Guardando…' : `Subiendo… ${progress}%`}</span>
            </div>
          )}
        </div>
        <footer className="dialog-footer">
          <button
            className="button secondary"
            type="button"
            disabled={busy}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button className="button primary" disabled={busy}>
            <Icon name="check" size={17} />
            {busy ? 'Guardando…' : replacement ? 'Reemplazar archivo' : 'Guardar cambios'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export default function Cms({ api, onExpired, onBusy }: { api: string; onExpired: () => void; onBusy: (busy: boolean) => void }) {
  const [data, setData] = useState<Overview | null>(null), [view, setView] = useState<View>('home');
  const [notice, setNotice] = useState<Notice>(null), [busy, setBusy] = useState(false), [progress, setProgress] = useState(0);
  const [editor, setEditor] = useState<{ project: Project | null; mediaId: string; kindFilter?: 'video' | 'image' | undefined } | null>(null), [showUpload, setShowUpload] = useState(false);
  const [editingMedia, setEditingMedia] = useState<Media | null>(null);
  const [showDomainWizard, setShowDomainWizard] = useState(false);
  const [mediaFilter, setMediaFilter] = useState('all');
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG), [siteDirty, setSiteDirty] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const operationLock = useRef(false);
  async function request<T>(path: string, body?: object | Blob): Promise<T> {
    let response:Response;
    try { response = await fetch(`${api}/api/private/cms${path}`, { signal:AbortSignal.timeout(body instanceof Blob?120000:20000),credentials: 'include', cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': body instanceof Blob ? 'application/octet-stream' : 'application/json' }, body: body instanceof Blob ? body : JSON.stringify(body) } : {}) }); }
    catch { throw new Error('La conexión se interrumpió. Revisa tu conexión e inténtalo de nuevo.'); }
    if (response.status === 401) { onExpired(); throw new Error('Tu sesión terminó. Inicia sesión de nuevo.'); }
    if (!response.ok) { if (response.status === 403) {setData(null);setEditor(null);setShowUpload(false);} throw new Error(errorMessages[response.status] ?? 'No se pudo completar. Inténtalo de nuevo.'); }
    return response.json() as Promise<T>;
  }
  async function refresh() {
    const [next, cfg, inbox] = await Promise.all([
      request<Overview>('/overview'),
      request<{ config: SiteConfig | null }>('/site-config').catch(() => ({ config: null })),
      request<{ messages: ContactMessage[] }>('/messages').catch(() => ({ messages: [] })),
    ]);
    setData(next);
    if (cfg.config) setSiteConfig(cfg.config);
    else setSiteConfig(DEFAULT_SITE_CONFIG);
    setMessages(inbox.messages);
    setSiteDirty(false);
    return next;
  }
  useEffect(() => { void refresh().catch(e => setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'No pudimos cargar tu contenido.' })); }, []);
  async function operation<T>(work: () => Promise<T>, success: string): Promise<T | undefined> {
    if (operationLock.current) return undefined;
    operationLock.current = true; setBusy(true); onBusy(true); setNotice(null);setProgress(0);
    try {
      const result = await work();
      try { await refresh(); setNotice({ tone: 'success', text: success }); }
      catch { setNotice({ tone: 'info', text: 'Tus cambios se guardaron, pero no pudimos actualizar la lista. Recarga la página antes de volver a guardar.' }); }
      return result;
    }
    catch (e) {
      // A failed upload may have reserved space. Refresh so the user can see
      // and clean that record rather than being stuck with a stale counter.
      let updated=true;try{await refresh();}catch{updated=false;}
      setNotice({ tone: 'error', text: (e instanceof Error ? e.message : 'Inténtalo de nuevo.')+(updated?'':' Recarga la página para revisar tus archivos y espacio reservado.') });return undefined;
    }
    finally { operationLock.current = false; setBusy(false); onBusy(false); }
  }
  function navigate(next: View) { if (!busy) { setView(next); setNotice(null); } }
  function newProject(mediaId = '', kindFilter?: 'video' | 'image') { setNotice(null); setEditor({ project: null, mediaId, kindFilter }); }
  async function uploadFile(file: File, alt: string, cover = false) {
    const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' };
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '', mime = file.type || types[extension] || '';
    const problem = !types[extension] || mime !== types[extension] ? 'Este formato no es compatible. Usa MP4, WebM, JPG, PNG o WebP.'
      : cover && !mime.startsWith('image/') ? 'Para la portada necesitas una imagen, no un vídeo.'
      : file.size > (mime.startsWith('video/') ? 300000000 : 15000000) ? 'El archivo es demasiado grande. Vídeos: hasta 300 MB (te recomendamos optimizarlos antes de subirlos). Imágenes: hasta 15 MB.'
      : !file.size ? 'El archivo está vacío. Elige otro.' : data && file.size > data.storage.quota - data.storage.used ? 'No tienes suficiente espacio. Elimina archivos que ya no uses o limpia las cargas pendientes.' : '';
    if (problem) { setNotice({ tone: 'error', text: problem }); return undefined; }
    return operation(async () => {
      setProgress(0);
      const permit = await request<{ id: string; partBytes: number }>('/uploads', { filename: file.name, mime, size: file.size, alt, purpose: cover ? 'thumbnail' : 'asset' });
      const recovery={inspect:()=>request<UploadAcknowledgement>(`/uploads/${permit.id}`),pause:()=>new Promise<void>(resolve=>setTimeout(resolve,400))};
      for (let offset = 0, part = 1; offset < file.size; offset += permit.partBytes, part++) {
        await sendPartWithRecovery(part,()=>request(`/uploads/${permit.id}/parts/${part}`, file.slice(offset, offset + permit.partBytes)),recovery); setProgress(Math.round(Math.min(file.size, offset + permit.partBytes) * 100 / file.size));
      }
      await completeWithRecovery(()=>request(`/uploads/${permit.id}/complete`, {}),recovery);
      // Preserve the confirmed file if only the subsequent overview read fails.
      setData(previous=>previous?{...previous,media:[...previous.media.filter(m=>m.id!==permit.id),{id:permit.id,filename:file.name,kind:mime.startsWith('video/')?'video':'image',size:file.size,state:'ready',alt,purpose:cover?'thumbnail':'asset'}],storage:{...previous.storage,used:previous.storage.used+file.size}}:previous);
      return permit.id;
    }, 'Archivo guardado. Ya puedes usarlo en un proyecto.');
  }
  async function saveProject(body: Omit<Project, 'id'>, id?: string) {
    return await operation(() => request(id ? `/projects/${id}` : '/projects', body), body.status === 'published' ? 'Tu proyecto ya está publicado.' : 'Proyecto guardado. Puedes publicarlo cuando quieras.') !== undefined;
  }
  function remove(path: string, question: string) { if (window.confirm(question)) void operation(() => request(path, {}), 'Elemento eliminado.'); }
  async function togglePublication(project: Project) {
    if (project.status !== 'published' && data?.storage.status !== 'published') { setView('profile'); setNotice({ tone: 'info', text: 'Primero activa tu portafolio desde «Visibilidad de mi página». Después podrás publicar tus proyectos.' }); return; }
    const { id, ...body } = project;
    await operation(() => request(`/projects/${id}`, { ...body, status: project.status === 'published' ? 'draft' : 'published' }), project.status === 'published' ? 'Proyecto oculto. Solo tu equipo puede verlo.' : 'Proyecto publicado en tu portafolio.');
  }
  async function saveInlineCategory(name: string, visible: boolean, existing?: Category) {
    const result = await operation(
      () =>
        request<{ id: string }>(existing ? `/categories/${existing.id}` : '/categories', {
          slug: existing?.slug ?? newSlug(name),
          name: name.trim(),
          status: visible ? 'published' : 'draft',
          sortOrder: existing?.sortOrder ?? data?.categories.length ?? 0,
        }),
      'Etiqueta guardada.'
    );
    return result?.id;
  }
  async function renameMedia(id: string, filename: string, alt: string) {
    return (await operation(() => request(`/media/${id}`, { filename, alt }), 'Archivo actualizado.')) !== undefined;
  }
  async function replaceMedia(oldId: string, file: File, alt: string) {
    const uploadedId = await uploadFile(file, alt, false);
    if (!uploadedId) return false;
    await operation(() => request(`/media/${oldId}/delete`, {}), 'Archivo reemplazado.');
    return true;
  }
  function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const slugValue = String(f.get('slug') ?? '').trim().toLowerCase();
    void operation(
      () =>
        request('/profile', {
          displayName: f.get('displayName'),
          headline: f.get('headline'),
          bio: f.get('bio'),
          status: f.has('visible') ? 'published' : 'draft',
          ...(slugValue ? { slug: slugValue } : {}),
        }),
      'Tu perfil y URL personalizada se actualizaron.'
    );
  }
  async function saveCustomDomain(domain: string) {
    if (!data) return false;
    return (
      (await operation(
        () =>
          request('/profile', {
            displayName: data.storage.displayName,
            headline: data.storage.headline,
            bio: data.storage.bio,
            status: data.storage.status,
            customDomain: domain,
          }),
        domain
          ? `Dominio ${domain} guardado. Sigue los pasos DNS para activarlo.`
          : 'Dominio propio desconectado.'
      )) !== undefined
    );
  }
  const portfolioBase = (process.env.NEXT_PUBLIC_PORTFOLIO_BASE_URL ?? 'http://localhost:3002').replace(/\/$/, '');
  const currentSlug = data?.storage.slug ?? 'daniela-morales';
  const defaultPortfolioUrl = `${portfolioBase}/${currentSlug}`;
  const defaultTarifarioUrl = `${portfolioBase}/${currentSlug}/tarifario`;
  const customDomainUrl = data?.customDomain?.hostname ? `https://${data.customDomain.hostname}` : null;
  function updateSiteConfig(next: SiteConfig) { setSiteConfig(next); setSiteDirty(true); }
  function saveSiteConfig() { void operation(() => request('/site-config', siteConfig), 'Cambios guardados y sincronizados con tu portafolio.'); }
  function setMessageStatus(id: string, status: ContactMessageStatus) { void operation(() => request(`/messages/${id}/status`, { status }), 'Estado del mensaje actualizado.'); }
  const isConfigView = view === 'design' || view === 'portfolio' || view === 'tarifario';
  const writable = !!data && ['owner', 'editor'].includes(data.role);
  const mediaById = new Map((data?.media ?? []).map(m => [m.id, m]));
  const publishedReels = data?.projects.filter(p => p.status === 'published' && mediaById.get(p.mediaId ?? '')?.kind === 'video').length ?? 0;
  const publishedPhotos = data?.projects.filter(p => p.status === 'published' && mediaById.get(p.mediaId ?? '')?.kind === 'image').length ?? 0;
  const ready = data?.media.filter(m => m.state === 'ready' && m.purpose !== 'thumbnail') ?? [];
  function projectCards(projects: Project[]) {
    return <div className="project-grid">{projects.map(p => <article className="project-card" key={p.id}>
      <div className="project-cover"><MediaPreview media={data?.media.find(m => m.id === (p.thumbnailId || p.mediaId))} api={api}/><span className={`badge ${p.status}`}>{statusLabels[p.status]}</span></div>
      <div className="project-card-body"><span className="card-category">{data?.categories.find(c => c.id === p.categoryId)?.name ?? 'Sin categoría'}</span><h3>{p.title}</h3><p>{p.description || 'Una historia por contar.'}</p>{writable && <div className="card-actions"><button disabled={busy} className="text-button" onClick={() => { setNotice(null); setEditor({ project: p, mediaId: p.mediaId ?? '' }); }}><Icon name="edit" size={15}/>Editar</button><button disabled={busy} className="text-button" onClick={() => void togglePublication(p)}>{p.status === 'published' ? 'Ocultar' : 'Publicar'}<Icon name="arrow" size={14}/></button><button disabled={busy} className="icon-button danger" onClick={() => remove(`/projects/${p.id}/delete`, '¿Eliminar este proyecto? Tus fotos y vídeos seguirán en la biblioteca.')} aria-label={`Eliminar ${p.title}`}><Icon name="trash" size={16}/></button></div>}</div>
    </article>)}</div>;
  }
  return <div className="workspace"><aside className="workspace-sidebar"><div className="sidebar-top"><span className="eyebrow">TU ESTUDIO</span><nav aria-label="Panel de creadora">{navigation.map(n => <button key={n.id} className={view === n.id ? 'nav-item active' : 'nav-item'} aria-current={view === n.id ? 'page' : undefined} onClick={() => navigate(n.id)} disabled={busy}><Icon name={n.icon}/>{n.name}{n.id === 'portfolio' && !!data?.projects.length && <span className="nav-count">{data.projects.length}</span>}{n.id === 'messages' && !!(data?.unreadMessages) && <span className="nav-count nav-count-alert">{data.unreadMessages}</span>}</button>)}</nav></div>
    <div className="sidebar-bottom"><div className="sidebar-tip"><Icon name="spark" size={23}/><strong>Pequeños pasos.<br/>Grandes historias.</strong><p>No tienes que publicarlo todo hoy. Empieza con tu mejor trabajo.</p></div>{data && <div className="storage-mini"><div><span>Tu espacio</span><strong>{fileSize(data.storage.used)} / {fileSize(data.storage.quota)}</strong></div><progress aria-label="Espacio utilizado" max={Math.max(1, data.storage.quota)} value={data.storage.used}/><small>Incluye cargas pendientes.</small></div>}</div></aside>
    <main className="workspace-main"><div className="page-heading"><div><div className="eyebrow">{data?.storage.displayName ?? 'TU PORTAFOLIO'} / {navigation.find(n => n.id === view)?.name}</div><h1>{headings[view][0]}</h1><p>{headings[view][1]}</p></div>{writable && isConfigView ? <button className="button primary" disabled={busy} onClick={saveSiteConfig}><Icon name="check" size={18}/>{busy ? 'Guardando…' : siteDirty ? 'Guardar cambios *' : 'Guardar cambios'}</button> : writable && view === 'media' && <button className="button primary" disabled={busy} onClick={() => { setNotice(null); setShowUpload(true); }}><Icon name="upload" size={18}/>Subir archivos</button>}</div>
    {notice && !editor && !showUpload && <p className={`notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>{notice.tone === 'success' && <Icon name="check" size={17}/>} {notice.text}</p>}
    {!data ? <div className="empty-state"><Icon name="spark" size={28}/><h2>{notice?.tone === 'error' ? 'No pudimos abrir tu contenido.' : 'Preparando tu espacio…'}</h2>{notice?.tone === 'error' && <button className="button secondary" onClick={() => void refresh().catch(e => setNotice({ tone: 'error', text: e.message }))}>Reintentar</button>}</div> : <>
      {view === 'home' && <>
        <section className="welcome-card"><div><span className="eyebrow">DETRÁS DE CADA MARCA, TU MIRADA</span><h2>Tu creatividad merece<br/>un lugar propio.</h2><p>Convierte tus fotos, vídeos y colaboraciones en un portafolio que hable por ti.</p><button className="button primary" disabled={busy} onClick={() => navigate('portfolio')}>Editar mi portafolio<Icon name="arrow" size={18}/></button></div><div className="hero-art" aria-hidden="true"><div className="art-orbit"/><div className="art-card back"><span>CREATED BY YOU</span><div className="art-disc"/></div><div className="art-card front"><Icon name="spark" size={38}/><em>make<br/>it yours.</em><span>TU MIRADA LO CAMBIA TODO ↗</span></div><span className="art-sticker">ideas en<br/>movimiento</span></div></section>
        <div className="stats-grid"><div className="stat-card"><span className="stat-icon lilac"><Icon name="video"/></span><div><strong>{publishedReels}</strong><span>Reels publicados</span></div></div><div className="stat-card"><span className="stat-icon green"><Icon name="media"/></span><div><strong>{publishedPhotos}</strong><span>Fotografías publicadas</span></div></div><div className="stat-card"><span className="stat-icon peach"><Icon name="file"/></span><div><strong>{ready.length}</strong><span>Archivos en tu biblioteca</span></div></div></div>
        <div className="section-heading"><div><h2>De archivo a portafolio, sin complicaciones.</h2><p>Tres pasos para que sepas exactamente qué hacer.</p></div></div>
        <div className="guide-grid">{[
          { number: '01', title: 'Sube tus fotos y vídeos', text: 'Guarda tus archivos en «Fotos y vídeos» para usarlos en cualquier sección.', target: 'media' as View, icon: 'upload' as IconName },
          { number: '02', title: 'Arma tu portafolio', text: 'Ordena secciones, edita textos, fotos animadas, reels destacados y fotografías.', target: 'portfolio' as View, icon: 'projects' as IconName },
          { number: '03', title: 'Personaliza diseño y tarifario', text: 'Cambia colores, tipografía, animaciones y precios de tu /tarifario.', target: 'design' as View, icon: 'spark' as IconName },
        ].map(s => <button className="guide-card" key={s.number} disabled={busy} onClick={() => navigate(s.target)}><div><span>{s.number}</span><Icon name={s.icon} size={21}/></div><h3>{s.title}</h3><p>{s.text}</p><span className="guide-link">Vamos allá <Icon name="arrow" size={15}/></span></button>)}</div>
        <div className="section-heading"><div><h2>Tus reels y fotografías recientes</h2><p>Un vistazo a las piezas más recientes de tu portafolio.</p></div><button className="text-button" onClick={() => navigate('portfolio')}>Ir a Mi Portafolio<Icon name="arrow" size={16}/></button></div>
        {data.projects.length ? projectCards(data.projects.slice(0, 3)) : <div className="empty-state small"><span className="empty-icon"><Icon name="projects" size={26}/></span><h3>Aquí empieza tu próxima historia.</h3><p>Agrega tus reels y fotografías directamente desde «Mi Portafolio».</p>{writable && <button className="button secondary" onClick={() => navigate('portfolio')}><Icon name="plus" size={17}/>Ir a Mi Portafolio</button>}</div>}
      </>}
      {view === 'portfolio' && (
        <PortfolioBuilder
          config={siteConfig}
          data={data}
          api={api}
          writable={writable}
          busy={busy}
          onChange={updateSiteConfig}
          onNewProject={(kind) => newProject('', kind)}
          onEditProject={(p, kind) => { setNotice(null); setEditor({ project: p, mediaId: p.mediaId ?? '', kindFilter: kind }); }}
          onToggleProject={(p) => void togglePublication(p)}
          onDeleteProject={(p) => remove(`/projects/${p.id}/delete`, '¿Eliminar este proyecto? Tus fotos y vídeos seguirán en la biblioteca.')}
          onSaveCategory={async (name, visible, existing) => (await saveInlineCategory(name, visible, existing)) !== undefined}
          onDeleteCategory={(c) => remove(`/categories/${c.id}/delete`, '¿Eliminar esta etiqueta? Tus proyectos no se eliminarán.')}
        />
      )}
      {view === 'messages' && (
        <MessagesInbox
          messages={messages}
          writable={writable}
          busy={busy}
          onRefresh={() => void refresh()}
          onSetStatus={setMessageStatus}
          onDelete={(id) => remove(`/messages/${id}/delete`, '¿Eliminar este mensaje de tu buzón?')}
        />
      )}
      {view === 'media' && <>
        <div className="library-note"><Icon name="file"/><p><strong>Tu biblioteca de archivos.</strong> Aquí subes, renombras o reemplazas tus fotos y vídeos. Para colocarlos en tu portafolio, elígelos directamente desde cada sección en «Mi Portafolio».</p></div>
        <div className="filter-bar" aria-label="Filtrar archivos">{[['all', 'Todos'], ['video', 'Vídeos'], ['image', 'Fotos']].map(([v, label]) => <button key={v} className={mediaFilter === v ? 'filter active' : 'filter'} aria-pressed={mediaFilter === v} onClick={() => setMediaFilter(v!)}>{label}</button>)}<span>{fileSize(data.storage.used)} utilizados</span></div>
        {data.media.filter(m => m.purpose !== 'thumbnail').length ? <div className="library-grid">{data.media.filter(m => m.purpose !== 'thumbnail' && (mediaFilter === 'all' || m.kind === mediaFilter)).map(m => <article key={m.id} className="library-card"><div className="library-preview"><MediaPreview media={m} api={api} controls/><span className="media-kind"><Icon name={m.kind === 'video' ? 'video' : 'media'} size={13}/>{m.kind === 'video' ? 'Vídeo' : 'Imagen'}</span></div><div className="library-card-body"><h3 className="truncate" title={m.filename}>{m.filename || 'Archivo anterior'}</h3><p>{fileSize(m.size)} <span>·</span> {m.state === 'ready' ? 'Listo para usar' : m.state === 'legacy' ? 'Archivo anterior' : 'Carga pendiente de limpiar'}</p>{writable && <div className="card-actions">{m.state === 'ready' && <button className="text-button" disabled={busy} onClick={() => { setNotice(null); setEditingMedia(m); }}><Icon name="edit" size={14}/>Editar / Cambiar</button>}{m.state !== 'legacy' && <button className="icon-button danger" disabled={busy} onClick={() => remove(`/media/${m.id}/delete`, '¿Eliminar este archivo? También se quitará de las secciones que lo usan.')} aria-label={`Eliminar ${m.filename}`}><Icon name="trash" size={16}/></button>}</div>}</div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name="upload" size={29}/></span><h2>Trae tus ideas a este espacio.</h2><p>Sube una foto de producto, un vídeo UGC o un logo de marca. Tus archivos se guardan de forma privada.</p>{writable && <button className="button primary" onClick={() => { setNotice(null); setShowUpload(true); }}><Icon name="upload" size={17}/>Subir mi primer archivo</button>}<small>Vídeos hasta 100 MB · Imágenes hasta 15 MB</small></div>}
        {writable && data.media.some(m => !['ready', 'legacy'].includes(m.state)) && <div className="cleanup-note"><p>¿Alguna carga no terminó? Puedes recuperar el espacio de las cargas fallidas o caducadas.</p><button className="button secondary" disabled={busy} onClick={() => void operation(async () => { const r = await request<{ failed: number }>('/cleanup', {}); if (r.failed) throw new Error('Algunas cargas siguen pendientes. Inténtalo de nuevo en unos minutos.'); return r; }, 'Cargas revisadas. Las que siguen activas pueden necesitar unos minutos.')} >Limpiar cargas pendientes</button></div>}
      </>}
      {view === 'design' && <DesignEditor theme={siteConfig.theme} disabled={!writable || busy} onChange={(theme) => updateSiteConfig({ ...siteConfig, theme })} />}
      {view === 'tarifario' && <TarifarioEditor tarifario={siteConfig.tarifario} disabled={!writable || busy} onChange={(tarifario) => updateSiteConfig({ ...siteConfig, tarifario })} />}
      {view === 'profile' && (
        <section className="surface profile-surface">
          <div className="profile-intro">
            <span className="profile-avatar">
              {data.storage.displayName.slice(0, 1).toUpperCase()}
            </span>
            <h2>{data.storage.displayName}</h2>
            <span
              className={`badge ${
                data.storage.status === 'published' ? 'published' : 'draft'
              }`}
            >
              {data.storage.status === 'published' ? 'Portafolio visible' : 'Portafolio oculto'}
            </span>
            <p>Tu presentación, tu enlace público y tu dominio propio.</p>
            <div className="url-links-box">
              <span className="eyebrow">TUS ENLACES DIRECTOS</span>
              <a href={defaultPortfolioUrl} target="_blank" rel="noopener noreferrer">
                Portafolio ↗<small>{defaultPortfolioUrl}</small>
              </a>
              <a href={defaultTarifarioUrl} target="_blank" rel="noopener noreferrer">
                Tarifario privado ↗<small>{defaultTarifarioUrl}</small>
              </a>
              {customDomainUrl && (
                <a href={customDomainUrl} target="_blank" rel="noopener noreferrer">
                  Dominio propio ↗<small>{customDomainUrl}</small>
                </a>
              )}
            </div>
          </div>
          {data.role === 'owner' ? (
            <form key={`${currentSlug}-${data.customDomain?.hostname ?? ''}`} onSubmit={saveProfile} className="profile-form">
              <label>
                Tu nombre público
                <input
                  name="displayName"
                  defaultValue={data.storage.displayName}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Una frase que te represente
                <input
                  name="headline"
                  defaultValue={data.storage.headline}
                  placeholder="Creo contenido que se siente real."
                  maxLength={300}
                />
              </label>
              <label>
                Un poco sobre ti
                <textarea
                  name="bio"
                  defaultValue={data.storage.bio}
                  rows={4}
                  placeholder="Tu estilo, tus intereses y lo que hace único tu contenido."
                  maxLength={5000}
                />
              </label>

              <div className="url-settings-card">
                <span className="eyebrow">DIRECCIÓN WEB Y DOMINIO PROPIO</span>
                <label>
                  Tu enlace personalizado (slug)
                  <div className="slug-input-row">
                    <span>{portfolioBase.replace(/^https?:\/\//, '')}/</span>
                    <input
                      name="slug"
                      defaultValue={currentSlug}
                      required
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      maxLength={80}
                      placeholder="daniela-morales"
                    />
                  </div>
                  <small>
                    Solo minúsculas, números y guiones. Tu tarifario usará automáticamente{' '}
                    <code>/{currentSlug}/tarifario</code>.
                  </small>
                </label>

                <div className="domain-cta-box">
                  <div>
                    <strong>Dominio propio</strong>
                    <small>
                      {data.customDomain?.hostname
                        ? `Conectado: ${data.customDomain.hostname}`
                        : 'Usa tu propio dominio (ej. danielamorales.com) en lugar del enlace estándar.'}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busy}
                    onClick={() => setShowDomainWizard(true)}
                  >
                    {data.customDomain?.hostname
                      ? 'Ver instrucciones / Cambiar'
                      : 'Configurar dominio propio'}
                  </button>
                </div>
              </div>

              <label className="visibility-switch">
                <input
                  type="checkbox"
                  name="visible"
                  defaultChecked={data.storage.status === 'published'}
                />
                <span>
                  <strong>Mostrar mi portafolio en internet</strong>
                  <small>
                    Solo se mostrarán los reels y fotos que hayas publicado. Tus borradores siguen
                    siendo privados.
                  </small>
                </span>
              </label>
              <div className="form-actions">
                <button className="button primary" disabled={busy}>
                  {busy ? 'Guardando…' : 'Guardar mi perfil'}
                  <Icon name="check" size={17} />
                </button>
              </div>
            </form>
          ) : (
            <div>
              <p>{data.storage.headline}</p>
              <p>{data.storage.bio}</p>
              <p className="notice info">
                Solo la titular del portafolio puede editar esta presentación, su URL y su dominio.
              </p>
            </div>
          )}
        </section>
      )}
    </>}
    <footer className="workspace-footer"><span>Hecho para darle espacio a tu creatividad.</span><span>BaseLink Studio <Icon name="spark" size={12}/></span></footer></main>
    {editor && data && <ProjectEditor project={editor.project} initialMediaId={editor.mediaId} kindFilter={editor.kindFilter} data={data} api={api} busy={busy} notice={notice} progress={progress} onClose={() => { setEditor(null); setView('portfolio'); }} onSave={saveProject} onUpload={uploadFile} onCreateCategory={(name) => saveInlineCategory(name, true)}/>}
    {editingMedia && <EditMediaDialog media={editingMedia} api={api} busy={busy} progress={progress} notice={notice} onClose={() => setEditingMedia(null)} onRename={renameMedia} onReplace={replaceMedia}/>}
    {showDomainWizard && data && <DomainWizard currentDomain={data.customDomain?.hostname ?? ''} busy={busy} onClose={() => setShowDomainWizard(false)} onSaveDomain={saveCustomDomain}/>}
    {showUpload && <UploadDialog busy={busy} progress={progress} notice={notice} onClose={() => setShowUpload(false)} onUpload={uploadFile}/>}
  </div>;
}

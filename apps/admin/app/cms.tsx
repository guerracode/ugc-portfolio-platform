'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon, type IconName } from './icons';
import { MediaPreview } from './media-preview';
import { ProjectEditor } from './project-editor';
import { sendPartWithRecovery,completeWithRecovery,DEFAULT_SITE_CONFIG,type UploadAcknowledgement,type SiteConfig } from '@ugc/shared';
import { fileSize, newSlug, statusLabels, type Overview, type Project, type Category, type Notice } from './cms-types';
import { DesignEditor } from './editors/design-editor';
import { ContentEditor } from './editors/content-editor';
import { TarifarioEditor } from './editors/tarifario-editor';

type View = 'home' | 'projects' | 'media' | 'design' | 'content' | 'tarifario' | 'profile' | 'categories';
const navigation: { id: View; name: string; icon: IconName }[] = [
  { id: 'home', name: 'Inicio', icon: 'home' },
  { id: 'projects', name: 'Proyectos', icon: 'projects' },
  { id: 'media', name: 'Fotos y vídeos', icon: 'media' },
  { id: 'design', name: 'Diseño y estilo', icon: 'spark' },
  { id: 'content', name: 'Portafolio y textos', icon: 'edit' },
  { id: 'tarifario', name: 'Tarifario privado', icon: 'file' },
  { id: 'categories', name: 'Categorías', icon: 'tag' },
  { id: 'profile', name: 'Mi perfil', icon: 'user' },
];
const headings: Record<View, [string, string]> = {
  home: ['Un espacio para lo que creas.', 'Organiza tu contenido y dale forma a tu portafolio, a tu ritmo.'],
  projects: ['Tu trabajo, en primera fila.', 'Cada proyecto cuenta una historia. Elige las que quieres mostrar.'],
  media: ['Tus fotos y vídeos.', 'Guarda aquí tus archivos. Después elige cuáles usar en cada proyecto.'],
  design: ['Colores, tipografía y movimiento.', 'Personaliza la identidad visual y las animaciones de tu portafolio.'],
  content: ['Cada palabra y cada escena.', 'Edita los textos, fotos, reels destacados, marcas, testimonios y contacto.'],
  tarifario: ['Tu tarifario privado.', 'Actualiza precios, paquetes, extras y planes mensuales de tu ruta /tarifario.'],
  profile: ['Hazlo tuyo.', 'Tu nombre, tu presentación y la primera impresión de tu portafolio.'],
  categories: ['Todo en su lugar.', 'Agrupa tus proyectos por temas: belleza, lifestyle, gastronomía…'],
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
        <span className="upload-symbol"><Icon name={file ? 'check' : 'upload'} size={27}/></span><strong>{file ? file.name : 'Arrastra tu archivo aquí'}</strong><span>{file ? `${fileSize(file.size)} · Haz clic si quieres cambiarlo` : 'o haz clic para elegir una foto o un vídeo'}</span><small>MP4 / WebM hasta 100 MB · JPG / PNG / WebP hasta 15 MB</small>
        <input type="file" aria-label="Elegir archivo" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)}/>
      </label><label>¿Qué se ve en el archivo? <span className="optional">opcional</span><input value={alt} onChange={e => setAlt(e.target.value)} placeholder="Ej. Una crema hidratante sobre una mesa" maxLength={500}/><small>Esta descripción ayuda a quienes usan lectores de pantalla.</small></label>
      {busy && <div className="upload-progress" role="status"><progress aria-label="Avance de la carga" max={100} value={progress}/><span>{progress === 100 ? 'Preparando tu archivo…' : `Subiendo… ${progress}%`}</span></div>}
    </div><footer className="dialog-footer"><button className="button secondary" type="button" disabled={busy} onClick={onClose}>Cancelar</button><button className="button primary" disabled={busy || !file}><Icon name="upload" size={17}/>{busy ? 'Subiendo…' : 'Guardar en mis archivos'}</button></footer></form>
  </dialog>;
}
export default function Cms({ api, onExpired, onBusy }: { api: string; onExpired: () => void; onBusy: (busy: boolean) => void }) {
  const [data, setData] = useState<Overview | null>(null), [view, setView] = useState<View>('home');
  const [notice, setNotice] = useState<Notice>(null), [busy, setBusy] = useState(false), [progress, setProgress] = useState(0);
  const [editor, setEditor] = useState<{ project: Project | null; mediaId: string } | null>(null), [showUpload, setShowUpload] = useState(false);
  const [category, setCategory] = useState<Category | null>(null), [mediaFilter, setMediaFilter] = useState('all'), [projectFilter, setProjectFilter] = useState('all');
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG), [siteDirty, setSiteDirty] = useState(false);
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
    const [next, cfg] = await Promise.all([
      request<Overview>('/overview'),
      request<{ config: SiteConfig | null }>('/site-config').catch(() => ({ config: null })),
    ]);
    setData(next);
    if (cfg.config) setSiteConfig(cfg.config);
    else setSiteConfig(DEFAULT_SITE_CONFIG);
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
  function newProject(mediaId = '') { setNotice(null); setEditor({ project: null, mediaId }); }
  async function uploadFile(file: File, alt: string, cover = false) {
    const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' };
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '', mime = file.type || types[extension] || '';
    const problem = !types[extension] || mime !== types[extension] ? 'Este formato no es compatible. Usa MP4, WebM, JPG, PNG o WebP.'
      : cover && !mime.startsWith('image/') ? 'Para la portada necesitas una imagen, no un vídeo.'
      : file.size > (mime.startsWith('video/') ? 100000000 : 15000000) ? 'El archivo es demasiado grande. Vídeos: hasta 100 MB. Imágenes: hasta 15 MB.'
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
  function saveCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form);
    void (async () => {
      const result = await operation(() => request(category ? `/categories/${category.id}` : '/categories', { slug: category?.slug ?? newSlug(String(f.get('name'))), name: String(f.get('name')).trim(), status: f.has('visible') ? 'published' : 'draft', sortOrder: category?.sortOrder ?? data?.categories.length ?? 0 }), 'Categoría guardada.');
      if (result) { form.reset(); setCategory(null); }
    })();
  }
  function saveProfile(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget); void operation(() => request('/profile', { displayName: f.get('displayName'), headline: f.get('headline'), bio: f.get('bio'), status: f.has('visible') ? 'published' : 'draft' }), 'Tu perfil está actualizado.'); }
  function updateSiteConfig(next: SiteConfig) { setSiteConfig(next); setSiteDirty(true); }
  function saveSiteConfig() { void operation(() => request('/site-config', siteConfig), 'Cambios guardados y sincronizados con tu portafolio.'); }
  const isConfigView = view === 'design' || view === 'content' || view === 'tarifario';
  const writable = !!data && ['owner', 'editor'].includes(data.role), published = data?.projects.filter(p => p.status === 'published').length ?? 0, ready = data?.media.filter(m => m.state === 'ready') ?? [];
  function projectCards(projects: Project[]) {
    return <div className="project-grid">{projects.map(p => <article className="project-card" key={p.id}>
      <div className="project-cover"><MediaPreview media={data?.media.find(m => m.id === (p.thumbnailId || p.mediaId))} api={api}/><span className={`badge ${p.status}`}>{statusLabels[p.status]}</span></div>
      <div className="project-card-body"><span className="card-category">{data?.categories.find(c => c.id === p.categoryId)?.name ?? 'Sin categoría'}</span><h3>{p.title}</h3><p>{p.description || 'Una historia por contar.'}</p>{writable && <div className="card-actions"><button disabled={busy} className="text-button" onClick={() => { setNotice(null); setEditor({ project: p, mediaId: p.mediaId ?? '' }); }}><Icon name="edit" size={15}/>Editar</button><button disabled={busy} className="text-button" onClick={() => void togglePublication(p)}>{p.status === 'published' ? 'Ocultar' : 'Publicar'}<Icon name="arrow" size={14}/></button><button disabled={busy} className="icon-button danger" onClick={() => remove(`/projects/${p.id}/delete`, '¿Eliminar este proyecto? Tus fotos y vídeos seguirán en la biblioteca.')} aria-label={`Eliminar ${p.title}`}><Icon name="trash" size={16}/></button></div>}</div>
    </article>)}</div>;
  }
  return <div className="workspace"><aside className="workspace-sidebar"><div className="sidebar-top"><span className="eyebrow">TU ESTUDIO</span><nav aria-label="Panel de creadora">{navigation.map(n => <button key={n.id} className={view === n.id ? 'nav-item active' : 'nav-item'} aria-current={view === n.id ? 'page' : undefined} onClick={() => navigate(n.id)} disabled={busy}><Icon name={n.icon}/>{n.name}{n.id === 'projects' && !!data?.projects.length && <span className="nav-count">{data.projects.length}</span>}</button>)}</nav></div>
    <div className="sidebar-bottom"><div className="sidebar-tip"><Icon name="spark" size={23}/><strong>Pequeños pasos.<br/>Grandes historias.</strong><p>No tienes que publicarlo todo hoy. Empieza con tu mejor trabajo.</p></div>{data && <div className="storage-mini"><div><span>Tu espacio</span><strong>{fileSize(data.storage.used)} / {fileSize(data.storage.quota)}</strong></div><progress aria-label="Espacio utilizado" max={Math.max(1, data.storage.quota)} value={data.storage.used}/><small>Incluye cargas pendientes.</small></div>}</div></aside>
    <main className="workspace-main"><div className="page-heading"><div><div className="eyebrow">{data?.storage.displayName ?? 'TU PORTAFOLIO'} / {navigation.find(n => n.id === view)?.name}</div><h1>{headings[view][0]}</h1><p>{headings[view][1]}</p></div>{writable && isConfigView ? <button className="button primary" disabled={busy} onClick={saveSiteConfig}><Icon name="check" size={18}/>{busy ? 'Guardando…' : siteDirty ? 'Guardar cambios *' : 'Guardar cambios'}</button> : writable && view !== 'profile' && view !== 'categories' && <button className="button primary" disabled={busy} onClick={() => view === 'media' ? (setNotice(null), setShowUpload(true)) : newProject()}><Icon name={view === 'media' ? 'upload' : 'plus'} size={18}/>{view === 'media' ? 'Subir archivos' : 'Nuevo proyecto'}</button>}</div>
    {notice && !editor && !showUpload && <p className={`notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>{notice.tone === 'success' && <Icon name="check" size={17}/>} {notice.text}</p>}
    {!data ? <div className="empty-state"><Icon name="spark" size={28}/><h2>{notice?.tone === 'error' ? 'No pudimos abrir tu contenido.' : 'Preparando tu espacio…'}</h2>{notice?.tone === 'error' && <button className="button secondary" onClick={() => void refresh().catch(e => setNotice({ tone: 'error', text: e.message }))}>Reintentar</button>}</div> : <>
      {view === 'home' && <>
        <section className="welcome-card"><div><span className="eyebrow">DETRÁS DE CADA MARCA, TU MIRADA</span><h2>Tu creatividad merece<br/>un lugar propio.</h2><p>Convierte tus fotos, vídeos y colaboraciones en un portafolio que hable por ti.</p><button className="button primary" disabled={busy} onClick={() => data.projects.length || !writable ? navigate('projects') : newProject()}>{!writable ? 'Ver proyectos' : data.projects.length ? 'Ver mi trabajo' : 'Crear mi primer proyecto'}<Icon name="arrow" size={18}/></button></div><div className="hero-art" aria-hidden="true"><div className="art-orbit"/><div className="art-card back"><span>CREATED BY YOU</span><div className="art-disc"/></div><div className="art-card front"><Icon name="spark" size={38}/><em>make<br/>it yours.</em><span>TU MIRADA LO CAMBIA TODO ↗</span></div><span className="art-sticker">ideas en<br/>movimiento</span></div></section>
        <div className="stats-grid"><div className="stat-card"><span className="stat-icon lilac"><Icon name="projects"/></span><div><strong>{data.projects.length}</strong><span>Proyectos en tu estudio</span></div></div><div className="stat-card"><span className="stat-icon green"><Icon name="eye"/></span><div><strong>{published}</strong><span>Proyectos publicados</span></div></div><div className="stat-card"><span className="stat-icon peach"><Icon name="media"/></span><div><strong>{ready.length}</strong><span>Archivos listos para crear</span></div></div></div>
        <div className="section-heading"><div><h2>De archivo a portafolio, sin complicaciones.</h2><p>Tres pasos para que sepas exactamente qué hacer.</p></div></div>
        <div className="guide-grid">{[
          { number: '01', title: 'Guarda tus archivos', text: 'Sube tus fotos o vídeos a «Fotos y vídeos». Todavía no serán públicos.', target: 'media' as View, icon: 'upload' as IconName },
          { number: '02', title: 'Crea un proyecto', text: 'Elige un archivo, añade un título y cuenta un poco sobre ese trabajo.', target: 'projects' as View, icon: 'projects' as IconName },
          { number: '03', title: 'Compártelo a tu ritmo', text: 'Activa tu perfil y publica solo los proyectos que quieras mostrar.', target: 'profile' as View, icon: 'spark' as IconName },
        ].map(s => <button className="guide-card" key={s.number} disabled={busy} onClick={() => navigate(s.target)}><div><span>{s.number}</span><Icon name={s.icon} size={21}/></div><h3>{s.title}</h3><p>{s.text}</p><span className="guide-link">Vamos allá <Icon name="arrow" size={15}/></span></button>)}</div>
        <div className="section-heading"><div><h2>Lo último que estás creando</h2><p>Un vistazo a los proyectos de tu estudio.</p></div><button className="text-button" onClick={() => navigate('projects')}>Ver todos<Icon name="arrow" size={16}/></button></div>
        {data.projects.length ? projectCards(data.projects.slice(0, 3)) : <div className="empty-state small"><span className="empty-icon"><Icon name="projects" size={26}/></span><h3>Aquí empieza tu próxima historia.</h3><p>Crea un proyecto y reúne el archivo, el título y la idea detrás de tu trabajo.</p>{writable && <button className="button secondary" onClick={() => newProject()}><Icon name="plus" size={17}/>Crear mi primer proyecto</button>}</div>}
      </>}
      {view === 'projects' && <>
        {data.storage.status !== 'published' && <div className="publication-note"><Icon name="eye"/><div><strong>Tu portafolio todavía está oculto.</strong><p>Puedes preparar tus proyectos con calma. Activa tu página en «Mi perfil» cuando quieras compartirlos.</p></div><button className="text-button" onClick={() => navigate('profile')}>Ir a mi perfil<Icon name="arrow" size={16}/></button></div>}
        <div className="filter-bar" aria-label="Filtrar proyectos">{[['all', 'Todos'], ['published', 'Publicados'], ['draft', 'Borradores']].map(([v, label]) => <button key={v} className={projectFilter === v ? 'filter active' : 'filter'} aria-pressed={projectFilter === v} onClick={() => setProjectFilter(v!)}>{label}</button>)}<span>{data.projects.length} proyectos</span></div>
        {data.projects.filter(p => projectFilter === 'all' || p.status === projectFilter).length ? projectCards(data.projects.filter(p => projectFilter === 'all' || p.status === projectFilter)) : <div className="empty-state"><span className="empty-icon"><Icon name="projects" size={30}/></span><h2>{data.projects.length ? 'Todavía no hay proyectos en esta vista.' : 'Tu mejor trabajo empieza aquí.'}</h2><p>Un proyecto es una pieza de tu portafolio: una foto o vídeo, su título y la historia detrás.</p>{writable && <button className="button primary" onClick={() => newProject()}><Icon name="plus" size={17}/>Crear proyecto</button>}</div>}
      </>}
      {view === 'media' && <>
        <div className="library-note"><Icon name="file"/><p><strong>Archivo no es lo mismo que proyecto.</strong> Aquí guardas tus fotos y vídeos. Para mostrarlos en tu página, úsalos dentro de un proyecto y publícalo.</p></div>
        <div className="filter-bar" aria-label="Filtrar archivos">{[['all', 'Todos'], ['video', 'Vídeos'], ['image', 'Fotos y portadas']].map(([v, label]) => <button key={v} className={mediaFilter === v ? 'filter active' : 'filter'} aria-pressed={mediaFilter === v} onClick={() => setMediaFilter(v!)}>{label}</button>)}<span>{fileSize(data.storage.used)} utilizados</span></div>
        {data.media.length ? <div className="library-grid">{data.media.filter(m => mediaFilter === 'all' || m.kind === mediaFilter).map(m => <article key={m.id} className="library-card"><div className="library-preview"><MediaPreview media={m} api={api} controls/><span className="media-kind"><Icon name={m.kind === 'video' ? 'video' : 'media'} size={13}/>{m.kind === 'video' ? 'Vídeo' : 'Imagen'}</span></div><div className="library-card-body"><h3 className="truncate" title={m.filename}>{m.filename || 'Archivo anterior'}</h3><p>{fileSize(m.size)} <span>·</span> {m.state === 'ready' ? 'Listo para usar' : m.state === 'legacy' ? 'Archivo anterior' : 'Carga pendiente de limpiar'}</p>{writable && <div className="card-actions">{m.state === 'ready' && <button className="text-button" disabled={busy} onClick={() => newProject(m.id)}>Usar en un proyecto<Icon name="arrow" size={14}/></button>}{m.state !== 'legacy' && <button className="icon-button danger" disabled={busy} onClick={() => remove(`/media/${m.id}/delete`, '¿Eliminar este archivo? También se quitará de los proyectos que lo usan.')} aria-label={`Eliminar ${m.filename}`}><Icon name="trash" size={16}/></button>}</div>}</div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name="upload" size={29}/></span><h2>Trae tus ideas a este espacio.</h2><p>Sube una foto de producto, un vídeo UGC o una imagen de portada. Tus archivos se guardan de forma privada.</p>{writable && <button className="button primary" onClick={() => { setNotice(null); setShowUpload(true); }}><Icon name="upload" size={17}/>Subir mi primer archivo</button>}<small>Vídeos hasta 100 MB · Imágenes hasta 15 MB</small></div>}
        {writable && data.media.some(m => !['ready', 'legacy'].includes(m.state)) && <div className="cleanup-note"><p>¿Alguna carga no terminó? Puedes recuperar el espacio de las cargas fallidas o caducadas.</p><button className="button secondary" disabled={busy} onClick={() => void operation(async () => { const r = await request<{ failed: number }>('/cleanup', {}); if (r.failed) throw new Error('Algunas cargas siguen pendientes. Inténtalo de nuevo en unos minutos.'); return r; }, 'Cargas revisadas. Las que siguen activas pueden necesitar unos minutos.')} >Limpiar cargas pendientes</button></div>}
      </>}
      {view === 'design' && <DesignEditor theme={siteConfig.theme} disabled={!writable || busy} onChange={(theme) => updateSiteConfig({ ...siteConfig, theme })} />}
      {view === 'content' && <ContentEditor config={siteConfig} media={data.media} api={api} disabled={!writable || busy} onChange={updateSiteConfig} />}
      {view === 'tarifario' && <TarifarioEditor tarifario={siteConfig.tarifario} disabled={!writable || busy} onChange={(tarifario) => updateSiteConfig({ ...siteConfig, tarifario })} />}
      {view === 'profile' && <section className="surface profile-surface"><div className="profile-intro"><span className="profile-avatar">{data.storage.displayName.slice(0, 1).toUpperCase()}</span><h2>{data.storage.displayName}</h2><span className={`badge ${data.storage.status === 'published' ? 'published' : 'draft'}`}>{data.storage.status === 'published' ? 'Portafolio visible' : 'Portafolio oculto'}</span><p>Tu presentación aparece al inicio de tu página.</p></div>{data.role === 'owner' ? <form onSubmit={saveProfile} className="profile-form"><label>Tu nombre público<input name="displayName" defaultValue={data.storage.displayName} required maxLength={120}/></label><label>Una frase que te represente<input name="headline" defaultValue={data.storage.headline} placeholder="Creo contenido que se siente real." maxLength={300}/></label><label>Un poco sobre ti<textarea name="bio" defaultValue={data.storage.bio} rows={5} placeholder="Tu estilo, tus intereses y lo que hace único tu contenido." maxLength={5000}/></label><label className="visibility-switch"><input type="checkbox" name="visible" defaultChecked={data.storage.status === 'published'}/><span><strong>Mostrar mi portafolio en internet</strong><small>Solo se mostrarán los proyectos que hayas publicado. Tus borradores siguen siendo privados.</small></span></label><div className="form-actions"><button className="button primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar mi perfil'}<Icon name="check" size={17}/></button></div></form> : <div><p>{data.storage.headline}</p><p>{data.storage.bio}</p><p className="notice info">Solo la titular del portafolio puede editar esta presentación y activar su página.</p></div>}</section>}
      {view === 'categories' && <div className="categories-layout"><section className="surface"><div className="section-heading"><h2>Tus categorías</h2><span className="badge neutral">{data.categories.length}</span></div>{data.categories.length ? <ul className="category-list">{data.categories.map(c => <li key={c.id}><span className="category-symbol"><Icon name="tag" size={18}/></span><div><strong>{c.name}</strong><small>{data.projects.filter(p => p.categoryId === c.id).length} proyectos · {c.status === 'published' ? 'Visible en tu página' : 'Oculta'}</small></div>{writable && <><button className="icon-button" disabled={busy} aria-label={`Editar ${c.name}`} onClick={() => { setCategory(c); setNotice(null); }}><Icon name="edit" size={16}/></button><button className="icon-button danger" disabled={busy} aria-label={`Eliminar ${c.name}`} onClick={() => remove(`/categories/${c.id}/delete`, '¿Eliminar esta categoría? Tus proyectos no se eliminarán.')}><Icon name="trash" size={16}/></button></>}</li>)}</ul> : <div className="empty-state small"><Icon name="tag" size={28}/><h3>Un poco de orden, mucho estilo.</h3><p>Crea temas como Belleza, Lifestyle o Viajes para agrupar tus proyectos.</p></div>}</section>{writable && <section className="surface"><h2>{category ? 'Editar categoría' : 'Una nueva categoría'}</h2><p className="muted">Piensa en los temas que mejor describen tu contenido.</p><form key={category?.id ?? 'new'} onSubmit={saveCategory}><label>Nombre<input name="name" defaultValue={category?.name} placeholder="Ej. Belleza y cuidado personal" required maxLength={100}/></label><label className="checkbox-label"><input type="checkbox" name="visible" defaultChecked={!category || category.status === 'published'}/>Mostrar esta categoría en mi portafolio</label><div className="form-actions"><button className="button primary" disabled={busy}>Guardar categoría</button>{category && <button type="button" className="button secondary" onClick={() => setCategory(null)}>Cancelar</button>}</div></form></section>}</div>}
    </>}
    <footer className="workspace-footer"><span>Hecho para darle espacio a tu creatividad.</span><span>UGC Studio <Icon name="spark" size={12}/></span></footer></main>
    {editor && data && <ProjectEditor project={editor.project} initialMediaId={editor.mediaId} data={data} api={api} busy={busy} notice={notice} progress={progress} onClose={() => { setEditor(null); setView('projects'); }} onSave={saveProject} onUpload={uploadFile}/>}
    {showUpload && <UploadDialog busy={busy} progress={progress} notice={notice} onClose={() => setShowUpload(false)} onUpload={uploadFile}/>}
  </div>;
}

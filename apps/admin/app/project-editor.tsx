'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from './icons';
import { MediaPreview } from './media-preview';
import { newSlug, type Overview, type Project, type Notice, type Status } from './cms-types';

type Props = {
  project: Project | null;
  initialMediaId: string;
  kindFilter?: 'video' | 'image' | undefined;
  data: Overview;
  api: string;
  busy: boolean;
  notice: Notice;
  progress: number;
  onClose: () => void;
  onSave: (body: Omit<Project, 'id'>, id?: string) => Promise<boolean>;
  onUpload: (file: File, alt: string, cover?: boolean) => Promise<string | undefined>;
  onCreateCategory: (name: string) => Promise<string | undefined>;
};

async function captureVideoPoster(file: File): Promise<File | null> {
  if (!file.type.startsWith('video/')) return null;
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('timeout')), 10000);
      video.onloadedmetadata = () => {
        const target =
          Number.isFinite(video.duration) && video.duration > 0
            ? Math.min(0.6, video.duration * 0.15)
            : 0.1;
        video.currentTime = target;
      };
      video.onseeked = () => {
        clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('video error'));
      };
    });

    if (!video.videoWidth || !video.videoHeight) return null;
    const maxW = 720;
    const scale = Math.min(1, maxW / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.84)
    );
    if (!blob || blob.size === 0) return null;
    const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'video';
    return new File([blob], `${baseName}-portada.jpg`, { type: 'image/jpeg' });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProjectEditor({
  project,
  initialMediaId,
  kindFilter,
  data,
  api,
  busy,
  notice,
  progress,
  onClose,
  onSave,
  onUpload,
  onCreateCategory,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState(project?.title ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [publishedDate, setPublishedDate] = useState(project?.publishedDate ?? '');
  const [metricsLabel, setMetricsLabel] = useState(project?.metricsLabel ?? '');
  const [mediaId, setMediaId] = useState(project?.mediaId ?? initialMediaId);
  const [categoryId, setCategoryId] = useState(project?.categoryId ?? '');
  const [newCatName, setNewCatName] = useState('');
  const [thumbnailId, setThumbnailId] = useState(project?.thumbnailId ?? '');
  const [status, setStatus] = useState<Status>(project?.status ?? 'draft');
  const [sortOrder, setSortOrder] = useState(project?.sortOrder ?? data.projects.length);
  const [localError, setLocalError] = useState('');

  const allReady = data.media.filter((m) => m.state === 'ready');
  // Main picker hides standalone video covers (purpose === 'thumbnail') and respects kindFilter.
  const mainAssets = allReady.filter(
    (m) =>
      m.purpose !== 'thumbnail' &&
      (!kindFilter || m.kind === kindFilter)
  );
  const selected = allReady.find((m) => m.id === mediaId);
  const cover = allReady.find((m) => m.id === thumbnailId);

  const acceptMain =
    kindFilter === 'video'
      ? 'video/mp4,video/webm'
      : kindFilter === 'image'
        ? 'image/jpeg,image/png,image/webp'
        : 'image/jpeg,image/png,image/webp,video/mp4,video/webm';

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function requestClose() {
    if (busy) return;
    const dirty =
      title !== (project?.title ?? '') ||
      description !== (project?.description ?? '') ||
      publishedDate !== (project?.publishedDate ?? '') ||
      metricsLabel !== (project?.metricsLabel ?? '') ||
      mediaId !== (project?.mediaId ?? initialMediaId) ||
      categoryId !== (project?.categoryId ?? '') ||
      thumbnailId !== (project?.thumbnailId ?? '') ||
      status !== (project?.status ?? 'draft') ||
      sortOrder !== (project?.sortOrder ?? data.projects.length);
    if (
      !dirty ||
      window.confirm(
        '¿Salir sin guardar el proyecto? Los archivos que subiste seguirán en tu biblioteca.'
      )
    ) {
      onClose();
    }
  }

  async function pickFile(file: File | undefined, isCover = false) {
    if (!file || busy) return;
    setLocalError('');
    const id = await onUpload(file, file.name.replace(/\.[^.]+$/, ''), isCover);
    if (id) {
      if (isCover) {
        setThumbnailId(id);
      } else {
        setMediaId(id);
        // Automatically extract and upload a default JPEG cover from the video if no custom cover exists yet.
        if (!thumbnailId && file.type.startsWith('video/')) {
          const autoPoster = await captureVideoPoster(file);
          if (autoPoster) {
            const thumbId = await onUpload(
              autoPoster,
              `Portada de ${file.name.replace(/\.[^.]+$/, '')}`,
              true
            );
            if (thumbId) setThumbnailId(thumbId);
          }
        }
      }
    }
  }

  async function handleQuickCategory() {
    const trimmed = newCatName.trim();
    if (!trimmed || busy) return;
    setLocalError('');
    const createdId = await onCreateCategory(trimmed);
    if (createdId) {
      setCategoryId(createdId);
      setNewCatName('');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 1 && !title.trim()) {
      setLocalError('Dale un título a este proyecto.');
      return;
    }
    setLocalError('');
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (!mediaId) {
      setLocalError('Elige un archivo para este proyecto.');
      setStep(0);
      return;
    }
    const ok = await onSave(
      {
        slug: project?.slug ?? newSlug(title),
        title: title.trim(),
        description,
        publishedDate: publishedDate.trim(),
        metricsLabel: metricsLabel.trim(),
        mediaId,
        categoryId: categoryId || null,
        thumbnailId: thumbnailId || null,
        status,
        sortOrder,
      },
      project?.id
    );
    if (ok) onClose();
  }

  const kindLabel =
    kindFilter === 'video'
      ? 'vídeo'
      : kindFilter === 'image'
        ? 'fotografía'
        : 'foto o vídeo';

  return (
    <dialog
      ref={dialog}
      className="editor-dialog"
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <span className="eyebrow">
            {kindFilter === 'video'
              ? 'VIDEOS UGC'
              : kindFilter === 'image'
                ? 'FOTOGRAFÍA UGC'
                : 'TU TRABAJO, BIEN CONTADO'}
          </span>
          <h2 id="editor-title">
            {project
              ? 'Editar proyecto'
              : kindFilter === 'video'
                ? 'Nuevo video UGC'
                : kindFilter === 'image'
                  ? 'Nueva fotografía UGC'
                  : 'Un nuevo proyecto'}
          </h2>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={requestClose}
          disabled={busy}
          aria-label="Cerrar editor"
        >
          <Icon name="close" />
        </button>
      </div>
      <ol className="wizard-steps">
        {['Contenido', 'Detalles', 'Revisión'].map((label, index) => (
          <li
            key={label}
            className={step === index ? 'current' : step > index ? 'complete' : ''}
            aria-current={step === index ? 'step' : undefined}
          >
            <span>{step > index ? <Icon name="check" size={14} /> : index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <form onSubmit={submit}>
        <div className="dialog-body">
          {(localError || notice?.tone === 'error') && (
            <p className="notice error" role="alert">
              {localError || notice?.text}
            </p>
          )}
          {step === 0 && (
            <>
              <h3>¿Qué {kindLabel} quieres mostrar?</h3>
              <p className="muted">
                {kindFilter === 'video'
                  ? 'Solo se muestran tus vídeos. La portada del vídeo se configura en el siguiente paso.'
                  : kindFilter === 'image'
                    ? 'Solo se muestran tus fotografías de biblioteca.'
                    : 'Elige el vídeo o la foto principal de este trabajo. Puedes subirlo aquí mismo.'}
              </p>
              <label
                className={`dropzone compact ${busy ? 'is-busy' : ''}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void pickFile(e.dataTransfer.files[0]);
                }}
              >
                <Icon name="upload" size={25} />
                <strong>
                  {busy ? `Subiendo… ${progress}%` : `Sube un ${kindLabel}`}
                </strong>
                <span>Arrástralo aquí o haz clic para elegirlo</span>
                <small>
                  {kindFilter === 'video'
                    ? 'MP4 o WebM (hasta 300 MB)'
                    : kindFilter === 'image'
                      ? 'JPG, PNG o WebP (hasta 15 MB)'
                      : 'MP4, WebM, JPG, PNG o WebP'}
                </small>
                <input
                  type="file"
                  aria-label="Subir archivo principal"
                  accept={acceptMain}
                  disabled={busy}
                  onChange={(e) => {
                    void pickFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {kindFilter !== 'image' && (
                <p className="notice info">
                  <strong>Tip:</strong> optimiza o comprime tus vídeos antes de subirlos (MP4 en 1080p suele pesar entre 10 y 40 MB) para que carguen rápido en celulares.
                </p>
              )}
              {mainAssets.length > 0 && (
                <>
                  <div className="section-label">
                    {kindFilter === 'video'
                      ? 'O ELIGE DE TUS VÍDEOS'
                      : kindFilter === 'image'
                        ? 'O ELIGE DE TUS FOTOS'
                        : 'O ELIGE DE TUS ARCHIVOS'}
                  </div>
                  <div className="picker-grid">
                    {mainAssets.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        className={`picker-item ${mediaId === m.id ? 'selected' : ''}`}
                        aria-pressed={mediaId === m.id}
                        disabled={busy}
                        onClick={() => setMediaId(m.id)}
                      >
                        <div className="picker-preview">
                          <MediaPreview media={m} api={api} />
                          {mediaId === m.id && (
                            <span className="selection-check">
                              <Icon name="check" size={14} />
                            </span>
                          )}
                        </div>
                        <span className="truncate">{m.filename}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <h3>Cuéntanos sobre este trabajo</h3>
              <p className="muted">
                No necesitas escribir mucho. Un buen título y un poco de contexto son suficientes.
              </p>
              <label>
                Título del proyecto
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Rutina de skincare para una marca de belleza"
                  required
                  maxLength={160}
                />
              </label>
              <label>
                ¿De qué trata?
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Cuenta qué creaste, para quién y qué querías transmitir."
                  maxLength={5000}
                  rows={4}
                />
              </label>
              <div className="two-col">
                <label>
                  Fecha de publicación <span className="optional">opcional</span>
                  <input
                    value={publishedDate}
                    onChange={(e) => setPublishedDate(e.target.value)}
                    placeholder="Ej. Dic 2026 o 13/12/2026"
                    maxLength={40}
                  />
                </label>
                <label>
                  Alcance / Vistas / Resultados <span className="optional">opcional</span>
                  <input
                    value={metricsLabel}
                    onChange={(e) => setMetricsLabel(e.target.value)}
                    placeholder="Ej. 45K vistas · 3.2x ROAS"
                    maxLength={160}
                  />
                </label>
              </div>
              <div className="inline-category-box">
                <label>
                  Categoría <span className="optional">opcional</span>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    <option value="">Sin categoría por ahora</option>
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="inline-category-create">
                  <input
                    value={newCatName}
                    disabled={busy}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="O crea una categoría nueva (ej. Skincare)"
                    maxLength={100}
                  />
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busy || !newCatName.trim()}
                    onClick={() => void handleQuickCategory()}
                  >
                    + Crear y asignar
                  </button>
                </div>
              </div>
              {selected?.kind === 'video' && (
                <div className="cover-field">
                  <div>
                    <strong>
                      Portada del vídeo <span className="optional">opcional</span>
                    </strong>
                    <p className="field-help">
                      Esta portada pertenece solo a este vídeo (no aparecerá mezclada como foto
                      suelta). Sube una imagen o elige una existente.
                    </p>
                  </div>
                  <select
                    aria-label="Portada del vídeo"
                    value={thumbnailId}
                    onChange={(e) => setThumbnailId(e.target.value)}
                  >
                    <option value="">Sin portada personalizada</option>
                    {allReady
                      .filter((m) => m.kind === 'image')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.filename}
                        </option>
                      ))}
                  </select>
                  <label className="file-link">
                    Subir imagen de portada para este vídeo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy}
                      onChange={(e) => {
                        void pickFile(e.target.files?.[0], true);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {cover && (
                    <div className="cover-preview">
                      <MediaPreview media={cover} api={api} />
                    </div>
                  )}
                </div>
              )}
              <details className="advanced">
                <summary>Orden en mi portafolio</summary>
                <label>
                  Posición
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                  />
                  <small>Los números menores aparecen primero.</small>
                </label>
              </details>
            </>
          )}
          {step === 2 && (
            <>
              <h3>Un último vistazo</h3>
              <p className="muted">Así quedará este trabajo. Tú decides cuándo compartirlo.</p>
              <article className="review-card">
                <div>
                  <MediaPreview media={cover ?? selected} api={api} />
                </div>
                <div>
                  <span className="eyebrow">
                    {data.categories.find((c) => c.id === categoryId)?.name ?? 'TU PROYECTO'}
                  </span>
                  <h4>{title}</h4>
                  <p>{description || 'Sin descripción adicional.'}</p>
                </div>
              </article>
              <fieldset className="visibility-options">
                <legend>¿Cómo quieres guardarlo?</legend>
                <label className={status !== 'published' ? 'chosen' : ''}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={status !== 'published'}
                    onChange={() => setStatus('draft')}
                  />
                  <span>
                    <strong>Guardar como borrador</strong>
                    <small>Solo tú y tu equipo pueden verlo.</small>
                  </span>
                </label>
                <label className={status === 'published' ? 'chosen' : ''}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={status === 'published'}
                    disabled={data.storage.status !== 'published'}
                    onChange={() => setStatus('published')}
                  />
                  <span>
                    <strong>Publicar en mi portafolio</strong>
                    <small>Será visible para las personas que visiten tu página.</small>
                  </span>
                </label>
              </fieldset>
              {data.storage.status !== 'published' && (
                <p className="notice info">
                  {data.role === 'owner'
                    ? 'Tu portafolio está oculto. Guarda este proyecto como borrador y activa tu página desde «Mi perfil» cuando estés lista.'
                    : 'Tu portafolio está oculto. Puedes guardar un borrador; la titular necesita activar la página antes de publicarlo.'}
                </p>
              )}
            </>
          )}
          {busy && (
            <div className="upload-progress" role="status">
              <progress aria-label="Avance de la carga" max={100} value={progress} />
              <span>
                {progress === 100
                  ? 'Preparando tu archivo…'
                  : 'Guardando, espera un momento…'}
              </span>
            </div>
          )}
        </div>
        <footer className="dialog-footer">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => (step === 0 ? requestClose() : setStep(step - 1))}
          >
            {step === 0 ? 'Cancelar' : 'Atrás'}
          </button>
          <button
            className="button primary"
            disabled={busy || (step === 0 && !selected)}
          >
            {busy
              ? 'Un momento…'
              : step < 2
                ? 'Continuar'
                : project
                  ? 'Guardar cambios'
                  : status === 'published'
                    ? 'Publicar proyecto'
                    : 'Guardar borrador'}
            {!busy && <Icon name={step < 2 ? 'arrow' : 'check'} size={17} />}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

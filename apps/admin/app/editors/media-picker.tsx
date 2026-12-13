'use client';

import type { Media } from '../cms-types';
import { MediaPreview } from '../media-preview';

export function MediaPicker({
  label,
  kind,
  value,
  media,
  api,
  disabled,
  onChange,
}: {
  label: string;
  kind: 'image' | 'video';
  value: string | null | undefined;
  media: Media[];
  api: string;
  disabled?: boolean | undefined;
  onChange: (mediaId: string | null) => void;
}) {
  const options = media.filter(
    (m) => m.state === 'ready' && m.kind === kind && m.purpose !== 'thumbnail'
  );
  const selected = options.find((m) => m.id === value);

  return (
    <div className="cms-media-picker">
      <label>
        {label}
        <select
          value={value ?? ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value || null)}
        >
          <option value="">Usar archivo predeterminado del diseño</option>
          {options.map((m) => (
            <option key={m.id} value={m.id}>
              {m.filename || m.id}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <div className="cms-media-thumb">
          <MediaPreview media={selected} api={api} />
        </div>
      )}
    </div>
  );
}

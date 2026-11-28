import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { PhotoKind } from './api/types';

/** An image behind a one-hour signed link (cached for 50 minutes). */
export function PhotoImg({ kind, path, alt, className = 'photo' }: { kind: PhotoKind; path: string; alt: string; className?: string }) {
  const url = useQuery({ queryKey: ['photo-url', kind, path], queryFn: () => api.photoUrl(kind, path), staleTime: 50 * 60_000 });
  return <img className={className} alt={alt} src={url.data ?? undefined} loading="lazy" />;
}

/** A button-looking label around a hidden file input; calls onPick with the chosen file. */
export function PhotoPicker({ label, onPick, disabled = false, className = 'btn' }:
  { label: string; onPick: (f: File) => void; disabled?: boolean; className?: string }) {
  return (
    <label className={`${className} picker ${disabled ? 'disabled' : ''}`}>
      {label}
      <input type="file" accept="image/*" className="visually-hidden" disabled={disabled}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ''; }} />
    </label>
  );
}

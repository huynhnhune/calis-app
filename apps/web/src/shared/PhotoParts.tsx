import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { useMe } from './useMe';
import { leads } from './roles';
import { errorText } from './labels';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Photo, PhotoKind } from './api/types';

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

export function PhotoDialog({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const me = useMe();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.deleteGroupPhoto(photo.id),
    onSuccess: async () => { onClose(); await qc.invalidateQueries(); },
  });
  const canDelete = me.data && (photo.kind === 'cover' ? leads(me.data.role)
    : ['album', 'session'].includes(photo.kind) && (photo.ownerId ?? photo.path.split('/')[1]) === me.data.id);
  const askDelete = canDelete && !confirm;
  const onConfirm = confirm ? () => remove.mutate() : askDelete ? () => setConfirm(true) : undefined;
  const confirmLabel = confirm ? 'Xác nhận xóa' : photo.kind === 'cover' ? 'Gỡ ảnh bìa' : 'Xóa ảnh';
  return <ConfirmDialog title="Ảnh phóng to" onClose={onClose} loading={remove.isPending}
    onConfirm={onConfirm} confirmLabel={confirmLabel} cancelLabel={askDelete ? 'Đóng' : undefined}>
    <p className="small">{photo.ownerName}</p>
    <PhotoImg kind={photo.kind} path={photo.path} alt={photo.caption || `Ảnh của ${photo.ownerName}`} />
    {photo.caption && <p>{photo.caption}</p>}
    {confirm && <p>Ảnh sẽ bị gỡ khỏi nhóm.</p>}
    {remove.error && <p className="err" role="alert">{errorText(remove.error)}</p>}
  </ConfirmDialog>;
}

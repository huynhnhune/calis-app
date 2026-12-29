// spec: challenges (Who edits and deletes challenges, Editing a running challenge, Ended challenge is locked, Cancelling a running challenge, Deleting an upcoming challenge) — change edit-challenge
import { useIsFetching, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../../shared/api';
import type { Challenge } from '../../shared/api/types';
import { errorText } from '../../shared/labels';
import { leads } from '../../shared/roles';
import { ActionButton } from '../../shared/ui/ActionButton';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { useMe } from '../../shared/useMe';
import { ChallengeEditForm } from './ChallengeEditForm';
import { type EditMode, leadActions } from './challengeState';

export function ChallengeLeadControls({ c, onDeleted }: { c: Challenge; onDeleted: () => void }) {
  const me = useMe();
  const qc = useQueryClient();
  const fetching = useIsFetching({ queryKey: ['challenges'] }) > 0;
  const [editMode, setEditMode] = useState<EditMode | null>(null);
  const [dialog, setDialog] = useState<'delete' | 'cancel' | null>(null);
  const removing = useRef(false);
  const stopping = useRef(false);
  const { edit, canDelete, canCancel } = leadActions(c, api.today());
  const refresh = () => qc.invalidateQueries({ queryKey: ['challenges'] });
  const remove = useMutation({
    mutationFn: () => api.deleteChallenge(c.id),
    onSuccess: () => { setDialog(null); void refresh(); onDeleted(); },
  });
  const stop = useMutation({
    mutationFn: () => api.cancelChallenge(c.id),
    onSuccess: () => { setDialog(null); void refresh(); },
  });
  const confirmDelete = () => {
    if (removing.current) return;
    removing.current = true;
    remove.mutate(undefined, { onSettled: () => { removing.current = false; } });
  };
  const confirmCancel = () => {
    if (stopping.current) return;
    stopping.current = true;
    stop.mutate(undefined, { onSettled: () => { stopping.current = false; } });
  };
  if (!leads(me.data?.role)) return null;
  const close = () => { setDialog(null); remove.reset(); stop.reset(); };
  if (editMode) return <ChallengeEditForm c={c} mode={editMode} onClose={() => setEditMode(null)} />;
  return (
    <>
      <div className="row">
        {edit && <ActionButton className="btn" disabled={fetching} onClick={() => setEditMode(edit)}>Sửa challenge</ActionButton>}
        {canDelete && <ActionButton className="btn" tone="danger" onClick={() => setDialog('delete')}>Xóa challenge</ActionButton>}
        {canCancel && <ActionButton className="btn" tone="danger" onClick={() => setDialog('cancel')}>Hủy challenge</ActionButton>}
      </div>
      {dialog === 'delete' && <ConfirmDialog title="Xóa challenge này?" onClose={close} onConfirm={confirmDelete}
        loading={remove.isPending} confirmLabel="Xác nhận xóa" cancelLabel="Thôi">
        <p>{c.participants > 0 ? `${c.participants} người đã tham gia sẽ mất đăng ký.` : 'Chưa ai tham gia.'}</p>
        {remove.error && <p className="err" role="alert">{errorText(remove.error)}</p>}
      </ConfirmDialog>}
      {dialog === 'cancel' && <ConfirmDialog title="Hủy challenge này?" onClose={close} onConfirm={confirmCancel}
        loading={stop.isPending} confirmLabel="Xác nhận hủy" cancelLabel="Thôi">
        <p>Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.</p>
        {stop.error && <p className="err" role="alert">{errorText(stop.error)}</p>}
      </ConfirmDialog>}
    </>
  );
}

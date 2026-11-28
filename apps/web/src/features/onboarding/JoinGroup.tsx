import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';
import { errorText } from '../../shared/labels';

/** First sign-in: enter the leader's invite code to join the group. */
export function JoinGroup({ onJoined }: { onJoined: () => void }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const join = useMutation({ mutationFn: () => api.joinGroup(code.trim(), name.trim()), onSuccess: onJoined, onError: (e) => setError(errorText(e)) });
  return (
    <div className="screen narrow">
      <h2>Vào nhóm</h2>
      <label className="field"><span>Mã mời</span><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="LVT-XXXX" /></label>
      <label className="field"><span>Tên hiển thị</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button type="button" className="btn pri" disabled={!code.trim() || !name.trim() || join.isPending} onClick={() => join.mutate()}>Vào nhóm</button>
    </div>
  );
}

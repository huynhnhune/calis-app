import { Input } from '@chakra-ui/react';
import { ActionButton } from '../../shared/ui/ActionButton';
import { useState } from 'react';
import { api } from '../../shared/api';
import { errorText } from '../../shared/labels';
import { useOnceMutation } from '../../shared/useOnceMutation';
import { useSignOut } from '../../shared/useSignOut';

/** First sign-in: enter the leader's invite code to join the group. */
export function JoinGroup({ onJoined }: { onJoined: () => void }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const join = useOnceMutation({ mutationFn: () => api.joinGroup(code.trim(), name.trim()), onSuccess: onJoined, onError: (e) => setError(errorText(e)) });
  const signOut = useSignOut();
  return (
    <div className="screen narrow">
      <h2>Vào nhóm</h2>
      <label className="field"><span>Mã mời</span><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="LVT-XXXX" /></label>
      <label className="field"><span>Tên hiển thị</span><Input value={name} onChange={(e) => setName(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <ActionButton type="button" className="btn pri" disabled={!code.trim() || !name.trim() || join.isPending} onClick={() => join.mutate()}>Vào nhóm</ActionButton>
      <ActionButton type="button" className="btn ghost" disabled={signOut.isPending} onClick={() => signOut.mutate()}>Đăng xuất</ActionButton>
      {signOut.isError && <p className="err" role="alert">Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.</p>}
    </div>
  );
}

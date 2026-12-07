import { Input } from '@chakra-ui/react';
import { ActionButton } from '../../shared/ui/ActionButton';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';

/** Email one-time code sign-in (no passwords). */
export function SignIn({ onSignedIn }: { onSignedIn?: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const send = useMutation({ mutationFn: () => api.signIn(email.trim()), onSuccess: () => setSent(true), onError: () => setError('Không gửi được mã, kiểm tra email nhé.') });
  const verify = useMutation({ mutationFn: () => api.verifyCode(email.trim(), code.trim()), onSuccess: () => onSignedIn?.(), onError: () => setError('Mã không đúng hoặc đã hết hạn.') });
  return (
    <div className="screen narrow">
      <h2>Calis Lê Văn Tám</h2>
      <label className="field"><span>Email</span><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      {!sent ? (
        <ActionButton type="button" className="btn pri" disabled={!email.includes('@')} onClick={() => send.mutate()}>Gửi mã đăng nhập</ActionButton>
      ) : (
        <>
          <label className="field"><span>Mã 6 số trong email</span><Input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <ActionButton type="button" className="btn pri" disabled={code.trim().length < 6} onClick={() => verify.mutate()}>Đăng nhập</ActionButton>
        </>
      )}
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}

import { ActionButton } from '../../shared/ui/ActionButton';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../../shared/api';
import { isIosApp } from '../../shared/ios/iosBridge';
import { useOnceMutation } from '../../shared/useOnceMutation';

/** Sign-in: Google only (knowledge/decisions/google-sign-in.md). */
export function SignIn() {
  const [failed, setFailed] = useState(false);
  const qc = useQueryClient();
  const start = useOnceMutation({
    mutationFn: () => api.signInWithGoogle(),
    onSuccess: () => { if (isIosApp) void qc.resetQueries({ queryKey: ['me'] }); },
    onError: () => setFailed(true),
  });
  useEffect(() => {
    const check = () => { void api.lastSignInFailed().then((f) => { if (f) setFailed(true); }); };
    check();
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) { start.reset(); check(); }
    };
    addEventListener('pageshow', onShow);
    return () => removeEventListener('pageshow', onShow);
  }, []);
  return (
    <div className="screen narrow">
      <h2>Calis Lê Văn Tám</h2>
      <ActionButton type="button" className="btn pri" disabled={start.isPending} onClick={() => { setFailed(false); start.mutate(); }}>Đăng nhập bằng Google</ActionButton>
      {failed && <p className="err" role="alert">Đăng nhập Google chưa hoàn tất. Thử lại nhé.</p>}
    </div>
  );
}

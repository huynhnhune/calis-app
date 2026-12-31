import { useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { forgetWork } from './keptWork';
import { iosForgetPushToken, iosPushToken, isIosApp } from './ios/iosBridge';
import { useOnceMutation } from './useOnceMutation';

/** Signs out on this device and drops everything the app holds about the group; App then shows the sign-in screen. */
export function useSignOut() {
  const qc = useQueryClient();
  return useOnceMutation({
    mutationFn: async () => {
      if (isIosApp) {
        const token = await iosPushToken();
        if (token) { await api.unsubscribePush(token); await iosForgetPushToken(); }
      }
      await api.signOut();
    },
    onSuccess: async () => {
      forgetWork(qc);
      history.replaceState(null, '', location.pathname);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      await qc.resetQueries({ queryKey: ['me'] });
    },
  });
}

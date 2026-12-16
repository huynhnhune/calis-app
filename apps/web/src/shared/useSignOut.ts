import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { forgetWork } from './keptWork';

/** Signs out on this device and drops everything the app holds about the group; App then shows the sign-in screen. */
export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: async () => {
      forgetWork(qc);
      history.replaceState(null, '', location.pathname);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      await qc.resetQueries({ queryKey: ['me'] });
    },
  });
}

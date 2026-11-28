import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { switchTrialUser, trialMembers } from '../shared/api/local/localApi';

/** Trial mode only: shows that data is local and switches the signed-in sample member. */
export function TrialBar() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['trial-members'], queryFn: trialMembers, staleTime: Infinity });
  const [who, setWho] = useState<string | null>(null);
  const value = who ?? list.data?.current ?? '';
  return (
    <div className="trial-bar" role="note">
      <span>Chế độ thử · dữ liệu mất khi tải lại</span>
      <select aria-label="Đang là" value={value} onChange={(e) => {
        switchTrialUser(e.target.value);
        setWho(e.target.value);
        void qc.resetQueries({ predicate: (q) => q.queryKey[0] !== 'trial-members' });
      }}>
        {(list.data?.members ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
    </div>
  );
}

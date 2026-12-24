import { Select } from '../shared/ui/Select';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { switchTrialUser, trialMembers } from '../shared/api/local/localApi';

/** Trial mode only: the header's member switch, as in the prototype ("Đang xem với tư cách"). */
export function TrialWho() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['trial-members'], queryFn: trialMembers, staleTime: Infinity });
  const [who, setWho] = useState<string | null>(null);
  const value = who ?? list.data?.current ?? '';
  return (
    <div className="who">
      <label htmlFor="trial-who">Đang xem với tư cách</label>
      <Select id="trial-who" value={value} onChange={(e) => {
        switchTrialUser(e.target.value);
        setWho(e.target.value);
        void qc.resetQueries({ predicate: (q) => q.queryKey[0] !== 'trial-members' });
      }}>
        {(list.data?.members ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}{m.role === 'leader' ? ' (trưởng nhóm)' : m.role === 'vice_lead' ? ' (vice lead)' : ''}</option>)}
      </Select>
    </div>
  );
}

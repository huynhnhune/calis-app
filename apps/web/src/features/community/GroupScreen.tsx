import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Emoji } from '../../shared/api/types';
import { EMOJI, feedSentence } from '../../shared/labels';

/** Group tab: feed with reactions, and challenges. */
export function GroupScreen() {
  const [tab, setTab] = useState<'feed' | 'challenge'>('feed');
  return (
    <div className="screen">
      <header className="screen-head"><h2>Nhóm</h2></header>
      <div className="seg" role="group" aria-label="Mục">
        <button type="button" aria-pressed={tab === 'feed'} onClick={() => setTab('feed')}>Bảng tin</button>
        <button type="button" aria-pressed={tab === 'challenge'} onClick={() => setTab('challenge')}>Challenge</button>
      </div>
      {tab === 'feed' ? <Feed /> : <Challenges />}
    </div>
  );
}

function Feed() {
  const qc = useQueryClient();
  const feed = useQuery({ queryKey: ['feed'], queryFn: () => api.feed() });
  const react = useMutation({ mutationFn: (v: { id: string; emoji: Emoji }) => api.toggleReaction(v.id, v.emoji), onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }) });
  if (feed.isSuccess && feed.data.length === 0) return <p className="muted">Chưa có hoạt động nào.</p>;
  return (
    <>{(feed.data ?? []).map((e) => (
      <article key={e.id} className="card post">
        <p>{feedSentence(e)}</p>
        <div className="reacts">
          {(Object.keys(EMOJI) as Emoji[]).map((k) => {
            const n = e.reactions[k]?.length ?? 0;
            return <button key={k} type="button" className="react" onClick={() => react.mutate({ id: e.id, emoji: k })}>{`${EMOJI[k]}${n ? ` ${n}` : ''}`}</button>;
          })}
        </div>
        {e.comments.map((c, i) => <p key={i} className="cm small"><b>{c.name}</b> {c.body}</p>)}
      </article>
    ))}</>
  );
}

function Challenges() {
  const list = useQuery({ queryKey: ['challenges'], queryFn: () => api.challenges() });
  if (list.isSuccess && list.data.length === 0) return <p className="muted">Chưa có challenge nào.</p>;
  return (
    <>{(list.data ?? []).map((c) => (
      <article key={c.id} className="card">
        <h3>{c.name}</h3>
        <p className="small muted">{c.participants} người tham gia{c.myRank ? ` · bạn hạng ${c.myRank}` : ''}</p>
        {c.progress && (
          <>
            <div className="bar"><i style={{ width: `${(c.progress.done / c.progress.total) * 100}%` }} /></div>
            <p className="small"><b>{`${c.progress.done}/${c.progress.need} ngày`}</b> cần đạt · còn {c.progress.daysLeft} ngày</p>
            {!c.progress.possible && !c.progress.passed && <p className="small warn">Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: {c.penalty}</p>}
          </>
        )}
      </article>
    ))}</>
  );
}

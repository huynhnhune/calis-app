import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Emoji } from '../../shared/api/types';
import { EMOJI, errorText, feedSentence } from '../../shared/labels';
import { PhotoImg, PhotoPicker } from '../../shared/PhotoParts';
import { Challenges } from './Challenges';

type Tab = 'feed' | 'challenge' | 'album';
const TABS: Array<[Tab, string]> = [['feed', 'Bảng tin'], ['challenge', 'Challenge'], ['album', 'Album']];

/** Group tab: feed with reactions, challenges and the album. */
export function GroupScreen() {
  const [tab, setTab] = useState<Tab>('feed');
  return (
    <div className="screen">
      <header className="screen-head"><h2>Nhóm</h2></header>
      <div className="seg" role="group" aria-label="Mục">
        {TABS.map(([t, label]) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{label}</button>)}
      </div>
      {tab === 'feed' && <Feed />}
      {tab === 'challenge' && <Challenges />}
      {tab === 'album' && <Album />}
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

function Album() {
  const qc = useQueryClient();
  const album = useQuery({ queryKey: ['album'], queryFn: () => api.album() });
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const post = useMutation({
    mutationFn: (f: File) => api.uploadPhoto('album', f, caption.trim(), null),
    onSuccess: () => { setFile(null); setCaption(''); setError(''); return qc.invalidateQueries({ queryKey: ['album'] }); },
    onError: (e) => setError(errorText(e)),
  });
  return (
    <>
      <section className="card">
        <PhotoPicker label={file ? `Đổi ảnh (${file.name})` : 'Chọn ảnh'} onPick={setFile} className="btn ghost" />
        {file && (
          <div className="editor">
            <label className="field"><span>Chú thích</span><input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Không bắt buộc" /></label>
            <button type="button" className="btn pri" disabled={post.isPending} onClick={() => post.mutate(file)}>{post.isPending ? 'Đang tải lên…' : 'Đăng ảnh'}</button>
          </div>
        )}
        {error && <p className="err" role="alert">{error}</p>}
      </section>
      {album.isSuccess && album.data.length === 0 && <p className="muted">Chưa có ảnh nào.</p>}
      <div className="album-grid">
        {(album.data ?? []).map((p) => (
          <figure key={p.id} className="album-item">
            <PhotoImg kind={p.kind} path={p.path} alt={[p.caption, p.ownerName].filter(Boolean).join(' · ')} />
            {p.caption && <figcaption className="small">{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </>
  );
}

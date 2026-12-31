import { Select } from '../../shared/ui/Select';
import { Input } from '@chakra-ui/react';
import { ViewTabs } from '../../shared/ui/ViewTabs';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { addDays, dayLabel } from '@calis/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../../shared/api';
import type { Emoji, Photo } from '../../shared/api/types';
import { Avatar } from '../../shared/Avatar';
import { EMOJI, ago, errorText, feedText } from '../../shared/labels';
import { PhotoDialog, PhotoImg, PhotoPicker } from '../../shared/PhotoParts';
import { useOnceMutation } from '../../shared/useOnceMutation';
import { useMe } from '../../shared/useMe';
import { leads } from '../../shared/roles';
import { Challenges } from './Challenges';

type Tab = 'feed' | 'challenge' | 'album';
const TABS: Array<[Tab, string]> = [['feed', 'Bảng tin'], ['challenge', 'Challenge'], ['album', 'Album']];

/** Group tab: feed with reactions, challenges and the album. */
export function GroupScreen() {
  const [, initialTab, initialChallenge] = location.hash.split('/');
  const [tab, setTab] = useState<Tab>(initialTab === 'challenge' ? 'challenge' : 'feed');
  const [openChallenge, setOpenChallenge] = useState<string | null>(initialTab === 'challenge' ? initialChallenge ?? null : null);
  if (tab === 'challenge' && openChallenge) {
    return <div className="screen"><Challenges open={openChallenge} onOpen={setOpenChallenge} /></div>;
  }
  return (
    <div className="screen">
      <GroupCover />
      <ViewTabs label="Mục trong nhóm" value={tab} options={TABS} onChange={setTab}>
        {tab === 'feed' && <Feed />}
        {tab === 'challenge' && <Challenges open={null} onOpen={setOpenChallenge} />}
        {tab === 'album' && <Album />}
      </ViewTabs>
    </div>
  );
}

function GroupCover() {
  const me = useMe();
  const today = api.today();
  const qc = useQueryClient();
  const [viewCover, setViewCover] = useState(false);
  const roster = useQuery({ queryKey: ['roster', today], queryFn: () => api.roster(today) });
  const cover = useQuery({ queryKey: ['group-cover'], queryFn: () => api.groupCover() });
  const [error, setError] = useState('');
  const upload = useOnceMutation({
    mutationFn: (file: File) => api.uploadPhoto('cover', file, '', null),
    onSuccess: () => { setError(''); return qc.invalidateQueries({ queryKey: ['group-cover'] }); },
    onError: (e) => setError(errorText(e)),
  });
  const members = roster.data ?? [];
  return (
    <Panel as="section" className="card group-cover" aria-label="Thành viên nhóm">
      {cover.data ? <ActionButton type="button" className="photo-thumb" aria-label="Xem ảnh bìa nhóm" onClick={() => setViewCover(true)}>
        <PhotoImg kind="cover" path={cover.data.path} alt="Ảnh bìa nhóm" className="group-cover-img" />
      </ActionButton> : (
        <svg className="group-cover-art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="180" fill="var(--accent-soft)" />
          <circle cx="262" cy="44" r="20" fill="currentColor" opacity=".18" />
          <g fill="currentColor" opacity=".2"><circle cx="38" cy="98" r="30" /><circle cx="72" cy="86" r="34" /><circle cx="294" cy="102" r="28" /></g>
          <rect x="0" y="146" width="320" height="34" fill="currentColor" opacity=".15" />
          <g stroke="currentColor" strokeLinecap="round" fill="none">
            <path d="M118 146V60M206 146V60M112 60h100" strokeWidth="5" />
            <path d="M234 146v-36M290 146v-36M228 110h68M234 122h56" strokeWidth="4" />
            <path d="M152 60l4 26M172 60l-4 26M162 92v30M162 122l-6 22M162 122l6 22" strokeWidth="4" />
          </g>
          <circle cx="162" cy="84" r="7" fill="currentColor" />
        </svg>
      )}
      <div className="group-cover-bar">
        <div className="stack" aria-label={`${members.length} thành viên`}>
          {members.slice(0, 5).map((m) => <Avatar key={m.userId} id={m.userId} name={m.name} size="sm" />)}
          {members.length > 5 && <span className="av sm more" aria-hidden="true">+{members.length - 5}</span>}
        </div>
        <span className="group-cover-count small muted">{roster.isSuccess ? `${members.length} thành viên` : 'Đang tải thành viên…'}</span>
        {leads(me.data?.role) && (
          <PhotoPicker label={upload.isPending ? 'Đang tải…' : cover.data ? 'Đổi ảnh' : 'Thêm ảnh'}
            onPick={(file) => upload.mutate(file)} disabled={upload.isPending} className="btn sm" />
        )}
      </div>
      {viewCover && cover.data && <PhotoDialog photo={cover.data} onClose={() => setViewCover(false)} />}
      {(roster.isError || cover.isError || error) && (
        <p className="err" role="alert">{error || (roster.isError ? errorText(roster.error) : errorText(cover.error))}</p>
      )}
    </Panel>
  );
}

function Feed() {
  const me = useMe();
  const qc = useQueryClient();
  const photos = useQuery({ queryKey: ['album'], queryFn: () => api.album() });
  const [viewPhoto, setViewPhoto] = useState<Photo | null>(null);
  const feed = useQuery({ queryKey: ['feed'], queryFn: () => api.feed() });
  const react = useOnceMutation({ key: ({ id, emoji }: { id: string; emoji: Emoji }) => `${id}:${emoji}`, mutationFn: (v: { id: string; emoji: Emoji }) => api.toggleReaction(v.id, v.emoji), onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }) });
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <PhotoPost label="+ Đăng ảnh" />
      {feed.isError && <p className="err" role="alert">Không tải được bảng tin. {errorText(feed.error)}</p>}
      {feed.isSuccess && feed.data.length === 0 && <p className="muted small center">Chưa có hoạt động nào.</p>}
      {(feed.data ?? []).map((e) => {
        const photo = photos.data?.find((p) => p.id === e.payload.photo_id);
        return <article key={e.id} className="card post">
          <div className="row nowrap">
            <Avatar id={e.actorId ?? e.id} name={e.actorName} />
            <div className="grow">
              <p className="txt"><b>{e.actorName}</b> {feedText(e)}</p>
              <p className="small muted">{ago(e.createdAt)}</p>
            </div>
          </div>
          {photo && <>
            <ActionButton type="button" aria-label="Xem ảnh lớn" className="photo-thumb feed-photo" onClick={() => setViewPhoto(photo)}>
              <PhotoImg kind={photo.kind} path={photo.path} alt={photo.caption || `Ảnh của ${photo.ownerName}`} />
            </ActionButton>
            {photo.caption && <p>{photo.caption}</p>}
          </>}
          <div className="reacts">
            {(Object.keys(EMOJI) as Emoji[]).map((k) => {
              const who = e.reactions[k] ?? [];
              return (
                <ActionButton key={k} type="button" className="react" aria-pressed={Boolean(me.data && who.includes(me.data.id))}
                  onClick={() => react.mutate({ id: e.id, emoji: k })}>{`${EMOJI[k]}${who.length ? ` ${who.length}` : ''}`}</ActionButton>
              );
            })}
            <ActionButton type="button" className="react comment-toggle" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
              {`Bình luận${e.comments.length ? ` ${e.comments.length}` : ''}`}</ActionButton>
          </div>
          {open === e.id && <Comments eventId={e.id} comments={e.comments} />}
        </article>;
      })}
      {viewPhoto && <PhotoDialog photo={viewPhoto} onClose={() => setViewPhoto(null)} />}
    </>
  );
}

function Comments({ eventId, comments }: { eventId: string; comments: Array<{ name: string; body: string }> }) {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const add = useOnceMutation({
    key: (body: string) => body,
    mutationFn: (body: string) => api.addComment(eventId, body),
    onSuccess: () => { setText(''); setError(''); return qc.invalidateQueries({ queryKey: ['feed'] }); },
    onError: (e) => setError(errorText(e)),
  });
  return (
    <>
      {comments.map((c, i) => <p key={i} className="cm"><b>{c.name}</b> {c.body}</p>)}
      <form className="inline-form" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) add.mutate(text.trim()); }}>
        <Input value={text} onChange={(ev) => setText(ev.target.value)} placeholder="Viết bình luận…" aria-label="Bình luận" maxLength={500} />
        <ActionButton type="submit" className="btn sm" disabled={!text.trim() || add.isPending}>Gửi</ActionButton>
      </form>
      {error && <p className="err" role="alert">{error}</p>}
    </>
  );
}

/** A full-width picker; once a photo is chosen it becomes a small form with a preview and a caption. */
function PhotoPost({ label }: { label: string }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [preview, setPreview] = useState('');
  const [sessionId, setSessionId] = useState('');
  const today = api.today();
  const sessions = useQuery({ queryKey: ['photo-sessions', today],
    queryFn: () => api.sessions(addDays(today, -14), today), enabled: Boolean(file) });
  useEffect(() => {
    if (!file || !URL.createObjectURL) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [error, setError] = useState('');
  const post = useOnceMutation({
    mutationFn: (f: File) => api.uploadPhoto(sessionId ? 'session' : 'album', f, caption.trim(), sessionId || null),
    onSuccess: () => {
      setFile(null); setCaption(''); setSessionId(''); setError('');
      return Promise.all([qc.invalidateQueries({ queryKey: ['album'] }), qc.invalidateQueries({ queryKey: ['feed'] })]);
    },
    onError: (e) => setError(errorText(e)),
  });
  if (!file) return <PhotoPicker label={label} onPick={setFile} className="btn block" />;
  return (
    <Panel as="section" className="card editor" aria-label="Đăng ảnh">
      {preview && <img className="photo-preview" src={preview} alt="Ảnh sắp đăng" />}
      <label className="field"><span>Chú thích</span><Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="VD: Sáng nay cả nhóm đủ 10 người" /></label>
      <label className="field"><span>Gắn với buổi tập</span>
        <Select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
          <option value="">Không gắn</option>
          {(sessions.data ?? []).filter((s) => s.checkedIn).map((s) => <option key={s.id} value={s.id}>{s.title} · {dayLabel(s.day)}</option>)}
        </Select>
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <ActionButton type="button" className="btn pri" disabled={post.isPending} onClick={() => post.mutate(file)}>{post.isPending ? 'Đang tải lên…' : 'Đăng ảnh'}</ActionButton>
        <ActionButton type="button" className="btn" onClick={() => { setFile(null); setSessionId(''); }}>Hủy</ActionButton>
      </div>
    </Panel>
  );
}

function Album() {
  const [viewPhoto, setViewPhoto] = useState<Photo | null>(null);
  const album = useQuery({ queryKey: ['album'], queryFn: () => api.album() });
  return (
    <>
      <PhotoPost label="+ Thêm ảnh" />
      {album.isSuccess && album.data.length === 0 && (
        <p className="muted small center">Chưa có ảnh nào. Ảnh đăng trên bảng tin và ảnh các buổi tập sẽ hiện ở đây.</p>
      )}
      <div className="album">
        {(album.data ?? []).map((p) => (
          <figure key={p.id} className="album-item">
            <ActionButton type="button" className="photo-thumb" aria-label={`Xem ảnh của ${p.ownerName}`} onClick={() => setViewPhoto(p)}>
              <PhotoImg kind={p.kind} path={p.path} alt={[p.caption, p.ownerName].filter(Boolean).join(' · ')} />
            </ActionButton>
            {p.caption && <figcaption className="small">{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {viewPhoto && <PhotoDialog photo={viewPhoto} onClose={() => setViewPhoto(null)} />}
    </>
  );
}

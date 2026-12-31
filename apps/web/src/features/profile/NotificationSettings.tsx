import { ActionButton } from '../../shared/ui/ActionButton';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';
import { errorText } from '../../shared/labels';
import { useOnceMutation } from '../../shared/useOnceMutation';
import { disablePush, enablePush, pushState, type PushState } from '../../shared/push';
import { isIosApp, iosEnablePush, iosForgetPushToken, iosPushState, iosPushToken, iosRememberPushToken } from '../../shared/ios/iosBridge';

const VALUE: Record<PushState, string> = { on: 'Bật', off: 'Tắt', denied: 'Bị chặn', install: 'Cần cài app', unsupported: 'Không hỗ trợ' };

/** Profile settings row: turn notifications on or off on this device. Permission is asked only after a tap. */
export function NotificationSettings() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const state = useQuery({
    queryKey: ['push-state'],
    queryFn: () => (isIosApp ? iosPushState() : pushState()),
    refetchOnWindowFocus: isIosApp ? 'always' : true,
  });
  const done = () => { setError(''); return qc.invalidateQueries({ queryKey: ['push-state'] }); };
  const onError = (e: unknown) => setError(errorText(e));
  const enable = useOnceMutation({
    mutationFn: async () => {
      if (isIosApp) {
        const d = await iosEnablePush();
        if (d) {
          await api.subscribeApns(d.token, d.environment);
          await iosRememberPushToken(d.token);
        }
        return;
      }
      const s = await enablePush(); if (s) await api.subscribePush(s.endpoint, s.p256dh, s.auth);
    },
    onSuccess: done, onError,
  });
  const disable = useOnceMutation({
    mutationFn: async () => {
      if (isIosApp) {
        const t = await iosPushToken();
        if (t) await api.unsubscribePush(t);
        await iosForgetPushToken();
        return;
      }
      const endpoint = await disablePush(); if (endpoint) await api.unsubscribePush(endpoint);
    },
    onSuccess: done, onError,
  });
  const s = state.data;

  return (
    <>
      <ActionButton type="button" className="menu-row" aria-label="Thông báo" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="grow">Thông báo</span>{s && <span className="val">{VALUE[s]}</span>}<span className="chev" aria-hidden="true">›</span></ActionButton>
      {open && s && (
        <div className="menu-body">
          {s === 'off' && <>
            <p className="small muted">Nhắc lúc 21:00 nếu chưa tập, khi có người nhắc bạn, khi buổi tập chung bị hủy, khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn và khi có người bình luận bài của bạn.</p>
            <ActionButton type="button" className="btn pri" disabled={enable.isPending} onClick={() => enable.mutate()}>Bật thông báo</ActionButton>
          </>}
          {s === 'on' && <>
            <p className="small muted">Thiết bị này đang nhận thông báo.</p>
            {isIosApp && <p className="small muted">Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.</p>}
            <ActionButton type="button" className="btn" disabled={disable.isPending} onClick={() => disable.mutate()}>Tắt thông báo</ActionButton>
          </>}
          {s === 'install' && <p className="small">Trên iPhone, mở app trong Safari, bấm Chia sẻ → Thêm vào MH chính, rồi mở app từ Màn hình chính để bật thông báo.</p>}
          {s === 'denied' && (isIosApp
            ? <p className="small">Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.</p>
            : <p className="small">Bạn đã chặn thông báo. Vào Cài đặt của trình duyệt hoặc điện thoại, cho phép thông báo cho app rồi quay lại đây.</p>)}
          {s === 'unsupported' && <p className="small muted">Trình duyệt này chưa hỗ trợ thông báo.</p>}
          {error && <p className="err" role="alert">{error}</p>}
        </div>
      )}
    </>
  );
}

// Vietnamese interface text derived from data. Metric names stay English (knowledge/domain/glossary.md).
import type { BodyMetric, FeedEvent, Level, Section, TestName } from './api/types';
import { dayLabel } from '@calis/domain';

export const TEST_NAME: Record<TestName, string> = {
  pushup: 'Max Push-ups', pullup: 'Max Pull-ups', dips: 'Max Dips', plank: 'Plank', hang: 'Dead Hang',
};
export const SKILL_NAME: Record<string, string> = {
  front_lever: 'Front lever', planche: 'Planche', handstand: 'Handstand', muscle_up: 'Muscle-up',
};
/** A park session's own name, or null for the default "Buổi tập chung" (the screen already says it is one). */
export const sessionName = (title: string) => (title === 'Buổi tập chung' ? null : title);
export const WEEKDAY_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const EMOJI = { fire: '🔥', muscle: '💪', clap: '👏', wow: '😮' } as const;

/** What happened, without the actor's name (the feed shows the name in bold before it). */
export function feedText(e: FeedEvent): string {
  const p = e.payload as Record<string, string | number>;
  switch (e.kind) {
    case 'photo': return 'đã đăng ảnh tập luyện';
    case 'pr': return `phá kỷ lục ${TEST_NAME[p.test as TestName] ?? p.test}: ${p.value} (cũ ${p.previous})`;
    case 'skill': return `lên bậc ${p.stage} ${SKILL_NAME[p.skill as string] ?? p.skill}`;
    case 'streak': return `đạt chuỗi ${p.days} ngày tập liên tục`;
    case 'challenge_rank': return `lên hạng ${p.rank} trong challenge`;
    case 'session_cancelled': return `hủy buổi tập chung ${dayLabel(String(p.day))}: ${p.reason}`;
    default: return 'có cập nhật mới';
  }
}

export function feedSentence(e: FeedEvent): string {
  return `${e.actorName} ${feedText(e)}`;
}

/** The small label under a feed event, as in the prototype ("Kỷ lục · 2 giờ trước"). */
/** "vừa xong", "5 phút trước", "2 giờ trước", "3 ngày trước". */
export function ago(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (min < 1) return 'vừa xong';
  if (min < 60) return `${min} phút trước`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} giờ trước`;
  return `${Math.floor(min / (24 * 60))} ngày trước`;
}

/** Maps database error messages to Vietnamese. */
export function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes('challenge not found')) return 'Challenge này không còn nữa.';
  if (m.includes('was cancelled')) return 'Challenge đã hủy nên không thay đổi được nữa.';
  if (m.includes('changed by someone else')) return 'Challenge vừa được người khác sửa. Mở lại để xem bản mới.';
  if (m.includes('only a running challenge can be cancelled')) return 'Chỉ hủy được challenge đang chạy.';
  if (m.includes('only an upcoming challenge can be deleted')) return 'Chỉ xóa được challenge chưa bắt đầu.';
  if (m.includes('an ended challenge cannot be edited')) return 'Challenge đã kết thúc nên không sửa được nữa.';
  if (m.includes('a started challenge only takes')) return 'Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.';
  if (m.includes('the type cannot change')) return 'Đã có người tham gia nên không đổi được loại challenge.';
  if (m.includes('start day cannot be before today')) return 'Ngày bắt đầu không được trước hôm nay.';
  if (m.includes('needs a name')) return 'Challenge cần có tên.';
  if (m.includes('end day cannot be before the start day')) return 'Ngày kết thúc không được trước ngày bắt đầu.';
  if (m.includes('minimum rate must be')) return 'Tỉ lệ tối thiểu phải từ 1 đến 100%.';
  if (m.includes('cannot be more than the days')) return 'Mục tiêu không được lớn hơn số ngày của challenge.';
  if (m.includes('one entry takes at most')) return 'Mỗi lần ghi tối đa 10.000 rep.';
  if (m.includes("cannot change the leader's level or days")) return 'Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.';
  if (m.includes('only the group leader')) return 'Chỉ trưởng nhóm làm được việc này.';
  if (m.includes('expired')) return 'Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.';
  if (m.includes('invite code is invalid')) return 'Mã mời không đúng. Kiểm tra lại giúp mình nhé.';
  if (m.includes('reason')) return 'Cần ghi lý do.';
  if (m.includes('every exercise')) return 'Hãy tick hoặc bỏ qua (kèm lý do) mọi bài trước khi hoàn thành.';
  if (m.includes('nobody trains')) return 'Không ai tập vào ngày đã chọn.';
  if (m.includes('only the leader')) return 'Chỉ trưởng nhóm hoặc vice lead làm được việc này.';
  if (m.includes('before photo')) return 'Cần gửi ảnh trước khi tham gia.';
  if (m.includes('last three days')) return 'Ảnh sau mở trong 3 ngày cuối của challenge.';
  if (m.includes('check in to the session')) return 'Check-in buổi tập trước khi thêm ảnh.';
  if (m.includes('already checked in')) return 'Bạn đã check-in buổi này nên không đổi được nữa.';
  if (m.includes('target in whole days')) return 'Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.';
  if (m.includes('not running') || m.includes('has ended')) return 'Challenge chưa bắt đầu hoặc đã kết thúc.';
  if (m.includes('decode') || m.includes('encode')) return 'Không đọc được ảnh này, thử ảnh khác nhé.';
  return 'Có lỗi xảy ra, thử lại sau nhé.';
}

export const BODY_METRIC: Record<BodyMetric, { name: string; unit: string }> = {
  weight: { name: 'Body Weight', unit: 'kg' }, waist: { name: 'Waist', unit: 'cm' }, chest: { name: 'Chest', unit: 'cm' },
  arm: { name: 'Arm', unit: 'cm' }, rhr: { name: 'Resting HR', unit: 'bpm' },
};
export const LEVEL_NAME: Record<Level, string> = { base: 'Nền tảng', mid: 'Trung cấp', adv: 'Nâng cao' };
export const SECTION_NAME: Record<Section, string> = { warm: 'Khởi động', skill: 'Kỹ năng', main: 'Sức mạnh chính', acc: 'Phụ trợ, core', cool: 'Giãn cơ' };
export const SECTION_ORDER: Section[] = ['warm', 'skill', 'main', 'acc', 'cool'];

/** Signed percent with a Vietnamese decimal comma, e.g. -2,7%. */
export function pct(n: number): string {
  return `${n > 0 ? '+' : ''}${n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

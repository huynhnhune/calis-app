// Vietnamese interface text derived from data. Metric names stay English (knowledge/domain/glossary.md).
import type { FeedEvent, TestName } from './api/types';
import { dayLabel } from '@calis/domain';

export const TEST_NAME: Record<TestName, string> = {
  pushup: 'Max Push-ups', pullup: 'Max Pull-ups', dips: 'Max Dips', plank: 'Plank', hang: 'Dead Hang',
};
export const SKILL_NAME: Record<string, string> = {
  front_lever: 'Front lever', planche: 'Planche', handstand: 'Handstand', muscle_up: 'Muscle-up',
};
export const WEEKDAY_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const EMOJI = { fire: '🔥', muscle: '💪', clap: '👏', wow: '😮' } as const;

export function feedSentence(e: FeedEvent): string {
  const p = e.payload as Record<string, string | number>;
  switch (e.kind) {
    case 'pr': return `${e.actorName} phá kỷ lục ${TEST_NAME[p.test as TestName] ?? p.test}: ${p.value} (cũ ${p.previous})`;
    case 'skill': return `${e.actorName} lên bậc ${p.stage} ${SKILL_NAME[p.skill as string] ?? p.skill}`;
    case 'streak': return `${e.actorName} đạt chuỗi ${p.days} ngày tập liên tục`;
    case 'challenge_rank': return `${e.actorName} lên hạng ${p.rank} trong challenge`;
    case 'checkin': return `${e.actorName} đã check-in buổi tập chung`;
    case 'session_cancelled': return `${e.actorName} hủy buổi tập chung ${dayLabel(String(p.day))}: ${p.reason}`;
    default: return `${e.actorName} có cập nhật mới`;
  }
}

/** Maps database error messages to Vietnamese. */
export function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes('expired')) return 'Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.';
  if (m.includes('invite code is invalid')) return 'Mã mời không đúng. Kiểm tra lại giúp mình nhé.';
  if (m.includes('reason')) return 'Cần ghi lý do.';
  if (m.includes('every exercise')) return 'Hãy tick hoặc bỏ qua (kèm lý do) mọi bài trước khi hoàn thành.';
  if (m.includes('nobody trains')) return 'Không ai tập vào ngày đã chọn.';
  if (m.includes('only the leader')) return 'Chỉ trưởng nhóm làm được việc này.';
  return 'Có lỗi xảy ra, thử lại sau nhé.';
}

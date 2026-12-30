// spec: challenges (Cancelled challenge in the list and on its page, Older app and a cancelled challenge) — change edit-challenge
// spec: challenges (Consistency target within the challenge's days) — change challenge-polish
import { describe, expect, it } from 'vitest';
import { errorText } from './labels';

const msg = (m: string) => errorText(new Error(m));

describe('errorText', () => {
  it('errorText: challenge not found gives Challenge này không còn nữa.', () => {
    expect(msg('challenge not found')).toBe('Challenge này không còn nữa.');
  });
  it('errorText: was cancelled gives Challenge đã hủy nên không thay đổi được nữa.', () => {
    expect(msg('was cancelled')).toBe('Challenge đã hủy nên không thay đổi được nữa.');
  });
  it('errorText: changed by someone else gives Challenge vừa được người khác sửa. Mở lại để xem bản mới.', () => {
    expect(msg('changed by someone else')).toBe('Challenge vừa được người khác sửa. Mở lại để xem bản mới.');
  });
  it('errorText: only a running challenge can be cancelled gives Chỉ hủy được challenge đang chạy.', () => {
    expect(msg('only a running challenge can be cancelled')).toBe('Chỉ hủy được challenge đang chạy.');
  });
  it('errorText: only an upcoming challenge can be deleted gives Chỉ xóa được challenge chưa bắt đầu.', () => {
    expect(msg('only an upcoming challenge can be deleted')).toBe('Chỉ xóa được challenge chưa bắt đầu.');
  });
  it('errorText: an ended challenge cannot be edited gives Challenge đã kết thúc nên không sửa được nữa.', () => {
    expect(msg('an ended challenge cannot be edited')).toBe('Challenge đã kết thúc nên không sửa được nữa.');
  });
  it('errorText: a started challenge only takes gives Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.', () => {
    expect(msg('a started challenge only takes')).toBe('Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.');
  });
  it('errorText: the type cannot change gives Đã có người tham gia nên không đổi được loại challenge.', () => {
    expect(msg('the type cannot change')).toBe('Đã có người tham gia nên không đổi được loại challenge.');
  });
  it('errorText: start day cannot be before today gives Ngày bắt đầu không được trước hôm nay.', () => {
    expect(msg('start day cannot be before today')).toBe('Ngày bắt đầu không được trước hôm nay.');
  });
  it('errorText: needs a name gives Challenge cần có tên.', () => {
    expect(msg('needs a name')).toBe('Challenge cần có tên.');
  });
  it('errorText: end day cannot be before the start day gives Ngày kết thúc không được trước ngày bắt đầu.', () => {
    expect(msg('end day cannot be before the start day')).toBe('Ngày kết thúc không được trước ngày bắt đầu.');
  });
  it('errorText: minimum rate must be gives Tỉ lệ tối thiểu phải từ 1 đến 100%.', () => {
    expect(msg('minimum rate must be')).toBe('Tỉ lệ tối thiểu phải từ 1 đến 100%.');
  });
  it('Older app check-in on a cancelled challenge (mapper): the cancelled message keeps "not running"', () => {
    const raw = 'this challenge was cancelled and is not running';
    expect(raw.includes('not running')).toBe(true);
    expect(msg(raw)).toBe('Challenge đã hủy nên không thay đổi được nữa.');
  });
  it('errorText: existing mappings are unchanged', () => {
    expect(msg('only the leader can do this')).toBe('Chỉ trưởng nhóm hoặc vice lead làm được việc này.');
    expect(msg('not running')).toBe('Challenge chưa bắt đầu hoặc đã kết thúc.');
    expect(msg('target in whole days')).toBe('Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.');
  });
});

describe("Consistency target within the challenge's days", () => {
  it('errorText: cannot be more than the days gives Mục tiêu không được lớn hơn số ngày của challenge.', () => {
    expect(msg('consistency target cannot be more than the days')).toBe('Mục tiêu không được lớn hơn số ngày của challenge.');
  });
  it('errorText: the new message contains none of the old mapper keys', () => {
    const text = msg('consistency target cannot be more than the days');
    for (const key of ['target in whole days', 'not running', 'has ended', 'reason', 'before photo', 'only the leader', 'expired']) {
      expect(text.includes(key)).toBe(false);
    }
  });
});

describe('errorText: entry limit', () => {
  it('errorText: one entry takes at most 10000 gives Mỗi lần ghi tối đa 10.000 rep.', () => {
    expect(msg('one entry takes at most 10000')).toBe('Mỗi lần ghi tối đa 10.000 rep.');
  });
});

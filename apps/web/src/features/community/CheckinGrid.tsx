import type { CheckinDay, CheckinDayState } from '../../shared/api/types';

const LABEL: Record<CheckinDayState, string> = {
  done: 'đã check-in',
  missed: 'không check-in',
  today_open: 'hôm nay, chưa check-in',
  today_done: 'hôm nay, đã check-in',
  upcoming: 'chưa tới',
};

const CLASS: Record<CheckinDayState, string> = {
  done: 'done',
  missed: 'missed',
  today_open: 'today',
  today_done: 'done today',
  upcoming: 'upcoming',
};

export function CheckinGrid({ days }: { days: CheckinDay[] }) {
  return (
    <ol className="checkin-grid" aria-label="Ngày check-in">
      {days.map((d) => (
        <li key={d.n} className={CLASS[d.state]} aria-label={`Ngày ${d.n}, ${d.day.slice(8, 10)}/${d.day.slice(5, 7)}: ${LABEL[d.state]}`}>
          {d.n}
        </li>
      ))}
    </ol>
  );
}

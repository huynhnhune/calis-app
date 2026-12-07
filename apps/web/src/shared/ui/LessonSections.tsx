import { comboText, dose } from '@calis/domain';
import type { Item, Progress } from '../api/types';
import { SECTION_NAME, SECTION_ORDER } from '../labels';
import { useExerciseNames } from '../useExerciseNames';

/** A workout grouped by part of the session, dose on the right (prototype lessonSections). */
export function LessonSections({ items }: { items: Item[] }) {
  const names = useExerciseNames();
  return <>{SECTION_ORDER.map((section) => {
    const rows = items.filter((i) => i.section === section);
    return rows.length > 0 && <div className="ls-sec" key={section}>
      <span className="lab">{SECTION_NAME[section]}</span>
      {rows.map((i) => <div className="ls-it" key={i.position}>
        <span>{i.name}{i.parts && <small className="muted"> ({comboText(i.parts, names)})</small>}</span>
        <b className="num">{dose(i)}</b>
      </div>)}
    </div>;
  })}</>;
}

/** What was trained on a past day: ✓ done, – skipped with the reason (prototype logHTML). */
export function TrainingLog({ items, progress }: { items: Item[]; progress: Progress[] }) {
  return <div className="log">{items.map((item, index) => {
    const skip = progress[index]?.skip;
    return <div className={`log-it ${skip ? 'sk' : ''}`} key={item.position}>
      <span className="log-mk" aria-hidden="true">{skip ? '–' : '✓'}</span>
      <span className="grow">{item.name}{skip && <small> · bỏ qua: {skip}</small>}</span>
      <b className="num">{dose(item)}</b>
    </div>;
  })}</div>;
}

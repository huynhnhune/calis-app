import type { SVGAttributes } from 'react';
import type { IconType } from 'react-icons';
import {
  LuCalendar, LuCheck, LuChevronUp, LuClipboardList, LuFlame, LuHouse, LuSnowflake, LuTreeDeciduous, LuTrophy, LuUser, LuUsers,
} from 'react-icons/lu';

/**
 * The one icon set for the app and the prototype: Lucide through react-icons, 2px outline strokes.
 * The prototype gets the same SVG as generated strings: after changing this list run
 * `npm run icons:sync -w @calis/web`; `icons.test.tsx` fails while the two differ.
 */
export const ICONS = {
  calendar: LuCalendar,
  park: LuTreeDeciduous,
  group: LuUsers,
  me: LuUser,
  assign: LuClipboardList,
  home: LuHouse,
  flame: LuFlame,
  check: LuCheck,
  rest: LuSnowflake,
  trophy: LuTrophy,
  levelUp: LuChevronUp,
} satisfies Record<string, IconType>;

export type IconName = keyof typeof ICONS;

/** Per-icon changes to the Lucide default: the streak flame is solid, the done tick heavier. */
export const ICON_PROPS: Partial<Record<IconName, SVGAttributes<SVGElement>>> = {
  flame: { fill: 'currentColor' },
  check: { strokeWidth: 3 },
};

/** Size comes from CSS (the --icon-* tokens), never from the icon. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  const Svg = ICONS[name];
  return <Svg aria-hidden="true" focusable="false" className={className} {...ICON_PROPS[name]} />;
}

import { Avatar as ChakraAvatar } from '@chakra-ui/react';
import type { CSSProperties } from 'react';

/** A round avatar with the member's initials on a colour of their own, as in the prototype (.av). */
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toLocaleUpperCase('vi');
}

/** The ten hues the prototype gives its members; all keep white initials readable at 42% saturation, 32% lightness. */
const HUES = [150, 210, 25, 330, 265, 190, 45, 95, 300, 5];

/** A stable hue per member, so the same person keeps the same colour everywhere. */
export function hueOf(id: string): number {
  let h = 2166136261;
  for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return HUES[(h >>> 0) % HUES.length]!;
}

export function Avatar({ id, name, size = '' }: { id: string; name: string; size?: '' | 'sm' | 'lg' }) {
  return (
    <ChakraAvatar.Root className={`av ${size}`.trim()} unstyled style={{ '--h': hueOf(id) } as CSSProperties} aria-hidden="true" title={name}>
      <ChakraAvatar.Fallback>{initials(name)}</ChakraAvatar.Fallback>
    </ChakraAvatar.Root>
  );
}

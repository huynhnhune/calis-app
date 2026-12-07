// @vitest-environment node
// spec: app-shell (one icon set for the prototype and the app)
import { readFileSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Icon, ICONS, type IconName } from './icons';

const PROTOTYPE = new URL('../../../../prototype/index.html', import.meta.url);
const START = '/* icons:start, generated from apps/web/src/shared/icons.tsx by npm run icons:sync -w @calis/web */';
const END = '/* icons:end */';

/** The SVG an icon renders, without the 1em size react-icons adds: CSS sizes icons. */
function iconMarkup(name: IconName) {
  return renderToStaticMarkup(<Icon name={name} />).replace(/ (width|height)="1em"| style="[^"]*"/g, '');
}

function generated() {
  const entries = (Object.keys(ICONS) as IconName[]).map((name) => `  ${name}:'${iconMarkup(name)}'`);
  return `${START}\nconst ICON={\n${entries.join(',\n')}\n};\n${END}`;
}

describe('icons', () => {
  it('the prototype uses the same icons as the app', () => {
    const html = readFileSync(PROTOTYPE, 'utf8');
    const start = html.indexOf(START), end = html.indexOf(END);
    expect(start, 'icons block in prototype/index.html').toBeGreaterThan(-1);
    const current = html.slice(start, end + END.length);
    if (process.env.UPDATE_PROTOTYPE_ICONS) writeFileSync(PROTOTYPE, html.replace(current, generated()));
    else expect(current, 'run npm run icons:sync -w @calis/web').toBe(generated());
  });

  it('renders outline icons without a fixed size', () => {
    const svg = iconMarkup('park');
    expect(svg).toContain('stroke-width="2"');
    expect(svg).not.toMatch(/width="1em"|height="1em"/);
    expect(iconMarkup('flame')).toContain('fill="currentColor"');
  });
});

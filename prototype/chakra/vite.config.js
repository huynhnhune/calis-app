import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const source = new URL('../index.html', import.meta.url);
const moduleId = 'virtual:calis-prototype';
const resolvedId = '\0' + moduleId;

function readPrototype() {
  const raw = readFileSync(source, 'utf8');
  const split = raw.indexOf('<header class="top">');
  const script = raw.lastIndexOf('<script>');
  const end = raw.indexOf('</script>', script);
  if (split < 0 || script < split || end < script) throw new Error('Prototype markup or controller is missing');
  return {
    head: raw.slice(0, split),
    body: raw.slice(split, script),
    controller: raw.slice(script + '<script>'.length, end),
  };
}

export default defineConfig({
  build: {
    rolldownOptions: {
      onwarn(warning, warn) {
        // This client-only prototype does not use React Server Components.
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE' || !warning.message.includes('use client')) warn(warning);
      },
    },
  },
  plugins: [{
    name: 'calis-prototype',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const { head, body } = readPrototype();
        return html.replace('</head>', () => head + '</head>').replace('<body>', () => '<body>' + body);
      },
    },
    resolveId(id) { if (id === moduleId) return resolvedId; },
    load(id) {
      if (id !== resolvedId) return;
      this.addWatchFile(source.pathname);
      return readPrototype().controller;
    },
  }],
});

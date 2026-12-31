import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const dir = resolve(process.argv[2] ?? 'apps/web/src');
const hookSuffix = `shared${sep}useOnceMutation.ts`;
const offending = /import\s+(type\s+)?\{[^}]*\buseMutation\b[^}]*\}\s+from\s+['"]@tanstack\/react-query['"]/;

function sourceFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = join(folder, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    if (!/\.tsx?$/.test(entry.name)) return [];
    return [full];
  });
}

const offenders = sourceFiles(dir)
  .filter((file) => !file.endsWith(hookSuffix))
  .filter((file) => !/\.test\.tsx?$/.test(file))
  .filter((file) => offending.test(readFileSync(file, 'utf8')))
  .map((file) => relative(dir, file));

for (const file of offenders) console.log(file);

if (offenders.length > 0) {
  console.log(`${offenders.length} files import useMutation outside useOnceMutation`);
  process.exit(1);
}

console.log('ok');

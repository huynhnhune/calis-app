# Minimal OKF v0.2 conformance check: every non-reserved .md has parseable frontmatter with a non-empty type.
import sys, os, re
root = sys.argv[1]; bad = 0; n = 0
for dp, _, fs in os.walk(root):
    for f in fs:
        if not f.endswith('.md'): continue
        p = os.path.join(dp, f); rel = os.path.relpath(p, root); n += 1
        s = open(p, encoding='utf-8').read()
        if rel in ('log.md',): continue
        m = re.match(r'^---\n(.*?)\n---\n', s, re.S)
        if rel == 'index.md':
            if not m or 'okf_version' not in m.group(1): print('index.md: missing okf_version'); bad += 1
            continue
        if not m: print(rel, ': no frontmatter'); bad += 1; continue
        kv = {}
        for line in m.group(1).splitlines():
            k, _, v = line.partition(':')
            if not _: print(rel, ': bad line', line); bad += 1
            kv[k.strip()] = v.strip()
            if v.strip().count(': ') and not v.strip().startswith(('"', '[')): print(rel, ': unquoted colon in', k); bad += 1
        if not kv.get('type'): print(rel, ': missing type'); bad += 1
print(f'{n} files, {bad} problems')
sys.exit(1 if bad else 0)

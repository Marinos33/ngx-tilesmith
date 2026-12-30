import { readFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const major = (v) => Number(String(v).match(/\d+/)?.[0]);
const root = read('package.json');
const lib = read('projects/ngx-tilesmith/package.json');
const ng = major(root.dependencies['@angular/core']);
if (major(lib.peerDependencies['@angular/core']) !== ng || major(lib.version) !== ng) {
  console.error(`Package and peer dependency majors must match Angular ${ng}`);
  process.exit(1);
}

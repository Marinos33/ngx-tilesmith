// Usage: node scripts/check-release.mjs v22.3.0 [--notes]
// Fails when the tag, the versions or the changelog disagree. --notes prints the changelog section.
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const [tag = '', option] = process.argv.slice(2);
const version = tag.replace(/^v/, '');
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const lock = JSON.parse(read('package-lock.json'));
const versions = {
  'package.json': JSON.parse(read('package.json')).version,
  'package-lock.json': lock.version,
  'package-lock.json (root package)': lock.packages[''].version,
  'projects/ngx-tilesmith/package.json': JSON.parse(read('projects/ngx-tilesmith/package.json')).version,
};
for (const [file, found] of Object.entries(versions)) {
  if (tag !== `v${found}`) fail(`${file} has version ${found}, the tag is "${tag}"`);
}
const sections = read('CHANGELOG.md').replaceAll('\r\n', '\n').split(/^## /m).slice(1);
const section = sections.find((s) => s.split('\n', 1)[0].split(' ')[0] === version);
const notes = section?.slice(section.indexOf('\n') + 1).trim();
if (!notes) fail(`CHANGELOG.md has no section for ${version}`);
if (option === '--notes') console.log(notes);

'use strict';

// No Markdown dependencies. Check the link forms used by the GitHub guides.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const guides = ['README.md', ...fs.readdirSync(path.join(root, 'assets/locales'))
    .filter(name => name.endsWith('.json') && name !== 'locale.schema.json')
    .map(name => 'docs/i18n/README.' + path.basename(name, '.json') + '.md')];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const badge = /Antigravity-(\d+\.\d+\.\d+)_tested/;
const version = read('README.md').match(badge)?.[1];
if (!version) throw Error('Missing Antigravity version badge in README.md');

for (const file of guides) {
    const source = read(file);
    const fail = message => { throw Error(file + ': ' + message); };
    if (source.match(badge)?.[1] !== version) fail('expected Antigravity ' + version);
    if (!source.includes('https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe')) {
        fail('missing latest download');
    }
    const targets = new Set();
    for (const [, link] of source.matchAll(/(?:href="|src="|\]\()([^"\s)]+)/g)) {
        if (/^(?:https?:|customization:|#)/.test(link)) continue;
        const target = path.resolve(root, path.dirname(file), link.split('#')[0]);
        if (!fs.existsSync(target)) fail('missing ' + link);
        targets.add(target);
    }
    for (const other of guides) {
        if (other !== file && !targets.has(path.resolve(root, other))) fail('missing language link to ' + other);
    }
}
console.log('Checked ' + guides.length + ' guides for Antigravity ' + version);

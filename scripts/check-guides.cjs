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

const pluginGuides = ['plugins/regravity/README.md', 'plugins/regravity/README.zh-CN.md'];
const references = [
    'README.zh-CN.md', 'AGENTS.md', 'plugins/regravity/skills/regravity/SKILL.md',
    ...fs.readdirSync(path.join(root, 'docs')).filter(name => name.endsWith('.md')).map(name => 'docs/' + name),
    ...fs.readdirSync(path.join(root, '.agents/skills'), { withFileTypes: true })
        .filter(entry => entry.isDirectory()).map(entry => '.agents/skills/' + entry.name + '/SKILL.md'),
];

function checkLinks(file, translations = []) {
    const source = read(file);
    const fail = message => { throw Error(file + ': ' + message); };
    if (guides.includes(file)) {
        if (source.match(badge)?.[1] !== version) fail('expected Antigravity ' + version);
        if (!source.includes('https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe')) {
            fail('missing latest download');
        }
        const sections = source.split(/^## /m);
        const tail = sections[sections.length - 1] || '';
        for (const n of ['1.', '2.', '3.']) {
            if (!new RegExp('^' + n.replace('.', '\\.') + '\\s+', 'm').test(tail)) {
                fail('missing disclaimer clause ' + n);
            }
        }
    }
    const targets = new Set();
    const prose = source.replace(/```[^]*?```|`[^`\n]+`/g, '');
    for (const [, link] of prose.matchAll(/(?:href="|src="|\]\()([^"\s)]+)/g)) {
        if (/^(?:https?:|customization:|#)/.test(link)) continue;
        const target = path.resolve(root, path.dirname(file), link.split('#')[0]);
        if (!fs.existsSync(target)) fail('missing ' + link);
        targets.add(target);
    }
    for (const other of translations) {
        if (other !== file && !targets.has(path.resolve(root, other))) fail('missing language link to ' + other);
    }
}

for (const group of [guides, pluginGuides]) {
    for (const file of group) checkLinks(file, group);
}
const pluginHeadingCounts = pluginGuides.map(file => (read(file).match(/^## /gm) || []).length);
if (pluginHeadingCounts[0] !== pluginHeadingCounts[1] || pluginHeadingCounts[0] === 0) {
    throw Error(`Plugin README heading count mismatch: ${pluginGuides[0]} (${pluginHeadingCounts[0]}) vs ${pluginGuides[1]} (${pluginHeadingCounts[1]})`);
}
for (const file of references) checkLinks(file);

const repoVersion = read('VERSION').trim();
const pluginManifest = JSON.parse(read('plugins/regravity/plugin.json'));
if (pluginManifest.version !== repoVersion) {
    throw Error(`plugins/regravity/plugin.json version ${pluginManifest.version} does not match VERSION ${repoVersion}`);
}
const rootLicense = fs.readFileSync(path.join(root, 'LICENSE'));
const pluginLicensePath = path.join(root, 'plugins/regravity/LICENSE');
if (!fs.existsSync(pluginLicensePath) || !rootLicense.equals(fs.readFileSync(pluginLicensePath))) {
    throw Error('plugins/regravity/LICENSE must exist and match root LICENSE byte-for-byte');
}
console.log(`Checked ${guides.length} guides for Antigravity ${version} and ${pluginGuides.length} plugin guides for v${repoVersion}, plus ${references.length} reference documents`);

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
execFileSync(process.execPath, ['scripts/catalog.cjs'], { stdio: 'inherit' });
for (const directory of ['src', 'scripts']) {
  for (const name of fs.readdirSync(directory)) {
    if (name.endsWith('.js') || name.endsWith('.cjs')) {
      execFileSync(process.execPath, ['--check', path.join(directory, name)], { stdio: 'inherit' });
    }
  }
}
const manifest = require('../package.json');
const lock = require('../package-lock.json');
if (manifest.version !== lock.version || manifest.version !== lock.packages[''].version) {
  throw new Error('package.json e package-lock.json possuem versões diferentes.');
}
console.log('Catálogo, sintaxe e versões verificados.');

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
// O preload expõe window.desktop: declarar um global com o mesmo nome quebra o app no Electron (tela preta).
for (const name of fs.readdirSync('src').filter(n => n.endsWith('.js'))) {
  if (/^(?:const|let|var)\s[^;]*\bdesktop\s*=/m.test(fs.readFileSync(path.join('src', name), 'utf8'))) throw new Error(name + ' declara o global "desktop", que conflita com o preload.');
}
const manifest = require('../package.json');
const lock = require('../package-lock.json');
if (manifest.version !== lock.version || manifest.version !== lock.packages[''].version) {
  throw new Error('package.json e package-lock.json possuem versões diferentes.');
}
console.log('Catálogo, sintaxe e versões verificados.');

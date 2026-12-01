const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const groups = ['packages/runtime', 'packages/compiler'];

groups.forEach(group => {
  const dir = path.join(root, group);
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(entry => {
    const target = path.join(dir, entry);
    if (!fs.statSync(target).isDirectory()) return;
    const pkgPath = path.join(target, 'package.json');
    if (!fs.existsSync(pkgPath)) return;
    const { name } = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (!name || !name.startsWith('@we-debug/')) return;
    const link = path.join(root, 'node_modules', name);
    fs.rmSync(link, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(path.relative(path.dirname(link), target), link, 'dir');
    console.log(`linked ${name} -> ${group}/${entry}`);
  });
});

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const links = {
  '@we-debug/core': 'packages/runtime/core',
  '@we-debug/miniprogram': 'packages/runtime/miniprogram',
  '@we-debug/compiler-core': 'packages/compiler/core'
};

Object.keys(links).forEach(name => {
  const target = path.join(root, links[name]);
  const link = path.join(root, 'node_modules', name);
  if (!fs.existsSync(target)) return;
  fs.rmSync(link, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(path.relative(path.dirname(link), target), link, 'dir');
  console.log(`linked ${name} -> ${links[name]}`);
});

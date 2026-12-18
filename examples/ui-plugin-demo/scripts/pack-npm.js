const fs = require('fs');
const path = require('path');
const { collectNpmFiles } = require('../../../packages/compiler/core');

const projectDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
const names = Object.keys(pkg.dependencies || {});
const npmRoot = path.join(projectDir, 'dist/miniprogram_npm');

fs.rmSync(npmRoot, { recursive: true, force: true });

const files = collectNpmFiles(names, projectDir, 'miniprogram_npm');
files.forEach(file => {
  const dest = path.join(projectDir, 'dist', file.relative);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (file.sourcePath) fs.copyFileSync(file.sourcePath, dest);
  else fs.writeFileSync(dest, file.contents);
});

console.log(`[pack-npm] ${names.length} packages, ${files.length} files -> dist/miniprogram_npm`);

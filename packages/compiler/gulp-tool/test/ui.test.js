const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const Vinyl = require('vinyl');
const weDebug = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function run(root, relatives) {
  const src = path.join(root, 'src');
  return new Promise((resolve, reject) => {
    const out = [];
    const stream = weDebug({ baseDir: src, projectDir: root, npmDirname: 'npm' });
    stream.on('data', file => out.push(file));
    stream.on('error', reject);
    stream.on('end', () => resolve(out));
    relatives.forEach(r => {
      const abs = path.join(src, r);
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-ui-'));
  write(root, {
    'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0' } }),
    'node_modules/demo-plugin/package.json': JSON.stringify({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { panel: 'panel/index' } }
    }),
    'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/panel/index.js': 'Component({})',
    'node_modules/demo-plugin/dist/panel/index.wxml': '<view>panel</view>',
    'node_modules/demo-plugin/dist/panel/index.wxss': '.a{}',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  });

  const wxmlOnly = await run(root, ['pages/index/index.wxml']);
  assert.deepStrictEqual(wxmlOnly.map(file => file.relative.split(path.sep).join('/')).sort(), [
    'npm/demo-plugin/panel/index.wxml',
    'pages/index/index.wxml',
    'we-debug-host/index.wxml'
  ]);

  const scripts = await run(root, ['app.js', 'app.json']);
  assert.deepStrictEqual(scripts.map(file => file.relative.split(path.sep).join('/')).sort(), [
    'app.js',
    'app.json',
    'npm/demo-plugin/panel/index.js',
    'npm/demo-plugin/panel/index.json',
    'we-debug-host/index.js',
    'we-debug-host/index.json',
    'we-debug-host/manifest.js'
  ]);
  const pluginScript = scripts.find(
    file => file.relative.split(path.sep).join('/') === 'npm/demo-plugin/panel/index.js'
  );
  assert.strictEqual(pluginScript.contents.toString(), 'Component({})');
  const hostJson = scripts.find(file => file.relative.split(path.sep).join('/') === 'we-debug-host/index.json');
  assert.strictEqual(hostJson.base, path.join(root, 'src'));
  console.log('✓ gulp-tool 按扩展名推送 UI 文件');
})().catch(e => {
  console.error('✗ gulp-tool 按扩展名推送 UI 文件\n', e);
  process.exitCode = 1;
});

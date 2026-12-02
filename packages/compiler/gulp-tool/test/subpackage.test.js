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

function run(root, relatives, outputBase) {
  const src = path.join(root, 'src');
  const base = outputBase || src;
  return new Promise((resolve, reject) => {
    const out = [];
    const stream = weDebug({
      baseDir: src,
      projectDir: root,
      npmDirname: 'npm',
      entryFile: './utils/we-debug/index',
      subpackage: true
    });
    stream.on('data', file => out.push(file));
    stream.on('error', reject);
    stream.on('end', () => resolve(out));
    relatives.forEach(r => {
      const source = path.join(src, r);
      stream.write(new Vinyl({ cwd: root, base, path: path.join(base, r), contents: fs.readFileSync(source) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-sub-'));
  write(root, {
    'package.json': JSON.stringify({
      devDependencies: { '@we-debug/miniprogram': '1.0.0', 'demo-plugin': '1.0.0' }
    }),
    'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
      name: '@we-debug/miniprogram',
      miniprogram: 'dist'
    }),
    'node_modules/@we-debug/miniprogram/dist/index/index.js': 'Component({})',
    'node_modules/@we-debug/miniprogram/dist/index/index.json': JSON.stringify({
      component: true,
      componentGenerics: {
        'plugin-host': {
          default: '../host-empty/index'
        }
      }
    }),
    'node_modules/@we-debug/miniprogram/dist/index/index.wxml': '<view />',
    'node_modules/demo-plugin/package.json': JSON.stringify({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { panel: 'panel/index' } }
    }),
    'node_modules/demo-plugin/dist/index.js': 'module.exports = {}',
    'node_modules/demo-plugin/dist/panel/index.js': 'Component({})',
    'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>',
    'src/utils/we-debug/index.js': [
      `require("../../npm/@we-debug/miniprogram/index.js")`,
      `require("../../npm/demo-plugin/index.js")`,
      `require("../../npm/unrelated/index.js")`
    ].join('\n')
  });

  const scripts = await run(root, ['app.js', 'utils/we-debug/index.js']);
  const byPath = {};
  scripts.forEach(file => {
    byPath[file.relative.split(path.sep).join('/')] = file;
  });
  assert.deepStrictEqual(Object.keys(byPath).sort(), [
    'app.js',
    'we-debug-pkg/entry/index.js',
    'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js',
    'we-debug-pkg/miniprogram_npm/demo-plugin/index.js',
    'we-debug-pkg/miniprogram_npm/demo-plugin/panel/index.js',
    'we-debug-pkg/placeholder/index.js',
    'we-debug-pkg/we-debug-host/index.js',
    'we-debug-pkg/we-debug-host/manifest.js',
    'we-debug-stub.js'
  ]);
  assert.strictEqual(byPath['app.js'].contents.toString(), `require('./we-debug-stub.js')\nApp({})`);
  assert.strictEqual(
    byPath['we-debug-pkg/entry/index.js'].contents.toString(),
    [
      `require("../miniprogram_npm/@we-debug/miniprogram/index.js")`,
      `require("../miniprogram_npm/demo-plugin/index.js")`,
      `require("../../npm/unrelated/index.js")`
    ].join('\n')
  );
  assert.strictEqual(
    byPath['we-debug-pkg/placeholder/index.js'].contents.toString(),
    `require('../we-debug-host/manifest.js');\nrequire('../entry/index.js');\nPage({});\n`
  );
  assert.strictEqual(byPath['we-debug-stub.js'].base, path.join(root, 'src'));
  console.log('✓ gulp-tool 分包模式搬迁入口并推送分包文件');

  const dist = path.join(root, 'dist');
  const compiledScripts = await run(root, ['app.js', 'utils/we-debug/index.js'], dist);
  const compiledByPath = {};
  compiledScripts.forEach(file => {
    compiledByPath[file.relative.split(path.sep).join('/')] = file;
  });
  assert.ok(compiledByPath['we-debug-pkg/entry/index.js']);
  assert.strictEqual(
    compiledByPath['we-debug-pkg/entry/index.js'].contents.toString(),
    [
      `require("../miniprogram_npm/@we-debug/miniprogram/index.js")`,
      `require("../miniprogram_npm/demo-plugin/index.js")`,
      `require("../../npm/unrelated/index.js")`
    ].join('\n')
  );
  assert.strictEqual(compiledByPath['app.js'].contents.toString(), `require('./we-debug-stub.js')\nApp({})`);
  assert.ok(compiledByPath['we-debug-stub.js']);
  console.log('✓ gulp-tool 支持编译后 Vinyl 路径');
})().catch(e => {
  console.error('✗ gulp-tool 分包模式搬迁入口并推送分包文件\n', e);
  process.exitCode = 1;
});

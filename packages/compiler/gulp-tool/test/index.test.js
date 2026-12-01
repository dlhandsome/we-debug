const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const Vinyl = require('vinyl');
const weDebug = require('../dist');

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-'));
  const files = {
    'src/app.json': JSON.stringify({
      pages: ['pages/index/index', 'pages/sheet/sheet'],
      subpackages: [{ root: 'sub', pages: ['detail/detail'] }]
    }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>',
    'src/pages/sheet/sheet.wxml': '<page-container show />',
    'src/sub/detail/detail.wxml': '<view>detail</view>',
    'src/components/card/card.wxml': '<view>card</view>'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

function walk(dir, files = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, files);
    else files.push(abs);
  });
  return files;
}

function run(root, options) {
  const src = path.join(root, 'src');
  return new Promise((resolve, reject) => {
    const out = {};
    const stream = weDebug(options);
    stream.on('data', file => {
      out[file.relative.split(path.sep).join('/')] = String(file.contents);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve(out));
    const firstFile = path.join(src, 'components/card/card.wxml');
    const files = [firstFile, ...walk(src).filter(abs => abs !== firstFile)];
    files.forEach(abs => {
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = createProject();
  const lifecycleFiles = {};
  function lifecyclePlugin(plugin) {
    plugin.register({
      pluginName: 'lifecycle-test',
      beforeInit(file) {
        lifecycleFiles.beforeInit = file.relative;
      },
      onInit(file) {
        lifecycleFiles.onInit = file.relative;
      }
    });
  }
  try {
    const out = await run(root, {
      baseDir: path.join(root, 'src'),
      entryFile: './utils/we-debug/index',
      filter: 'sub/',
      plugins: [{ package: lifecyclePlugin, options: {} }]
    });
    assert.deepStrictEqual(lifecycleFiles, {
      beforeInit: 'components/card/card.wxml',
      onInit: 'components/card/card.wxml'
    });
    assert.strictEqual(out['pages/index/index.wxml'], '<view>index</view><we-debug useCustomMask="{{false}}" />');
    assert.strictEqual(out['pages/sheet/sheet.wxml'], '<page-container show /><we-debug useCustomMask="{{true}}" />');
    assert.strictEqual(out['sub/detail/detail.wxml'], '<view>detail</view>');
    assert.strictEqual(out['components/card/card.wxml'], '<view>card</view>');
    assert.strictEqual(out['app.js'], `require('./utils/we-debug/index')\nApp({})`);
    assert.deepStrictEqual(JSON.parse(out['app.json']).usingComponents, {
      'we-debug': '@we-debug/miniprogram/index/index'
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('✓ gulp-tool 注入行为');
})().catch(e => {
  console.error('✗ gulp-tool 注入行为\n', e);
  process.exitCode = 1;
});

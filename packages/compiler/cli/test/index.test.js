const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { injectSync } = require('../dist');

const BIN = path.resolve(__dirname, '../bin/we-debug.js');

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-cli-'));
  const files = {
    'src/app.json': JSON.stringify({
      pages: ['pages/index/index', 'pages/sheet/sheet'],
      subpackages: [{ root: 'sub', pages: ['detail/detail'] }]
    }),
    'src/app.js': 'App({})',
    'src/app.wxss': 'page{}',
    'src/pages/index/index.wxml': '<view>index</view>',
    'src/pages/index/index.js': 'Page({})',
    'src/pages/sheet/sheet.wxml': '<page-container show />',
    'src/sub/detail/detail.wxml': '<view>detail</view>',
    'src/components/card/card.wxml': '<view>card</view>',
    'src/utils/we-debug/index.js': 'module.exports = {}'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

const read = (root, f) => fs.readFileSync(path.join(root, f), 'utf-8');

const tests = {
  'outDir 模式：输出注入后的项目，源码不变'() {
    const root = createProject();
    const calls = [];
    const result = injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      entryFile: './utils/we-debug/index',
      silent: true,
      plugins: [
        {
          package: tool => {
            assert.strictEqual(tool.meta.pages.length, 3);
            tool.register({
              pluginName: 'test',
              onInit: () => calls.push('onInit'),
              script: file => {
                if (file.relative === path.join('utils', 'we-debug', 'index.js')) {
                  file.contents = Buffer.from(`// plugin\n${file.contents}`);
                }
              },
              afterInsertWxml: file => calls.push(`afterInsertWxml:${file.extname}`)
            });
          }
        }
      ]
    });

    assert.deepStrictEqual(result.injectedPages.sort(), [
      'pages/index/index',
      'pages/sheet/sheet',
      'sub/detail/detail'
    ]);
    assert.strictEqual(
      read(root, 'dist/pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
    assert.strictEqual(
      read(root, 'dist/pages/sheet/sheet.wxml'),
      '<page-container show /><we-debug useCustomMask="{{true}}" />'
    );
    assert.strictEqual(read(root, 'dist/components/card/card.wxml'), '<view>card</view>');
    assert.strictEqual(read(root, 'dist/app.js'), `require('./utils/we-debug/index')\nApp({})`);
    assert.strictEqual(
      JSON.parse(read(root, 'dist/app.json')).usingComponents['we-debug'],
      '@we-debug/miniprogram/index/index'
    );
    assert.strictEqual(read(root, 'dist/app.wxss'), 'page{}');
    assert.strictEqual(read(root, 'dist/utils/we-debug/index.js'), '// plugin\nmodule.exports = {}');
    assert.strictEqual(read(root, 'src/app.js'), 'App({})');
    assert.strictEqual(calls[0], 'onInit');
    assert.strictEqual(calls.filter(c => c === 'afterInsertWxml:.wxml').length, 3);
  },

  '原地模式：只改写需要注入的文件，重复执行会跳过'() {
    const root = createProject();
    const baseDir = path.join(root, 'src');
    const first = injectSync({ baseDir, silent: true });
    assert.strictEqual(first.writtenFiles, 5);
    assert.ok(read(root, 'src/sub/detail/detail.wxml').endsWith('<we-debug useCustomMask="{{false}}" />'));

    const second = injectSync({ baseDir, silent: true });
    assert.strictEqual(second.skipped, true);
    assert.strictEqual(read(root, 'src/app.js').match(/require\(/g).length, 1);

    const forced = injectSync({ baseDir, silent: true, force: true });
    assert.strictEqual(forced.injectedPages.length, 0);
    assert.strictEqual(read(root, 'src/pages/index/index.wxml').match(/<we-debug/g).length, 1);
  },

  '原地模式发现新增 UI 插件时不会被已有 entry require 跳过'() {
    const root = createProject();
    const baseDir = path.join(root, 'src');
    injectSync({ baseDir, projectDir: root, silent: true });
    const plugin = {
      'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0' } }),
      'node_modules/demo-plugin/package.json': JSON.stringify({
        name: 'demo-plugin',
        miniprogram: 'dist',
        wedebug: { components: { panel: 'panel/index' } }
      }),
      'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}'
    };
    Object.keys(plugin).forEach(f => {
      const abs = path.join(root, f);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, plugin[f]);
    });

    const second = injectSync({ baseDir, projectDir: root, silent: true });
    assert.strictEqual(second.skipped, false);
    assert.ok(fs.existsSync(path.join(baseDir, 'we-debug-host/manifest.js')));
    const app = read(root, 'src/app.js');
    assert.ok(app.indexOf(`require('./we-debug-host/manifest.js')`) < app.indexOf(`require('we-debug/index.js')`));
  },

  'filter 与 exclude'() {
    const root = createProject();
    const result = injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      filter: [/sub\//, 'sheet'],
      exclude: 'utils/we-debug',
      silent: true
    });
    assert.deepStrictEqual(result.injectedPages, ['pages/index/index']);
    assert.strictEqual(read(root, 'dist/sub/detail/detail.wxml'), '<view>detail</view>');
    assert.ok(!fs.existsSync(path.join(root, 'dist/utils/we-debug/index.js')));
  },

  'UI 插件：输出宿主、清单与插件文件'() {
    const root = createProject();
    const plugin = {
      'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0' } }),
      'node_modules/demo-plugin/package.json': JSON.stringify({
        name: 'demo-plugin',
        miniprogram: 'dist',
        wedebug: { components: { panel: 'panel/index' } }
      }),
      'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
      'node_modules/demo-plugin/dist/panel/index.wxml': '<view>panel</view>'
    };
    Object.keys(plugin).forEach(f => {
      fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
      fs.writeFileSync(path.join(root, f), plugin[f]);
    });
    execFileSync('node', [BIN, '-b', 'src', '-o', 'dist', '-s'], { cwd: root });
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-host/index.js')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-host/manifest.js')));
    assert.strictEqual(read(root, 'dist/miniprogram_npm/demo-plugin/panel/index.wxml'), '<view>panel</view>');
    assert.ok(read(root, 'dist/pages/index/index.wxml').includes('generic:plugin-host="we-debug-host"'));

    execFileSync('node', [BIN, '-b', 'src', '-o', 'plain', '--no-ui-discover', '-s'], { cwd: root });
    assert.ok(!fs.existsSync(path.join(root, 'plain/we-debug-host')));
  },

  'CLI：读取配置文件并支持参数覆盖'() {
    const root = createProject();
    fs.writeFileSync(
      path.join(root, 'wedebug.config.js'),
      `module.exports = { baseDir: 'src', outDir: 'dist', compName: 'my-debug', wxml: '<my-debug />' };`
    );
    execFileSync('node', [BIN, 'inject', '--out-dir', 'out', '-s'], { cwd: root });
    assert.ok(!fs.existsSync(path.join(root, 'dist')));
    assert.strictEqual(read(root, 'out/pages/index/index.wxml'), '<view>index</view><my-debug />');
    assert.ok(JSON.parse(read(root, 'out/app.json')).usingComponents['my-debug']);

    assert.throws(() => execFileSync('node', [BIN, '--unknown'], { cwd: root, stdio: 'pipe' }));
  }
};

let failed = 0;
Object.keys(tests).forEach(name => {
  try {
    tests[name]();
    console.log(`✓ ${name}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${name}\n`, e);
  }
});
process.exitCode = failed ? 1 : 0;

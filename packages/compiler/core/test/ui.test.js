const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { Injector, VirtualFile } = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function createProject(pluginPackage) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-ui-'));
  write(root, {
    'package.json': JSON.stringify({ dependencies: { 'demo-plugin': '1.0.0', lodash: '1.0.0' } }),
    'node_modules/lodash/package.json': JSON.stringify({ name: 'lodash' }),
    'node_modules/demo-plugin/package.json': JSON.stringify(
      pluginPackage || {
        name: 'demo-plugin',
        miniprogram: 'dist',
        wedebug: {
          components: { panel: 'components/panel/index', Cashier: 'components/cashier/index' },
          pages: ['pages/feedback/index']
        }
      }
    ),
    'node_modules/demo-plugin/dist/components/panel/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/components/panel/index.js': 'Component({})',
    'node_modules/demo-plugin/dist/components/panel/index.d.ts': 'export {}',
    'node_modules/demo-plugin/dist/components/cashier/index.json': '{"component":true}',
    'node_modules/demo-plugin/dist/pages/feedback/index.js': 'Page({})',
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  });
  return root;
}

function transform(injector, root, relative) {
  const abs = path.join(root, 'src', relative);
  const file = new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
  injector.transform(file);
  return String(file.contents);
}

function createInjector(root, options) {
  const injector = new Injector(Object.assign({ baseDir: path.join(root, 'src'), projectDir: root }, options));
  injector.init();
  return injector;
}

const tests = {
  '自动发现 UI 插件并生成宿主、清单与拷贝文件'() {
    const root = createProject();
    const injector = createInjector(root);
    assert.deepStrictEqual(
      injector.uiPlugins.map(p => p.name),
      ['demo-plugin']
    );

    const files = {};
    injector.getUIFiles().forEach(f => {
      files[f.relative] = f;
    });

    assert.deepStrictEqual(JSON.parse(String(files['we-debug-host/index.json'].contents)), {
      component: true,
      usingComponents: {
        'wdp-0-panel': '/miniprogram_npm/demo-plugin/components/panel/index',
        'wdp-1-cashier': '/miniprogram_npm/demo-plugin/components/cashier/index'
      }
    });
    const wxml = String(files['we-debug-host/index.wxml'].contents);
    assert.ok(
      wxml.includes(
        `<wdp-0-panel class="wedebug-panel" wx:if="{{active.componentId === 'c0'}}" props="{{active.props}}" data-id="c0" bind:close="onClose" />`
      )
    );
    assert.ok(
      wxml.includes(
        `<wdp-1-cashier wx:if="{{overlays.c1}}" props="{{overlays.c1.props}}" data-id="c1" bind:close="onClose" />`
      )
    );
    assert.strictEqual(
      String(files['we-debug-host/index.wxss'].contents),
      '.wedebug-panel { display: block; height: 100%; }\n'
    );
    assert.strictEqual(
      String(files['we-debug-host/index.js'].contents),
      `Component({ behaviors: [require('@we-debug/miniprogram/host-behavior')] });\n`
    );
    const manifest = String(files['we-debug-host/manifest.js'].contents);
    assert.ok(manifest.startsWith(`require('@we-debug/miniprogram').registerUIManifest(`));
    assert.ok(manifest.includes('"Cashier": "c1"'));
    assert.ok(manifest.includes('"pages/feedback/index"'));

    assert.strictEqual(
      files['miniprogram_npm/demo-plugin/components/panel/index.js'].sourcePath,
      path.join(root, 'node_modules/demo-plugin/dist/components/panel/index.js')
    );
    assert.ok(!files['miniprogram_npm/demo-plugin/components/panel/index.d.ts']);
  },

  '注入 generic 属性、全局宿主、插件页面与清单 require'() {
    const root = createProject();
    const injector = createInjector(root, { entryFile: './utils/we-debug/index' });
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug generic:plugin-host="we-debug-host" useCustomMask="{{false}}" />'
    );
    const appJson = JSON.parse(transform(injector, root, 'app.json'));
    assert.strictEqual(appJson.usingComponents['we-debug-host'], '/we-debug-host/index');
    assert.deepStrictEqual(appJson.pages, ['pages/index/index', 'miniprogram_npm/demo-plugin/pages/feedback/index']);
    assert.strictEqual(
      transform(injector, root, 'app.js'),
      `require('./we-debug-host/manifest.js')\nrequire('./utils/we-debug/index')\nApp({})`
    );
  },

  '已有清单 require 时在其后补 entry require'() {
    const root = createProject();
    write(root, {
      'src/app.js': `require('./we-debug-host/manifest.js')\nApp({})`
    });
    const injector = createInjector(root, { entryFile: './utils/we-debug/index' });
    assert.strictEqual(
      transform(injector, root, 'app.js'),
      `require('./we-debug-host/manifest.js')\nrequire('./utils/we-debug/index')\nApp({})`
    );
  },

  '已有 entry require 时在其前补清单 require'() {
    const root = createProject();
    write(root, {
      'src/app.js': `require('./utils/we-debug/index')\nApp({})`
    });
    const injector = createInjector(root, { entryFile: './utils/we-debug/index' });
    assert.strictEqual(
      transform(injector, root, 'app.js'),
      `require('./we-debug-host/manifest.js')\nrequire('./utils/we-debug/index')\nApp({})`
    );
  },

  '已有 we-debug 标签时补 generic 且重复转换不变'() {
    const root = createProject();
    write(root, {
      'src/pages/index/index.wxml': '<view>index</view><we-debug useCustomMask="{{false}}" />'
    });
    const injector = createInjector(root);
    const expected = '<view>index</view><we-debug generic:plugin-host="we-debug-host" useCustomMask="{{false}}" />';
    const first = transform(injector, root, 'pages/index/index.wxml');
    assert.strictEqual(first, expected);
    write(root, { 'src/pages/index/index.wxml': first });
    assert.strictEqual(transform(injector, root, 'pages/index/index.wxml'), expected);
  },

  'gulp 场景可配置 npmDirname'() {
    const root = createProject();
    const injector = createInjector(root, { npmDirname: 'npm' });
    const relatives = injector.getUIFiles().map(f => f.relative);
    assert.ok(relatives.includes('npm/demo-plugin/components/panel/index.js'));
    assert.deepStrictEqual(
      JSON.parse(transform(injector, root, 'app.json')).pages[1],
      'npm/demo-plugin/pages/feedback/index'
    );
  },

  '规范化声明路径与 npmDirname'() {
    const root = createProject({
      name: 'demo-plugin',
      miniprogram: './dist/',
      wedebug: {
        components: { panel: './components/panel/index' },
        pages: ['./pages/feedback/index']
      }
    });
    const injector = createInjector(root, { npmDirname: './npm/' });
    assert.strictEqual(injector.uiPlugins[0].components[0].path, 'components/panel/index');
    assert.deepStrictEqual(injector.uiPlugins[0].pages, ['pages/feedback/index']);
    const relatives = injector.getUIFiles().map(f => f.relative);
    assert.ok(relatives.includes('npm/demo-plugin/components/panel/index.js'));
    assert.strictEqual(
      JSON.parse(transform(injector, root, 'app.json')).pages[1],
      'npm/demo-plugin/pages/feedback/index'
    );
  },

  '拷贝插件文件时跳过 node_modules 与 .git'() {
    const root = createProject({
      name: 'demo-plugin',
      wedebug: { components: { panel: 'dist/components/panel/index' } }
    });
    write(root, {
      'node_modules/demo-plugin/node_modules/x/index.js': 'module.exports = 1',
      'node_modules/demo-plugin/.git/config': 'ignored'
    });
    const relatives = createInjector(root)
      .getUIFiles()
      .map(f => f.relative);
    assert.ok(!relatives.some(f => f.includes('/node_modules/')));
    assert.ok(!relatives.some(f => f.includes('/.git/')));
  },

  '显式重复 UI 插件只生成一次'() {
    const root = createProject();
    const injector = createInjector(root, { uiPlugins: ['demo-plugin', 'demo-plugin'] });
    assert.deepStrictEqual(
      injector.uiPlugins.map(p => p.name),
      ['demo-plugin']
    );
  },

  '自动发现时跳过没有组件和页面的 wedebug 包'() {
    const root = createProject({ name: 'demo-plugin', wedebug: {} });
    assert.deepStrictEqual(createInjector(root).uiPlugins, []);
    assert.deepStrictEqual(
      createInjector(root, { uiPlugins: ['demo-plugin'] }).uiPlugins.map(p => p.name),
      ['demo-plugin']
    );
  },

  声明路径不能逃逸插件目录() {
    const root = createProject({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { panel: '../outside' } }
    });
    assert.throws(() => createInjector(root), /demo-plugin.*\.\./);
  },

  '没有 UI 插件时输出与原来一致'() {
    const root = createProject();
    const injector = createInjector(root, { autoDiscoverUIPlugins: false });
    assert.deepStrictEqual(injector.getUIFiles(), []);
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
    assert.deepStrictEqual(JSON.parse(transform(injector, root, 'app.json')), {
      pages: ['pages/index/index'],
      usingComponents: { 'we-debug': '@we-debug/miniprogram/index/index' }
    });
    assert.strictEqual(transform(injector, root, 'app.js'), `require('we-debug/index.js')\nApp({})`);
  },

  声明文件缺失或显式指定的包不存在时报错() {
    const missing = createProject({
      name: 'demo-plugin',
      miniprogram: 'dist',
      wedebug: { components: { ghost: 'components/ghost/index' } }
    });
    assert.throws(() => createInjector(missing), /demo-plugin: component "ghost" not found/);
    const root = createProject();
    assert.throws(() => createInjector(root, { uiPlugins: ['not-exist'] }), /UI plugin not-exist not found/);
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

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

function createProject(extra) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-sub-'));
  write(
    root,
    Object.assign(
      {
        'package.json': JSON.stringify({
          devDependencies: {
            '@we-debug/miniprogram': '1.0.0',
            '@we-debug/plugin-navigate': '1.0.0',
            '@we-debug/cli': '1.0.0'
          }
        }),
        'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
          name: '@we-debug/miniprogram',
          miniprogram: 'dist',
          dependencies: { '@we-debug/core': '1.0.0' }
        }),
        'node_modules/@we-debug/miniprogram/dist/index/index.js': 'Component({})',
        'node_modules/@we-debug/miniprogram/dist/index/index.json': JSON.stringify({
          component: true,
          componentGenerics: {
            'plugin-host': {
              default: '../host-empty/index'
            }
          },
          usingComponents: {
            'host-empty': '../host-empty/index'
          }
        }),
        'node_modules/@we-debug/core/package.json': JSON.stringify({ name: '@we-debug/core', main: 'dist/index.js' }),
        'node_modules/@we-debug/core/dist/index.js': 'module.exports = {}',
        'node_modules/@we-debug/plugin-navigate/package.json': JSON.stringify({
          name: '@we-debug/plugin-navigate',
          main: 'dist/index.js'
        }),
        'node_modules/@we-debug/plugin-navigate/dist/index.js': 'module.exports = {}',
        'src/app.json': JSON.stringify({
          pages: ['pages/index/index'],
          subPackages: [{ root: 'sub', pages: ['a/a'] }],
          componentPlaceholder: { foo: 'view' }
        }),
        'src/app.js': 'App({})',
        'src/pages/index/index.wxml': '<view>index</view>',
        'src/pages/index/index.js': `const w = require('@we-debug/miniprogram')`,
        'src/utils/we-debug/index.js': `require('../format')\nrequire('@we-debug/miniprogram')`,
        'src/utils/format.js': 'module.exports = {}'
      },
      extra || {}
    )
  );
  return root;
}

function createInjector(root, options) {
  const injector = new Injector(
    Object.assign(
      {
        baseDir: path.join(root, 'src'),
        projectDir: root,
        entryFile: './utils/we-debug/index',
        subpackage: true,
        autoDiscoverUIPlugins: false
      },
      options
    )
  );
  injector.init();
  return injector;
}

function createFile(root, relative) {
  const abs = path.join(root, 'src', relative);
  return new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
}

function transform(injector, root, relative) {
  const file = createFile(root, relative);
  injector.transform(file);
  return String(file.contents);
}

function outputMap(injector) {
  const files = {};
  injector.getOutputFiles().forEach(f => {
    files[f.relative] = f;
  });
  return files;
}

const UI_PLUGIN = {
  'package.json': JSON.stringify({ devDependencies: { '@we-debug/miniprogram': '1.0.0', 'demo-plugin': '1.0.0' } }),
  'node_modules/demo-plugin/package.json': JSON.stringify({
    name: 'demo-plugin',
    miniprogram: 'dist',
    wedebug: { components: { panel: 'panel/index' }, pages: ['pages/feedback/index'] }
  }),
  'node_modules/demo-plugin/dist/panel/index.json': '{"component":true}',
  'node_modules/demo-plugin/dist/pages/feedback/index.js': 'Page({})'
};

const tests = {
  'app.json 写入分包、占位组件与全局组件'() {
    const root = createProject();
    const json = JSON.parse(transform(createInjector(root), root, 'app.json'));
    assert.strictEqual(
      json.usingComponents['we-debug'],
      '/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index'
    );
    assert.deepStrictEqual(json.componentPlaceholder, { foo: 'view', 'we-debug': 'view' });
    assert.deepStrictEqual(json.subPackages, [
      { root: 'sub', pages: ['a/a'] },
      { root: 'we-debug-pkg', pages: ['placeholder/index'] }
    ]);
    assert.strictEqual(json.subpackages, undefined);
    assert.deepStrictEqual(json.pages, ['pages/index/index']);
  },

  'app.js 只注入启动桩且重复转换不变'() {
    const root = createProject();
    const injector = createInjector(root);
    const first = transform(injector, root, 'app.js');
    assert.strictEqual(first, `require('./we-debug-stub.js')\nApp({})`);
    write(root, { 'src/app.js': first });
    assert.strictEqual(transform(injector, root, 'app.js'), first);
  },

  入口目录文件搬入分包并改写引用() {
    const root = createProject();
    const file = createFile(root, 'utils/we-debug/index.js');
    createInjector(root).transform(file);
    assert.strictEqual(file.path, path.join(root, 'src/we-debug-pkg/entry/index.js'));
    assert.strictEqual(String(file.contents), `require('../../utils/format')\nrequire('@we-debug/miniprogram')`);
  },

  gulp改写路径后仍按逻辑源码路径搬迁入口() {
    const root = createProject();
    const base = path.join(root, 'dist');
    const file = new VirtualFile({
      base,
      path: path.join(base, 'utils/we-debug/index.js'),
      contents: Buffer.from(`require("../../npm/@we-debug/miniprogram/index.js")\nrequire('../format')`)
    });
    createInjector(root, { npmDirname: 'npm' }).transform(file);
    assert.strictEqual(file.path, path.join(base, 'we-debug-pkg/entry/index.js'));
    assert.strictEqual(
      String(file.contents),
      `require("../miniprogram_npm/@we-debug/miniprogram/index.js")\nrequire('../../utils/format')`
    );
  },

  gulp改写路径后主包引用警告使用逻辑源码路径() {
    const root = createProject();
    const base = path.join(root, 'dist');
    const injector = createInjector(root);
    injector.transform(
      new VirtualFile({
        base,
        path: path.join(base, 'pages/index/index.js'),
        contents: Buffer.from(`require('@we-debug/miniprogram')`)
      })
    );
    assert.ok(injector.warnings.some(w => /^pages\/index\/index\.js requires @we-debug\/\*/.test(w)));
  },

  输出启动桩占位页与分包npm产物() {
    const root = createProject();
    const injector = createInjector(root);
    const files = outputMap(injector);
    [
      'we-debug-stub.js',
      'we-debug-pkg/placeholder/index.js',
      'we-debug-pkg/placeholder/index.json',
      'we-debug-pkg/placeholder/index.wxml',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/core/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/plugin-navigate/index.js'
    ].forEach(f => assert.ok(files[f], `missing ${f}`));
    assert.ok(!Object.keys(files).some(f => f.includes('@we-debug/cli')));
    assert.strictEqual(
      String(files['we-debug-pkg/placeholder/index.js'].contents),
      `require('../entry/index.js');\nPage({});\n`
    );
    assert.strictEqual(
      injector.resolveOutputPath(path.join(root, 'src/utils/we-debug/a.png')),
      path.join(root, 'src/we-debug-pkg/entry/a.png')
    );
    const stub = String(files['we-debug-stub.js'].contents);
    assert.ok(stub.includes(`require.async('./we-debug-pkg/entry/index.js')`));
    assert.ok(stub.includes('var limit = 200;'));
  },

  'UI 插件进入分包'() {
    const root = createProject(UI_PLUGIN);
    const injector = createInjector(root, { autoDiscoverUIPlugins: true });
    const json = JSON.parse(transform(injector, root, 'app.json'));
    assert.strictEqual(json.usingComponents['we-debug-host'], undefined);
    assert.strictEqual(json.componentPlaceholder['we-debug-host'], undefined);
    assert.deepStrictEqual(json.pages, ['pages/index/index']);
    assert.deepStrictEqual(json.subPackages[1], {
      root: 'we-debug-pkg',
      pages: ['placeholder/index', 'miniprogram_npm/demo-plugin/pages/feedback/index']
    });

    const files = outputMap(injector);
    assert.ok(files['we-debug-pkg/we-debug-host/manifest.js']);
    assert.ok(files['we-debug-pkg/miniprogram_npm/demo-plugin/panel/index.json']);
    assert.deepStrictEqual(
      JSON.parse(String(files['we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.json'].contents)),
      {
        component: true,
        componentGenerics: {
          'plugin-host': {
            default: '/we-debug-pkg/we-debug-host/index'
          }
        },
        usingComponents: {
          'host-empty': '../host-empty/index'
        }
      }
    );
    assert.strictEqual(
      String(files['we-debug-pkg/placeholder/index.js'].contents),
      `require('../we-debug-host/manifest.js');\nrequire('../entry/index.js');\nPage({});\n`
    );
    assert.deepStrictEqual(
      JSON.parse(String(files['we-debug-pkg/we-debug-host/index.json'].contents)).usingComponents,
      { 'wdp-0-panel': '/we-debug-pkg/miniprogram_npm/demo-plugin/panel/index' }
    );
    assert.ok(
      String(files['we-debug-pkg/we-debug-host/manifest.js'].contents).includes(
        '"npmDirname": "we-debug-pkg/miniprogram_npm"'
      )
    );
    assert.ok(
      String(files['we-debug-stub.js'].contents).includes(`require.async('./we-debug-pkg/we-debug-host/manifest.js')`)
    );
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
  },

  'UI 插件使用自定义分包 root'() {
    const root = createProject(UI_PLUGIN);
    const files = outputMap(
      createInjector(root, {
        autoDiscoverUIPlugins: true,
        subpackage: { root: 'debug/pkg' }
      })
    );
    const json = JSON.parse(String(files['debug/pkg/miniprogram_npm/@we-debug/miniprogram/index/index.json'].contents));
    assert.strictEqual(json.componentGenerics['plugin-host'].default, '/debug/pkg/we-debug-host/index');
  },

  'UI 插件要求主组件声明 plugin-host 泛型'() {
    const root = createProject(
      Object.assign({}, UI_PLUGIN, {
        'node_modules/@we-debug/miniprogram/dist/index/index.json': JSON.stringify({
          component: true,
          componentGenerics: {}
        })
      })
    );
    assert.throws(
      () => outputMap(createInjector(root, { autoDiscoverUIPlugins: true })),
      /componentGenerics\.plugin-host/
    );
  },

  'gulp 改写后的 UI 插件引用指向分包，其他包仍指向主包'() {
    const root = createProject(
      Object.assign({}, UI_PLUGIN, {
        'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
          name: '@we-debug/miniprogram',
          miniprogram: 'dist',
          dependencies: { '@we-debug/core': '1.0.0', 'runtime-helper': '1.0.0' }
        }),
        'node_modules/runtime-helper/package.json': JSON.stringify({
          name: 'runtime-helper',
          main: 'dist/index.js'
        }),
        'node_modules/runtime-helper/dist/index.js': 'module.exports = {}'
      })
    );
    const base = path.join(root, 'dist');
    const file = new VirtualFile({
      base,
      path: path.join(base, 'utils/we-debug/index.js'),
      contents: Buffer.from(
        `require("../../npm/demo-plugin/index.js")\nrequire("../../npm/runtime-helper/index.js")\nrequire("../../npm/unrelated/index.js")`
      )
    });
    createInjector(root, { npmDirname: 'npm', autoDiscoverUIPlugins: true }).transform(file);
    assert.strictEqual(
      String(file.contents),
      `require("../miniprogram_npm/demo-plugin/index.js")\nrequire("../miniprogram_npm/runtime-helper/index.js")\nrequire("../../npm/unrelated/index.js")`
    );
  },

  '分包 root 已被业务占用时报错'() {
    const root = createProject({
      'src/app.json': JSON.stringify({
        pages: ['pages/index/index'],
        subpackages: [{ root: 'we-debug-pkg', pages: ['x/x'] }]
      })
    });
    assert.throws(() => createInjector(root), /subpackage root "we-debug-pkg" already exists/);
  },

  '再次注入时复用已有的 we-debug 分包'() {
    const root = createProject({
      'src/app.json': JSON.stringify({
        pages: ['pages/index/index'],
        subpackages: [{ root: 'we-debug-pkg', pages: ['placeholder/index'] }]
      })
    });
    const injector = createInjector(root);
    assert.deepStrictEqual(injector.pages, [path.join(root, 'src/pages/index/index')]);
    const json = JSON.parse(transform(injector, root, 'app.json'));
    assert.deepStrictEqual(json.subpackages, [{ root: 'we-debug-pkg', pages: ['placeholder/index'] }]);
  },

  入口文件不在独立目录时报错() {
    const root = createProject();
    assert.throws(() => createInjector(root, { entryFile: 'wedebug.js' }), /entryFile to live in its own directory/);
  },

  主包引用we_debug与主包npm目录残留时给出警告() {
    const root = createProject({ 'src/miniprogram_npm/@we-debug/miniprogram/index.js': '' });
    const injector = createInjector(root);
    transform(injector, root, 'pages/index/index.js');
    transform(injector, root, 'utils/format.js');
    assert.strictEqual(injector.warnings.length, 2);
    assert.ok(injector.warnings.some(w => /move @we-debug\/\* to devDependencies/.test(w)));
    assert.ok(injector.warnings.some(w => /pages\/index\/index\.js requires @we-debug\/\*/.test(w)));
  },

  '自定义 root 与 bufferSize'() {
    const root = createProject();
    const injector = createInjector(root, { subpackage: { root: 'debug-pkg', bufferSize: 50 } });
    const files = outputMap(injector);
    assert.ok(String(files['we-debug-stub.js'].contents).includes(`require.async('./debug-pkg/entry/index.js')`));
    assert.ok(String(files['we-debug-stub.js'].contents).includes('var limit = 50;'));
    assert.strictEqual(
      JSON.parse(transform(injector, root, 'app.json')).usingComponents['we-debug'],
      '/debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index'
    );
  },

  'bufferSize 必须是有限正整数，省略时使用默认值'() {
    const root = createProject();
    [0, -1, 1.5, NaN].forEach(value => {
      assert.throws(
        () => createInjector(root, { subpackage: { bufferSize: value } }),
        new RegExp(`subpackage bufferSize must be a positive integer, got "${String(value)}"`)
      );
    });
    const files = outputMap(createInjector(root));
    assert.ok(String(files['we-debug-stub.js'].contents).includes('var limit = 200;'));
  },

  '校验自定义分包 root'() {
    const root = createProject();
    ['../outside', 'a/../../b', '.', ''].forEach(value => {
      assert.throws(
        () => createInjector(root, { subpackage: { root: value } }),
        /subpackage root must be a relative directory/
      );
    });
    const files = outputMap(createInjector(root, { subpackage: { root: 'debug/pkg' } }));
    assert.ok(String(files['we-debug-stub.js'].contents).includes(`require.async('./debug/pkg/entry/index.js')`));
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

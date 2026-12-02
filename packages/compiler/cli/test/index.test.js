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

function createSubpackageProject() {
  const root = createProject();
  const files = {
    'package.json': JSON.stringify({ devDependencies: { '@we-debug/miniprogram': '1.0.0' } }),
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
    'src/utils/we-debug/index.js': `require('../format')`,
    'src/utils/we-debug/logo.png': 'png',
    'src/utils/format.js': 'module.exports = {}'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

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
  },

  'outDir 分包模式：入口目录搬进分包，主包只留启动桩'() {
    const root = createSubpackageProject();
    const result = injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    });
    assert.strictEqual(read(root, 'dist/app.js'), `require('./we-debug-stub.js')\nApp({})`);
    assert.ok(read(root, 'dist/we-debug-stub.js').includes(`require.async('./we-debug-pkg/entry/index.js')`));
    assert.strictEqual(read(root, 'dist/we-debug-pkg/entry/index.js'), `require('../../utils/format')`);
    assert.strictEqual(read(root, 'dist/we-debug-pkg/entry/logo.png'), 'png');
    assert.ok(!fs.existsSync(path.join(root, 'dist/utils/we-debug')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.js')));
    assert.ok(fs.existsSync(path.join(root, 'dist/we-debug-pkg/placeholder/index.wxml')));
    assert.strictEqual(
      read(root, 'dist/we-debug-pkg/placeholder/index.js'),
      `require('../entry/index.js');\nPage({});\n`
    );
    assert.deepStrictEqual(
      JSON.parse(read(root, 'dist/app.json')).subpackages.map(s => s.root),
      ['sub', 'we-debug-pkg']
    );
    assert.deepStrictEqual(result.warnings, []);
  },

  'outDir 分包模式：改写 TypeScript 入口引用'() {
    const root = createSubpackageProject();
    fs.rmSync(path.join(root, 'src/utils/we-debug/index.js'));
    fs.writeFileSync(path.join(root, 'src/utils/we-debug/index.ts'), `import fmt from '../format';`);
    injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    });
    assert.strictEqual(read(root, 'dist/we-debug-pkg/entry/index.ts'), `import fmt from '../../utils/format';`);
    assert.ok(read(root, 'dist/we-debug-stub.js').includes(`require.async('./we-debug-pkg/entry/index.js')`));
  },

  '原地分包模式：搬走入口目录，重复执行会跳过'() {
    const root = createSubpackageProject();
    const options = {
      baseDir: path.join(root, 'src'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    };
    injectSync(options);
    assert.ok(!fs.existsSync(path.join(root, 'src/utils/we-debug/index.js')));
    assert.ok(!fs.existsSync(path.join(root, 'src/utils/we-debug/logo.png')));
    assert.strictEqual(read(root, 'src/we-debug-pkg/entry/index.js'), `require('../../utils/format')`);

    assert.strictEqual(injectSync(options).skipped, true);

    injectSync(Object.assign({}, options, { force: true }));
    assert.strictEqual(read(root, 'src/app.js').match(/we-debug-stub/g).length, 1);
    assert.strictEqual(
      JSON.parse(read(root, 'src/app.json')).subpackages.filter(s => s.root === 'we-debug-pkg').length,
      1
    );
  },

  '原地分包模式：分包 root 冲突时不移动入口'() {
    const root = createSubpackageProject();
    fs.writeFileSync(
      path.join(root, 'src/app.json'),
      JSON.stringify({
        pages: ['pages/index/index'],
        subpackages: [{ root: 'we-debug-pkg', pages: ['x/x'] }]
      })
    );
    assert.throws(
      () =>
        injectSync({
          baseDir: path.join(root, 'src'),
          projectDir: root,
          entryFile: './utils/we-debug/index',
          subpackage: true,
          silent: true
        }),
      /subpackage root "we-debug-pkg" already exists in app.json/
    );
    assert.ok(fs.existsSync(path.join(root, 'src/utils/we-debug/index.js')));
  },

  '原地分包模式：经典模式残留在写文件前报错'() {
    const root = createSubpackageProject();
    const baseDir = path.join(root, 'src');
    const entry = path.join(baseDir, '0-we-debug/index.js');
    const app = path.join(baseDir, 'app.js');
    fs.mkdirSync(path.dirname(entry), { recursive: true });
    fs.writeFileSync(entry, 'module.exports = {}');
    fs.writeFileSync(app, `require('./0-we-debug/index')\nApp({})`);
    const appBefore = fs.readFileSync(app, 'utf-8');

    assert.throws(
      () =>
        injectSync({
          baseDir,
          projectDir: root,
          entryFile: './0-we-debug/index',
          subpackage: true,
          silent: true
        }),
      /app\.js was injected without subpackage mode; inject from a clean build output instead/
    );
    assert.strictEqual(fs.readFileSync(entry, 'utf-8'), 'module.exports = {}');
    assert.strictEqual(fs.readFileSync(app, 'utf-8'), appBefore);
    assert.ok(!fs.existsSync(path.join(baseDir, 'we-debug-pkg/entry/index.js')));
  },

  '原地经典模式：分包模式残留在写文件前报错'() {
    const root = createProject();
    const baseDir = path.join(root, 'src');
    const entry = path.join(baseDir, '0-entry/index.js');
    const app = path.join(baseDir, 'app.js');
    fs.mkdirSync(path.dirname(entry), { recursive: true });
    fs.writeFileSync(entry, 'module.exports = {}');
    fs.writeFileSync(app, `require('./we-debug-stub.js')\nApp({})`);
    const appBefore = fs.readFileSync(app, 'utf-8');

    assert.throws(
      () =>
        injectSync({
          baseDir,
          entryFile: './0-entry/index.js',
          silent: true,
          plugins: [
            {
              package: tool =>
                tool.register({
                  pluginName: 'write-guard',
                  script: file => {
                    if (file.relative === path.join('0-entry', 'index.js')) {
                      file.contents = Buffer.from(`// changed\n${file.contents}`);
                    }
                  }
                })
            }
          ]
        }),
      /app\.js was injected in subpackage mode; inject from a clean build output instead/
    );
    assert.strictEqual(fs.readFileSync(entry, 'utf-8'), 'module.exports = {}');
    assert.strictEqual(fs.readFileSync(app, 'utf-8'), appBefore);
  },

  '原地分包模式发现新增 UI 插件时不会跳过'() {
    const root = createSubpackageProject();
    const baseDir = path.join(root, 'src');
    const options = {
      baseDir,
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    };
    injectSync(options);

    const plugin = {
      'package.json': JSON.stringify({
        dependencies: { 'demo-plugin': '1.0.0' },
        devDependencies: { '@we-debug/miniprogram': '1.0.0' }
      }),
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

    const second = injectSync(options);
    assert.strictEqual(second.skipped, false);
    assert.ok(fs.existsSync(path.join(baseDir, 'we-debug-pkg/we-debug-host/manifest.js')));
    assert.ok(read(root, 'src/we-debug-stub.js').includes(`require.async('./we-debug-pkg/we-debug-host/manifest.js')`));
    const appJson = JSON.parse(read(root, 'src/app.json'));
    assert.strictEqual(appJson.usingComponents['we-debug-host'], undefined);
    assert.strictEqual(appJson.componentPlaceholder['we-debug-host'], undefined);
    assert.ok(!read(root, 'src/pages/index/index.wxml').includes('generic:plugin-host'));
    const componentJson = JSON.parse(
      read(root, 'src/we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.json')
    );
    assert.strictEqual(componentJson.componentGenerics['plugin-host'].default, '/we-debug-pkg/we-debug-host/index');
  },

  'outDir 分包模式提示主包引用 we-debug 包'() {
    const root = createSubpackageProject();
    fs.writeFileSync(path.join(root, 'src/pages/index/index.js'), `require('@we-debug/miniprogram')`);
    const result = injectSync({
      baseDir: path.join(root, 'src'),
      outDir: path.join(root, 'dist'),
      projectDir: root,
      entryFile: './utils/we-debug/index',
      subpackage: true,
      silent: true
    });
    assert.strictEqual(result.warnings.length, 1);
    assert.match(result.warnings[0], /requires @we-debug\/\*/);
  },

  '--subpackage 参数'() {
    const { parseArgs } = require('../dist/cli');
    assert.strictEqual(parseArgs(['inject', '--subpackage']).options.subpackage, true);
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

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { Injector, VirtualFile } = require('../dist');

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-core-'));
  const files = {
    'src/app.json': JSON.stringify({ pages: ['pages/index/index'] }),
    'src/app.js': 'App({})',
    'src/pages/index/index.wxml': '<view>index</view>'
  };
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
  return root;
}

function transform(injector, root, relative) {
  const abs = path.join(root, 'src', relative);
  const file = new VirtualFile({ base: path.join(root, 'src'), path: abs, contents: fs.readFileSync(abs) });
  injector.transform(file);
  return String(file.contents);
}

const tests = {
  'Injector 注入页面、app.json 与 app.js'() {
    const root = createProject();
    const injector = new Injector({ baseDir: path.join(root, 'src') });
    injector.init();
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<view>index</view><we-debug useCustomMask="{{false}}" />'
    );
    assert.strictEqual(
      JSON.parse(transform(injector, root, 'app.json')).usingComponents['we-debug'],
      '@we-debug/miniprogram/index/index'
    );
    assert.strictEqual(transform(injector, root, 'app.js'), `require('we-debug/index.js')\nApp({})`);
  },

  带相同前缀的标签不阻止注入组件() {
    const root = createProject();
    fs.writeFileSync(path.join(root, 'src/pages/index/index.wxml'), '<we-debug-banner />');
    const injector = new Injector({ baseDir: path.join(root, 'src') });
    injector.init();
    assert.strictEqual(
      transform(injector, root, 'pages/index/index.wxml'),
      '<we-debug-banner /><we-debug useCustomMask="{{false}}" />'
    );
  },

  '从 projectDir 解析字符串插件并传入已解析目录'() {
    const root = createProject();
    const pluginDir = path.join(root, 'node_modules/project-plugin');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(
      path.join(pluginDir, 'package.json'),
      JSON.stringify({ name: 'project-plugin', main: 'index.js' })
    );
    fs.writeFileSync(
      path.join(pluginDir, 'index.js'),
      `module.exports = function(tool) {
        if (tool.meta.projectDir !== ${JSON.stringify(root)}) throw new Error('unexpected projectDir');
      };`
    );
    const injector = new Injector({
      baseDir: path.join(root, 'src'),
      projectDir: root,
      plugins: [{ package: 'project-plugin' }]
    });
    injector.init();
  },

  '分包模式拒绝已按经典模式注入的 app.js'() {
    const root = createProject();
    const injector = new Injector({
      baseDir: path.join(root, 'src'),
      entryFile: './utils/we-debug/index',
      subpackage: true
    });
    injector.init();
    fs.writeFileSync(path.join(root, 'src/app.js'), `require('./utils/we-debug/index')\nApp({})`);
    assert.throws(
      () => transform(injector, root, 'app.js'),
      /app\.js was injected without subpackage mode; inject from a clean build output instead/
    );
  },

  '经典模式拒绝已按分包模式注入的 app.js'() {
    const root = createProject();
    const injector = new Injector({ baseDir: path.join(root, 'src') });
    injector.init();
    fs.writeFileSync(path.join(root, 'src/app.js'), `require('./we-debug-stub.js')\nApp({})`);
    assert.throws(
      () => transform(injector, root, 'app.js'),
      /app\.js was injected in subpackage mode; inject from a clean build output instead/
    );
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

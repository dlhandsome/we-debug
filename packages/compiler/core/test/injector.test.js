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

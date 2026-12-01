const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const Vinyl = require('vinyl');
const weDebug = require('../dist');

function run(root, options) {
  const src = path.join(root, 'src');
  return new Promise((resolve, reject) => {
    const output = {};
    const stream = weDebug(Object.assign({ baseDir: src, projectDir: root }, options));
    stream.on('data', file => {
      output[file.relative.split(path.sep).join('/')] = String(file.contents);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve(output));
    ['pages/index/index.wxml', 'app.json'].forEach(relative => {
      const abs = path.join(src, relative);
      stream.write(new Vinyl({ cwd: root, base: src, path: abs, contents: fs.readFileSync(abs) }));
    });
    stream.end();
  });
}

(async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-gulp-options-'));
  fs.mkdirSync(path.join(root, 'src/pages/index'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src/app.json'), JSON.stringify({ pages: ['pages/index/index'] }));
  fs.writeFileSync(path.join(root, 'src/pages/index/index.wxml'), '<view>index</view>');

  let initCount = 0;
  const plugin = tool => {
    tool.register({
      pluginName: 'init-once',
      onInit() {
        initCount++;
      }
    });
  };

  try {
    const first = await run(root, {
      wxml: '<first-debug />',
      compName: 'first-debug',
      plugins: [{ package: plugin }]
    });
    const second = await run(root, {
      wxml: '<second-debug />',
      compName: 'second-debug'
    });
    assert.strictEqual(first['pages/index/index.wxml'], '<view>index</view><first-debug />');
    assert.strictEqual(second['pages/index/index.wxml'], '<view>index</view><second-debug />');
    assert.strictEqual(initCount, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('✓ gulp-tool 每次调用使用独立选项且只初始化一次');
})().catch(e => {
  console.error('✗ gulp-tool 每次调用使用独立选项且只初始化一次\n', e);
  process.exitCode = 1;
});

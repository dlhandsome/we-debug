const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { collectNpmFiles } = require('../dist');

function write(root, files) {
  Object.keys(files).forEach(f => {
    const abs = path.join(root, f);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, files[f]);
  });
}

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-npm-'));
  write(root, {
    'node_modules/@we-debug/miniprogram/package.json': JSON.stringify({
      name: '@we-debug/miniprogram',
      miniprogram: 'dist',
      main: 'dist/index.js',
      dependencies: { '@we-debug/core': '1.0.0' }
    }),
    'node_modules/@we-debug/miniprogram/dist/index.js': 'module.exports = require("@we-debug/core")',
    'node_modules/@we-debug/miniprogram/dist/index/index.wxml': '<view />',
    'node_modules/@we-debug/miniprogram/dist/index/index.less': '.a{}',
    'node_modules/@we-debug/miniprogram/dist/index.d.ts': 'export {}',
    'node_modules/@we-debug/core/package.json': JSON.stringify({
      name: '@we-debug/core',
      main: 'dist/index.js',
      dependencies: { deepmerge: '4.0.0', '@we-debug/miniprogram': '1.0.0' }
    }),
    'node_modules/@we-debug/core/dist/index.js': 'require("deepmerge")',
    'node_modules/@we-debug/core/dist/index.js.map': '{}',
    'node_modules/@we-debug/core/src/index.ts': 'ignored',
    'node_modules/@we-debug/core/node_modules/deepmerge/package.json': JSON.stringify({
      name: 'deepmerge',
      main: 'dist/cjs.js'
    }),
    'node_modules/@we-debug/core/node_modules/deepmerge/dist/cjs.js': 'module.exports = {}'
  });
  return root;
}

const tests = {
  '递归拷贝依赖，跳过类型声明、sourcemap 与 less'() {
    const root = createProject();
    const files = {};
    const collected = collectNpmFiles(['@we-debug/miniprogram'], root, 'we-debug-pkg/miniprogram_npm');
    assert.strictEqual(new Set(collected.map(f => f.relative)).size, collected.length);
    collected.forEach(f => {
      files[f.relative] = f;
    });
    assert.deepStrictEqual(Object.keys(files).sort(), [
      'we-debug-pkg/miniprogram_npm/@we-debug/core/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index.js',
      'we-debug-pkg/miniprogram_npm/@we-debug/miniprogram/index/index.wxml',
      'we-debug-pkg/miniprogram_npm/deepmerge/cjs.js',
      'we-debug-pkg/miniprogram_npm/deepmerge/index.js'
    ]);
    assert.strictEqual(
      files['we-debug-pkg/miniprogram_npm/@we-debug/core/index.js'].sourcePath,
      path.join(root, 'node_modules/@we-debug/core/dist/index.js')
    );
    assert.strictEqual(
      String(files['we-debug-pkg/miniprogram_npm/deepmerge/index.js'].contents),
      `module.exports = require('./cjs');\n`
    );
  },

  '生成 main shim 时不重复拷贝已有 index.js'() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'we-debug-npm-shim-'));
    write(root, {
      'node_modules/example/package.json': JSON.stringify({
        name: 'example',
        main: 'dist/cjs.js'
      }),
      'node_modules/example/dist/cjs.js': 'module.exports = {}',
      'node_modules/example/dist/index.js': 'module.exports = require("./legacy")'
    });

    const files = collectNpmFiles(['example'], root, 'npm');
    const indexes = files.filter(f => f.relative === 'npm/example/index.js');
    assert.strictEqual(indexes.length, 1);
    assert.strictEqual(String(indexes[0].contents), `module.exports = require('./cjs');\n`);
  },

  依赖缺失时报错() {
    const root = createProject();
    fs.rmSync(path.join(root, 'node_modules/@we-debug/core'), { recursive: true });
    assert.throws(
      () => collectNpmFiles(['@we-debug/miniprogram'], root, 'npm'),
      /npm package @we-debug\/core not found/
    );
  },

  产物目录不存在时报错() {
    const root = createProject();
    fs.rmSync(path.join(root, 'node_modules/@we-debug/miniprogram/dist'), { recursive: true });
    assert.throws(
      () => collectNpmFiles(['@we-debug/miniprogram'], root, 'npm'),
      /@we-debug\/miniprogram: dist not found, build the package first/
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

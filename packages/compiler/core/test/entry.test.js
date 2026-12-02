const path = require('path');
const assert = require('assert');
const { rewriteRequires, relocatePath } = require('../dist');

const base = path.resolve('/project/src');
const r = {
  baseDir: base,
  entryDir: path.join(base, 'we-debug'),
  targetDir: path.join(base, 'we-debug-pkg/entry'),
  mainNpmDir: path.join(base, 'npm'),
  subNpmDir: path.join(base, 'we-debug-pkg/miniprogram_npm'),
  packageNames: ['demo-plugin', '@scope/demo-plugin']
};
const entry = path.join(base, 'we-debug/index.js');

const tests = {
  入口目录内的文件搬到分包() {
    assert.strictEqual(relocatePath(r, entry), path.join(base, 'we-debug-pkg/entry/index.js'));
    assert.strictEqual(
      relocatePath(r, path.join(base, 'we-debug/groups/a.js')),
      path.join(base, 'we-debug-pkg/entry/groups/a.js')
    );
    assert.strictEqual(relocatePath(r, path.join(base, 'pages/a.js')), path.join(base, 'pages/a.js'));
  },

  入口目录内部的相对路径保持不变() {
    const code = `require('./groups/common')`;
    assert.strictEqual(rewriteRequires(r, entry, code), code);
  },

  指向入口目录外部的相对路径指回主包() {
    assert.strictEqual(rewriteRequires(r, entry, `require('../utils/format')`), `require('../../utils/format')`);
  },

  裸模块名保持不变() {
    const code = `const w = require('@we-debug/miniprogram');\nimport x from 'some-pkg';`;
    assert.strictEqual(rewriteRequires(r, entry, code), code);
  },

  '指向主包 npm 目录中 @we-debug 的路径改到分包'() {
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/@we-debug/miniprogram/index.js")`),
      `require("../miniprogram_npm/@we-debug/miniprogram/index.js")`
    );
  },

  '指向主包 npm 目录中其他包的路径指回主包'() {
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/some-pkg/index.js")`),
      `require("../../npm/some-pkg/index.js")`
    );
  },

  '指向主包 npm 目录中已复制包的路径改到分包'() {
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/demo-plugin/index.js")`),
      `require("../miniprogram_npm/demo-plugin/index.js")`
    );
    assert.strictEqual(
      rewriteRequires(r, entry, `require("../npm/@scope/demo-plugin/index.js")`),
      `require("../miniprogram_npm/@scope/demo-plugin/index.js")`
    );
  },

  'import 语法与绝对路径'() {
    const code = [
      `import a from '../utils/a';`,
      `import '../utils/b';`,
      `const c = require('/npm/@we-debug/core/index.js');`,
      `const d = import('../utils/d');`
    ].join('\n');
    assert.strictEqual(
      rewriteRequires(r, entry, code),
      [
        `import a from '../../utils/a';`,
        `import '../../utils/b';`,
        `const c = require('/we-debug-pkg/miniprogram_npm/@we-debug/core/index.js');`,
        `const d = import('../../utils/d');`
      ].join('\n')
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

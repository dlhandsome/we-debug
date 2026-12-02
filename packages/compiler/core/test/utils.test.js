const path = require('path');
const assert = require('assert');
const { isInside, toRequirePath } = require('../dist/utils');

const tests = {
  'isInside 判断相同目录在内部'() {
    assert.strictEqual(isInside('/a/b', '/a/b'), true);
  },

  'isInside 判断子目录在内部'() {
    assert.strictEqual(isInside('/a/b/c', '/a/b'), true);
  },

  'isInside 排除共享前缀的兄弟目录'() {
    assert.strictEqual(isInside('/a/bc', '/a/b'), false);
  },

  'isInside 排除父目录'() {
    assert.strictEqual(isInside('/a', '/a/b'), false);
  },

  'isInside 规范化包含上级路径的目录'() {
    assert.strictEqual(isInside('/a/b/../c', '/a/b'), false);
  },

  'isInside 判断根目录包含子目录'() {
    const root = path.parse(process.cwd()).root;
    assert.strictEqual(isInside(path.join(root, 'a'), root), true);
  },

  'toRequirePath 为同目录子文件添加相对前缀'() {
    assert.strictEqual(toRequirePath('/a/b', '/a/b/c.js'), './c.js');
  },

  'toRequirePath 保留父目录相对形式'() {
    assert.strictEqual(toRequirePath('/a/b', '/a/c.js'), '../c.js');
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

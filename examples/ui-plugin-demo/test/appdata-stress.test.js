const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const test = require('node:test');
const vm = require('node:vm');

test('同一份压测数据可在逻辑层和 Page.data 对照，且可清除', () => {
  const filename = require.resolve('../src/pages/index/index');
  let page;
  const patches = [];
  vm.runInNewContext(
    fs.readFileSync(filename, 'utf8'),
    {
      Page(options) {
        page = options;
        page.setData = update => {
          patches.push(update);
          Object.assign(page.data, update);
        };
      },
      require(id) {
        return id === '@we-debug/miniprogram' ? {} : createRequire(filename)(id);
      }
    },
    { filename }
  );

  assert.equal(page.data.appDataStress, undefined);
  const tap = mode => page.toggleAppDataStress({ currentTarget: { dataset: { mode } } });
  tap('logic');
  assert.equal(page.data.appDataStress, undefined);
  const fixture = page._appDataLogic.appDataStress;

  const { deepTree, records, longArray, wideObject } = fixture;
  assert.equal(records.length, 20000);
  assert.ok(Array.isArray(records[0].events[0].detail.metrics[0]));
  assert.equal(longArray.length, 50000);
  assert.equal(Object.keys(wideObject).length, 10000);
  let node = deepTree;
  for (let depth = 32; depth > 0; depth -= 1) {
    assert.equal(node.depth, depth);
    node = node.children[1];
  }
  assert.equal(node.type, 'leaf');

  tap('page');
  assert.equal(page.data.appDataStress, fixture);
  assert.equal(Object.hasOwn(page._appDataLogic, 'appDataStress'), false);
  tap('logic');
  assert.equal(Object.hasOwn(page.data, 'appDataStress'), false);
  assert.equal(page._appDataLogic.appDataStress, fixture);
  tap('logic');
  assert.equal(Object.hasOwn(page.data, 'appDataStress'), false);
  assert.equal(Object.hasOwn(page._appDataLogic, 'appDataStress'), false);
  assert.ok(patches.every(patch => Object.keys(patch).join() === 'appDataStressMode'));
  assert.deepEqual(
    patches.map(patch => patch.appDataStressMode),
    ['logic', 'page', 'logic', '']
  );
});

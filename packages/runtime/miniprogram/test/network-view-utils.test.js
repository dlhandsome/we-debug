/* eslint-env jest */
const { TYPE_FILTERS, getTypeFilters, matchFilter, getApiLabel } = require('../src/network-view/utils');

const myChannel = { key: 'myChannel', label: 'My Channel' };
const record = (extra = {}) => ({ api: 'request', url: 'https://example.com/a', ...extra });

test('没有自定义来源时只有内置筛选项', () => {
  expect(getTypeFilters([record(), record({ api: 'downloadFile' })])).toEqual(TYPE_FILTERS);
});

test('按出现顺序追加自定义来源筛选项并去重，缺少 label 时使用 key', () => {
  const records = [
    record({ source: myChannel }),
    record(),
    record({ source: { key: 'other' } }),
    record({ source: myChannel })
  ];
  expect(getTypeFilters(records).slice(TYPE_FILTERS.length)).toEqual([
    { key: 'source:myChannel', label: 'My Channel' },
    { key: 'source:other', label: 'other' }
  ]);
});

test('自定义来源筛选只匹配对应来源，内置类型排除自定义来源', () => {
  const custom = record({ source: myChannel });
  expect(matchFilter(custom, 'all', '')).toBe(true);
  expect(matchFilter(custom, 'source:myChannel', '')).toBe(true);
  expect(matchFilter(custom, 'request', '')).toBe(false);
  expect(matchFilter(record(), 'request', '')).toBe(true);
  expect(matchFilter(record(), 'source:myChannel', '')).toBe(false);
});

test('关键字过滤对自定义来源同样生效', () => {
  const custom = record({ source: myChannel, url: 'https://example.com/order/query' });
  expect(matchFilter(custom, 'source:myChannel', 'ORDER')).toBe(true);
  expect(matchFilter(custom, 'source:myChannel', 'user')).toBe(false);
});

test('API 一栏优先展示来源名称', () => {
  expect(getApiLabel(record({ source: myChannel }))).toBe('My Channel');
  expect(getApiLabel(record({ api: 'downloadFile' }))).toBe('wx.downloadFile');
});

test('空来源 key 时详情 API 与列表分类都按内置接口展示', () => {
  const emptyKey = record({ source: { key: '', label: 'My Channel' } });
  expect(matchFilter(emptyKey, 'request', '')).toBe(true);
  expect(getApiLabel(emptyKey)).toBe('wx.request');
});

test('来源 key 与对象原型属性同名时仍生成筛选项', () => {
  const records = [
    record({ source: { key: 'constructor', label: 'Ctor' } }),
    record({ source: { key: 'toString', label: 'Str' } })
  ];
  expect(getTypeFilters(records).slice(TYPE_FILTERS.length)).toEqual([
    { key: 'source:constructor', label: 'Ctor' },
    { key: 'source:toString', label: 'Str' }
  ]);
});

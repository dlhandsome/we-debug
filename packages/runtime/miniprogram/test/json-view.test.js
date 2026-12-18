/* eslint-env jest */
require('./wx');

let definition;
global.Component = options => {
  definition = options;
};
require('../src/json-view/index');

function createView(config) {
  const view = {
    ...definition.methods,
    data: { ...definition.data },
    properties: {},
    setData(update) {
      Object.assign(this.data, update);
    },
    triggerEvent: jest.fn()
  };
  view.receiveConfig = next => {
    view.properties.config = next;
    for (const [paths, observer] of Object.entries(definition.observers)) {
      const values = paths.split(',').map(path => next[path.trim().slice('config.'.length)]);
      observer.call(view, ...values);
    }
  };
  view.receiveConfig(config);
  return view;
}

function getRow(view, path) {
  return view.data.formattedData.find(row => JSON.stringify(row.path) === JSON.stringify(path));
}

function eventFor(view, path) {
  return { currentTarget: { dataset: { index: view.data.formattedData.indexOf(getRow(view, path)) } } };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test.each([true, false])('点击 + 后保持目标展开，新增前为折叠状态：%s', initiallyCollapsed => {
  const config = {
    id: 'appdata',
    editable: true,
    expandLevel: 1,
    data: { order: { id: 1 }, user: { name: 'Sail' } }
  };
  let pageData = config.data;
  config.handler = {
    bindChange({ changes }) {
      pageData = { ...pageData, ...Object.fromEntries(changes.map(({ field, value }) => [field, value])) };
      // AppData 的 page.setData 会在本次点击之后把更新后的 config.data 传回组件。
      setTimeout(() => view.receiveConfig({ ...config, data: pageData }), 0);
    }
  };
  const view = createView(config);
  if (!initiallyCollapsed) view.toggleCollapse(eventFor(view, ['order']));
  expect(getRow(view, ['order']).collapsed).toBe(initiallyCollapsed);

  view.addItem(eventFor(view, ['order']));
  jest.advanceTimersByTime(0);

  expect(pageData.order).toEqual({ id: 1, newKey: null });
  expect(getRow(view, ['order']).collapsed).toBe(false);
  expect(getRow(view, ['order', 'newKey']).hidden).toBe(false);
  expect(getRow(view, ['user']).collapsed).toBe(true);

  view.toggleCollapse(eventFor(view, ['order']));
  expect(getRow(view, ['order', 'newKey']).hidden).toBe(true);
});

test('根节点的 + 把新增字段写回页面', () => {
  const bindChange = jest.fn();
  const view = createView({ id: 'appdata', data: {}, editable: true, expandLevel: 1, handler: { bindChange } });

  view.addItem(eventFor(view, []));

  expect(bindChange).toHaveBeenCalledWith({
    value: { newKey: null },
    changes: [{ field: 'newKey', value: null }]
  });
});

test('更换视图或修改展开层级时重新应用默认层级', () => {
  const config = { id: 'appdata', data: { order: { id: 1 } }, expandLevel: -1 };
  const view = createView(config);
  view.toggleCollapse(eventFor(view, ['order']));
  view.receiveConfig({ ...config, id: 'another-view' });
  expect(getRow(view, ['order']).collapsed).toBe(false);

  view.receiveConfig({ ...config, id: 'another-view', expandLevel: 1 });
  expect(getRow(view, ['order']).collapsed).toBe(true);
});

/* eslint-env jest */
require('./wx');

let definition;
global.Component = options => {
  definition = options;
};
require('../src/json-view/index');

function createView(config, active = true) {
  const activation = active ? 1 : 0;
  const view = {
    ...definition.methods,
    data: { ...definition.data, activation },
    properties: { activation },
    setData: jest.fn(function (update) {
      for (const [path, value] of Object.entries(update)) {
        const row = /^formattedData\[(\d+)\]$/.exec(path);
        if (row) this.data.formattedData[Number(row[1])] = value;
        else this.data[path] = value;
      }
    }),
    triggerEvent: jest.fn()
  };
  const notifyObservers = changed => {
    for (const [paths, observer] of Object.entries(definition.observers)) {
      const dependencies = paths.split(',').map(path => path.trim().split('.'));
      if (!dependencies.some(path => path[0] === changed)) continue;
      const values = dependencies.map(path => path.reduce((value, key) => value?.[key], view.properties));
      observer.call(view, ...values);
    }
  };
  view.receiveConfig = next => {
    view.properties.config = next;
    notifyObservers('config');
  };
  view.setActive = value => {
    view.data.activation = view.properties.activation = value ? 1 : 0;
    notifyObservers('activation');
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

test('AppData 可见时才读取页面数据，重新打开后读取最新值', () => {
  const getData = jest.fn(() => ({ value: 1 }));
  const config = { id: 'appdata', expandLevel: 1, handler: { getData } };
  const view = createView(config, false);

  expect(getData).not.toHaveBeenCalled();
  view.setActive(true);
  expect(getData).not.toHaveBeenCalled();
  expect(view.data.renderedActivation).not.toBe(view.data.activation);
  jest.runOnlyPendingTimers();
  expect(getRow(view, ['value']).value).toBe('1');
  expect(view.data.renderedActivation).toBe(view.data.activation);
  view.receiveConfig({ ...config });
  view.setActive(false);
  getData.mockReturnValue({ value: 2 });
  expect(getData).toHaveBeenCalledTimes(1);
  view.setActive(true);
  jest.runOnlyPendingTimers();
  expect(getRow(view, ['value']).value).toBe('2');
});

test('切走分组或销毁组件时不执行尚未开始的 AppData 读取', () => {
  const getData = jest.fn(() => ({ value: 1 }));
  const config = { id: 'appdata', expandLevel: 1, handler: { getData } };
  const view = createView(config, false);

  view.setActive(true);
  view.setActive(false);
  jest.runOnlyPendingTimers();
  expect(getData).not.toHaveBeenCalled();

  view.setActive(true);
  definition.detached.call(view);
  jest.runOnlyPendingTimers();
  expect(getData).not.toHaveBeenCalled();
});

test('折叠分支不读取子项，展开大数组后分批展示', () => {
  const list = Array.from({ length: 16000 }, (_, i) => i);
  const readFirst = jest.fn(() => ({ value: 0 }));
  Object.defineProperty(list, '0', { get: readFirst });
  const view = createView({ id: 'appdata', expandLevel: 1, data: { list, sibling: true } });

  expect(readFirst).not.toHaveBeenCalled();
  expect(view.data.formattedData).toHaveLength(3);
  expect(view.data).not.toHaveProperty('jsonData');

  view.toggleCollapse(eventFor(view, ['list']));
  expect(readFirst).toHaveBeenCalledTimes(1);
  expect(getRow(view, ['list', 0]).label).toBe(0);
  expect(getRow(view, ['list', 500])).toBeUndefined();
  expect(view.data.hasMore).toBe(true);

  const shown = view.data.formattedData.slice();
  view.setData.mockClear();
  view.showMore();
  expect(view.data.formattedData).toHaveLength(shown.length + 200);
  expect(view.data.formattedData.slice(0, shown.length)).toEqual(shown);
  expect(getRow(view, ['list', 200]).value).toBe('200');
  expect(readFirst).toHaveBeenCalledTimes(1);
  expect(view.setData.mock.calls[0][0]).not.toHaveProperty('formattedData');
  expect(getRow(view, ['list', 500])).toBeUndefined();
  view.toggleCollapse(eventFor(view, ['list']));
  expect(getRow(view, ['sibling']).value).toBe('true');
  expect(view.data.hasMore).toBe(false);
});

test('最后一批追加后隐藏 show more，后续点击不重复添加', () => {
  const view = createView({ data: Array.from({ length: 205 }, (_, i) => i) });

  expect(view.data.hasMore).toBe(true);
  view.showMore();
  expect(view.data.hasMore).toBe(false);
  expect(view.data.formattedData.slice(1).map(row => row.label)).toEqual(Array.from({ length: 205 }, (_, i) => i));
  view.setData.mockClear();
  view.showMore();
  expect(view.setData).not.toHaveBeenCalled();
});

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
  expect(getRow(view, ['order', 'newKey']).value).toBe('null');
  expect(getRow(view, ['user']).collapsed).toBe(true);

  view.toggleCollapse(eventFor(view, ['order']));
  expect(getRow(view, ['order', 'newKey'])).toBeUndefined();
});

test('直接在根节点新增字段时生成页面回写数据', () => {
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

test.each([
  [{ nested: { value: 1 } }, 'nested'],
  [[{ value: 1 }], 0]
])('根容器不参与折叠，第一层子项始终可见：%j', (data, firstKey) => {
  const view = createView({ data, expandLevel: 0 });

  expect(getRow(view, [firstKey])).toMatchObject({ collapsed: true });

  view.toggleCollapse(eventFor(view, []));
  expect(getRow(view, [firstKey]).collapsed).toBe(true);
  view.toggleCollapse(eventFor(view, [firstKey]));
  expect(getRow(view, [firstKey, 'value']).value).toBe('1');
});

test('数组元素显示数字下标，且下标不作为可编辑键名', () => {
  const view = createView({ data: [{ 0: '属性' }, ['嵌套值'], null], editable: true, expandLevel: 1 });

  expect(getRow(view, []).label).toBeNull();
  expect(getRow(view, [0])).toMatchObject({ label: 0, key: null, isContainer: true, collapsed: true });
  expect(getRow(view, [1])).toMatchObject({ label: 1, key: null, isContainer: true });
  expect(getRow(view, [2])).toMatchObject({ label: 2, key: null, isContainer: false });
  view.toggleCollapse(eventFor(view, [1]));
  view.toggleCollapse(eventFor(view, [0]));
  expect(getRow(view, [1, 0])).toMatchObject({ label: 0, key: null });
  expect(getRow(view, [0, '0'])).toMatchObject({ label: '0', key: '0' });

  view.startEdit(eventFor(view, [2]));
  view.handleTypeChange({ detail: { value: '1' } });
  view.handleValueEdit({ detail: { value: '42' } });
  view.saveEdit();
  expect(view.triggerEvent).toHaveBeenCalledWith(
    'change',
    expect.objectContaining({ value: [{ 0: '属性' }, ['嵌套值'], 42] })
  );
});

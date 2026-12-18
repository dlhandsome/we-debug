/* eslint-env jest */
require('./wx');

let componentOptions;
global.Component = options => {
  componentOptions = options;
};

const Debug = require('@we-debug/core').default;
require('../src/index/index.js');

function createHost(definition) {
  const host = {
    data: {
      ...definition.data,
      modal: { ...definition.data.modal },
      group: { ...definition.data.group },
      groupFade: { ...definition.data.groupFade },
      groupDots: { ...definition.data.groupDots }
    },
    setData(update, callback) {
      Object.keys(update).forEach(key => {
        const parts = key.split('.');
        let cursor = host.data;
        for (let i = 0; i < parts.length - 1; i++) {
          cursor = cursor[parts[i]];
        }
        cursor[parts[parts.length - 1]] = update[key];
      });
      if (callback) callback();
    },
    createSelectorQuery() {
      const query = {
        select() {
          return query;
        },
        selectAll() {
          return query;
        },
        boundingClientRect() {
          return query;
        },
        exec(callback) {
          callback([null]);
        }
      };
      return query;
    }
  };

  Object.keys(definition.methods).forEach(name => {
    host[name] = definition.methods[name].bind(host);
  });
  return host;
}

test('test event', done => {
  const badge = Debug.createBadge();

  Debug.event.on('debug:badge-' + badge.id + ':emit', res => {
    expect(res.show).toBe(true);
    done();
  });

  badge.emit({
    show: true
  });
});

// 分包模式下组件会先于 init 挂载，此时还没有任何分组
test('init 前挂载不报错，添加 rule 与 launcher 后补渲染', () => {
  expect(Debug.store.group.get(Debug.DEFAULT_GROUP.ALL)).toBeFalsy();

  const host = createHost(componentOptions);
  expect(() => componentOptions.lifetimes.attached.call(host)).not.toThrow();
  expect(host.data.rules).toEqual([]);
  expect(host.data.badges.filter(item => item.type === 'launcher')).toEqual([]);

  const rule = Debug.createFormRule({ title: '环境切换' });
  Debug.addFormRule(rule);
  const badge = Debug.createBadge({ type: 'launcher', show: true, key: 'debug' });
  Debug.addBadge(badge);

  expect(host.data.rules).toContain(rule);
  expect(host.data.badges).toContain(badge);
  componentOptions.lifetimes.detached.call(host);
});

test('先显示遮罩，再异步激活 JSON；关闭时取消尚未开始的加载', () => {
  const host = createHost(componentOptions);
  host.getGroupStores = () => [{ id: 'appdata', isJsonView: true }];
  jest.useFakeTimers();
  componentOptions.lifetimes.attached.call(host);
  try {
    expect(host.data.jsonViewActivation).toBe(0);
    Debug.event.emit('debug:mask:show-modal');
    jest.runOnlyPendingTimers();
    expect(host.data.jsonViewActivation).toBe(0);

    host.maskShownHandler();
    expect(host.data.jsonViewActivation).toBe(0);
    jest.runOnlyPendingTimers();
    const firstActivation = host.data.jsonViewActivation;
    expect(firstActivation).toBeGreaterThan(0);
    Debug.event.emit('debug:mask:hide-modal');
    expect(host.data.jsonViewActivation).toBe(0);

    Debug.event.emit('debug:mask:show-modal');
    host.maskShownHandler();
    Debug.event.emit('debug:mask:hide-modal');
    jest.runOnlyPendingTimers();
    expect(host.data.jsonViewActivation).toBe(0);

    Debug.event.emit('debug:mask:show-modal');
    host.maskShownHandler();
    jest.runOnlyPendingTimers();
    expect(host.data.jsonViewActivation).toBeGreaterThan(firstActivation);
  } finally {
    componentOptions.lifetimes.detached.call(host);
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  }
});

test('打开其他分组不激活 JSON，切到 AppData 时才激活', () => {
  const host = createHost(componentOptions);
  const previous = host.data.group.actived;
  jest.useFakeTimers();
  componentOptions.lifetimes.attached.call(host);
  try {
    host.getGroupStores = () => [];
    host.selectGroup('Console');
    Debug.event.emit('debug:mask:show-modal');
    host.maskShownHandler();
    jest.runOnlyPendingTimers();
    expect(host.data.jsonViewActivation).toBe(0);

    host.getGroupStores = () => [{ id: 'appdata', isJsonView: true }];
    host.selectGroup('AppData');
    expect(host.data.jsonViewActivation).toBeGreaterThan(0);
  } finally {
    componentOptions.lifetimes.detached.call(host);
    host.selectGroup(previous);
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  }
});

test('切换分组时一次提交分组和对应面板内容', () => {
  const host = createHost(componentOptions);
  const previous = host.data.group.actived;
  const appDataView = { id: 'appdata', isJsonView: true };
  host.getGroupStores = () => [appDataView];
  host.setData = jest.fn(host.setData);

  try {
    host.selectGroup('AppData');
    expect(host.setData.mock.calls).toEqual([
      [expect.objectContaining({ 'group.actived': 'AppData', jsonviews: [appDataView] })]
    ]);
  } finally {
    host.selectGroup(previous);
  }
});

test('打开 AppData 时刷新 Storage 不重复更新未改变的分组与内容', () => {
  const host = createHost(componentOptions);
  host.getGroupStores = () => [{ id: 'appdata', isJsonView: true }];
  const setData = jest.spyOn(host, 'setData');
  componentOptions.lifetimes.attached.call(host);
  setData.mockClear();

  try {
    Debug.event.emit('tableview:update');
    Debug.event.emit('group:update');
    expect(setData).not.toHaveBeenCalled();

    const table = { id: 'storage', isTableView: true, data: [{ token: 'demo' }] };
    host.getGroupStores = () => [table];
    Debug.event.emit('tableview:update');
    expect(host.data.tableviews).toEqual([table]);
    host.getGroupStores = () => [];
    Debug.event.emit('tableview:update');
    expect(host.data.tableviews).toEqual([]);
  } finally {
    componentOptions.lifetimes.detached.call(host);
  }
});

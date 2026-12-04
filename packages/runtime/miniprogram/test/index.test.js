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
});

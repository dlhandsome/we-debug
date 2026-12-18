/* eslint-env jest */
require('./wx');

let definition;
global.Component = options => {
  definition = options;
};
require('../src/launcher/index');

test('闲置悬浮球点击时合并唤醒与开板更新', () => {
  const events = [];
  const launcher = {
    ...definition.methods,
    data: { idle: true },
    properties: {
      config: { draggable: false, handler: { bindTap: () => events.push('open') } }
    },
    setData(update) {
      Object.assign(this.data, update);
      events.push('wake');
    },
    groupSetData(callback) {
      events.push('start');
      callback();
      events.push('end');
    },
    scheduleIdle: jest.fn()
  };

  launcher.touchStartHandler();
  expect(events).toEqual([]);
  launcher.touchEndHandler();
  launcher.tapHandler();

  expect(events).toEqual(['start', 'wake', 'open', 'end']);
});

test('不支持 groupSetData 时仍能开板，拖动后的 tap 不开板', () => {
  const bindTap = jest.fn();
  const launcher = {
    ...definition.methods,
    data: { idle: false },
    properties: { config: { handler: { bindTap } } },
    scheduleIdle: jest.fn(),
    _moved: true
  };
  launcher.tapHandler();
  expect(bindTap).not.toHaveBeenCalled();
  launcher.tapHandler();
  expect(bindTap).toHaveBeenCalledTimes(1);
});

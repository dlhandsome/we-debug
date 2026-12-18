/* eslint-env jest */
require('./wx');

let definition;
global.Component = options => {
  definition = options;
};
require('../src/mask/index');

function createMask(useCustomMask) {
  const callbacks = [];
  return {
    ...definition.methods,
    data: { useCustomMask, showMask: false, styles: {} },
    properties: { useCustom: useCustomMask },
    isComponentInCurrentPage: () => true,
    triggerEvent: jest.fn(),
    setData(update, callback) {
      Object.assign(this.data, update);
      if (callback) callbacks.push(callback);
    },
    finishRender() {
      callbacks.splice(0).forEach(callback => callback());
    }
  };
}

test('自定义遮罩提交后才通知已展示，关闭后不通知过期的回调', () => {
  jest.useFakeTimers();
  try {
    const mask = createMask(true);
    mask.showMask();
    expect(mask.data.showMask).toBe(true);
    expect(mask.triggerEvent).not.toHaveBeenCalled();
    mask.closeMask();
    mask.finishRender();
    expect(mask.triggerEvent).not.toHaveBeenCalled();

    mask.showMask();
    mask.finishRender();
    jest.runOnlyPendingTimers();
    expect(mask.triggerEvent).toHaveBeenCalledWith('shown');
    expect(mask.data.showMask).toBe(true);
  } finally {
    jest.useRealTimers();
  }
});

test('原生遮罩在入场结束后通知已展示，且仅通知一次', () => {
  const mask = createMask(false);
  mask.showMask();
  mask.finishRender();
  expect(mask.triggerEvent).not.toHaveBeenCalled();
  mask.nativeAfterEnter();
  mask.nativeAfterEnter();
  expect(mask.triggerEvent).toHaveBeenCalledTimes(1);
  expect(mask.triggerEvent).toHaveBeenCalledWith('shown');
});

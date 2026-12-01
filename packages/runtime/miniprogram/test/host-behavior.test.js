/* eslint-env jest */
const mockDebug = {
  event: {
    on: jest.fn(),
    off: jest.fn()
  },
  releasePageOverlays: jest.fn(),
  getPageOverlays: jest.fn(() => [])
};

jest.mock('@we-debug/core', () => ({ default: mockDebug }));

test('缺少 getPageId 时警告且不注册或释放浮层监听', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  global.Behavior = jest.fn(options => options);
  const behavior = require('../src/host-behavior');
  const host = { data: { mode: 'overlay' } };

  behavior.lifetimes.attached.call(host);
  behavior.lifetimes.detached.call(host);

  expect(warn).toHaveBeenCalledWith('[we-debug] 当前基础库不支持 getPageId，插件浮层不可用');
  expect(mockDebug.event.on).not.toHaveBeenCalled();
  expect(mockDebug.event.off).not.toHaveBeenCalled();
  expect(mockDebug.releasePageOverlays).not.toHaveBeenCalled();
  warn.mockRestore();
});

export {};

(global as any).wx = {
  getStorageSync() {
    return undefined;
  },
  setStorage() {},
  onAppRoute() {},
  getSystemInfoSync() {
    return {};
  }
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const API_ONLY = {
  launcher: false,
  plugin: { network: false, api: true, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('上报入口不可枚举，启用 API 插件后上报不会写入 API 面板', () => {
  expect(Object.keys((global as any).wx)).not.toContain('__weDebugReportNetwork__');
  const desc = Object.getOwnPropertyDescriptor((global as any).wx, '__weDebugReportNetwork__');
  expect(desc && desc.enumerable).toBe(false);

  Debug.init(API_ONLY);
  const view = Debug.getApiView()[0];
  view.handler.bindClear();
  (global as any).wx.__weDebugReportNetwork__('network:request-start', {
    id: 'myChannel-1',
    method: 'request',
    option: { url: 'https://example.com' },
    startTime: 1
  });
  const names = view.handler.getRecords().map((record: { name?: string }) => record.name);
  expect(names).not.toContain('__weDebugReportNetwork__');
});

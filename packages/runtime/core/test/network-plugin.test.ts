export {};

let routeHandler: (res?: { openType?: string }) => void = () => {};

(global as any).wx = {
  onAppRoute(cb: typeof routeHandler) {
    routeHandler = cb;
  },
  getStorageSync() {
    return undefined;
  },
  setStorage() {}
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

function emitRequest(id: number) {
  Debug.event.emit('network:request-start', {
    id,
    method: 'request',
    option: { url: 'https://example.com' },
    startTime: 1
  });
  Debug.event.emit('network:request-finished', {
    id,
    method: 'request',
    response: { statusCode: 200 },
    endTime: 2
  });
}

beforeAll(() => {
  Debug.init({
    launcher: false,
    plugin: { network: true, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
  });
});

test('启动桩存在时 appLaunch 保留启动请求，后续路由清空记录', () => {
  (global as any).wx.__weDebugBoot__ = {};
  emitRequest(1);
  const view = Debug.getNetworkView()[0];
  expect(view.handler.getRecords()).toHaveLength(1);
  routeHandler({ openType: 'appLaunch' });
  expect(view.handler.getRecords()).toHaveLength(1);
  routeHandler({ openType: 'navigateTo' });
  expect(view.handler.getRecords()).toHaveLength(0);
});

test('没有启动桩时 appLaunch 沿用原行为清空记录', () => {
  delete (global as any).wx.__weDebugBoot__;
  emitRequest(2);
  const view = Debug.getNetworkView()[0];
  expect(view.handler.getRecords()).toHaveLength(1);
  routeHandler({ openType: 'appLaunch' });
  expect(view.handler.getRecords()).toHaveLength(0);
});

test('core 定义上报入口，自定义来源的请求生成带 source 的记录并忽略非网络事件', () => {
  const report = (global as any).wx.__weDebugReportNetwork__;
  expect(typeof report).toBe('function');
  const view = Debug.getNetworkView()[0];
  view.handler.bindClear();
  const onError = jest.fn();
  Debug.event.on('error', onError);

  const source = { key: 'myChannel', label: 'My Channel' };
  report('network:request-start', {
    id: 'myChannel-1',
    method: 'request',
    option: { url: 'https://example.com/a', method: 'POST', header: {}, data: { a: 1 } },
    startTime: 1,
    source
  });
  report('error', 'ignored');
  report('network:request-finished', {
    id: 'myChannel-1',
    method: 'request',
    response: { statusCode: 200, header: {}, data: { ret: 0 } },
    endTime: 3,
    source
  });

  const records = view.handler.getRecords();
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ id: 'myChannel-1', status: 'success', statusCode: 200, source });
  expect(onError).not.toHaveBeenCalled();
});

test('不带 source 的请求记录没有 source 字段', () => {
  const view = Debug.getNetworkView()[0];
  view.handler.bindClear();
  emitRequest(3);
  const record = view.handler.getRecords()[0];
  expect(Object.prototype.hasOwnProperty.call(record, 'source')).toBe(false);
});

test('core 定义的上报入口不可枚举', () => {
  const desc = Object.getOwnPropertyDescriptor((global as any).wx, '__weDebugReportNetwork__');
  expect(desc && desc.enumerable).toBe(false);
  expect(Object.keys((global as any).wx)).not.toContain('__weDebugReportNetwork__');
  expect(typeof (global as any).wx.__weDebugReportNetwork__).toBe('function');
});

test('core 上报入口忽略非对象 payload', () => {
  const view = Debug.getNetworkView()[0];
  view.handler.bindClear();
  const report = (global as any).wx.__weDebugReportNetwork__;
  expect(() => report('network:request-start', null)).not.toThrow();
  expect(() => report('network:request-finished', 'text')).not.toThrow();
  expect(view.handler.getRecords()).toHaveLength(0);
});

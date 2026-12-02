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

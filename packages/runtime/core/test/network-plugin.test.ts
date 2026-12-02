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

test('appLaunch 保留启动请求，后续路由清空记录', () => {
  Debug.init({
    launcher: false,
    plugin: { network: true, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
  });
  Debug.event.emit('network:request-start', {
    id: 1,
    method: 'request',
    option: { url: 'https://example.com' },
    startTime: 1
  });
  Debug.event.emit('network:request-finished', {
    id: 1,
    method: 'request',
    response: { statusCode: 200 },
    endTime: 2
  });

  const view = Debug.getNetworkView()[0];
  expect(view.handler.getRecords()).toHaveLength(1);
  routeHandler({ openType: 'appLaunch' });
  expect(view.handler.getRecords()).toHaveLength(1);
  routeHandler({ openType: 'navigateTo' });
  expect(view.handler.getRecords()).toHaveLength(0);
});

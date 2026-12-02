import './wx';

const originalRequest = jest.fn((opt: any) => opt.success && opt.success({ statusCode: 200 }));
const stubRequest = jest.fn();
(global as any).wx.request = stubRequest;
const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { type: 'network:request-start', payload: { id: 1 } },
  { type: 'error', payload: 'boom' }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 2,
  lastId: 5,
  originals: { request: originalRequest },
  emit: null,
  takeover
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('存在启动桩时 core 不再劫持网络请求，由启动桩独占记录', () => {
  const ids: number[] = [];
  Debug.event.on('network:request-start', (p: any) => ids.push(p.id));
  (global as any).wx.request({ url: 'https://example.com' });
  expect(stubRequest).toHaveBeenCalledTimes(1);
  expect(originalRequest).not.toHaveBeenCalled();
  expect(ids).toEqual([]);
  Debug.event.off('network:request-start');
});

test('init 后按顺序补发缓存事件，并提示丢弃条数', () => {
  const received: any[] = [];
  Debug.event.on('network:request-start', (p: any) => received.push(['start', p.id]));
  Debug.event.on('network:request-finished', (p: any) => received.push(['finished', p.id]));
  Debug.event.on('boot:error', (p: any) => received.push(['error', p]));

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
  expect(received.slice(0, 2)).toEqual([['start', 1], ['error', 'boom']]);
  expect(received[2][0]).toBe('error');
  expect(received[2][1]).toContain('2');

  const emit = takeover.mock.calls[0][0];
  emit('network:request-finished', { id: 3 });
  expect(received[3]).toEqual(['finished', 3]);

  Debug.init(ALL_OFF);
  expect(takeover).toHaveBeenCalledTimes(1);
});

import './wx';

const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { type: 'network:request-start', payload: { id: 1 } },
  { type: 'lifecycle', payload: { seq: 2, name: 'onAppRoute', args: [] } }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 0,
  lastId: 1,
  originals: {},
  emit: null,
  takeover
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('旧启动桩没有 capture / dispatch 时照常补发网络事件，忽略生命周期事件', () => {
  const ids: number[] = [];
  const lifecycleOnStore = jest.fn();
  Debug.event.on('network:request-start', (p: any) => ids.push(p.id));
  Debug.event.on('lifecycle', lifecycleOnStore);

  expect(() => Debug.init(ALL_OFF)).not.toThrow();
  expect(ids).toEqual([1]);
  expect(lifecycleOnStore).not.toHaveBeenCalled();
});

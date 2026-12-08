import './wx';

const received: string[] = [];
const bad = new Error('malformed replay');
const takeover = jest.fn((_emit: (type: string, payload: any) => void) => [
  { seq: 1, type: 'network:request-start', payload: { id: 'bad' } },
  { seq: 2, type: 'network:request-start', payload: { id: 'later' } }
]);

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 0,
  lastId: 0,
  originals: {},
  emit: null,
  takeover,
  capture: jest.fn()
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Debug = require('../src/index').default;

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('单条启动事件回放失败时后续事件仍会送达', () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  Debug.event.on('network:request-start', (payload: { id: string }) => {
    if (payload.id === 'bad') throw bad;
    received.push(payload.id);
  });

  expect(() => Debug.init(ALL_OFF)).not.toThrow();
  expect(received).toEqual(['later']);
  expect(consoleError).toHaveBeenCalledWith('[we-debug] replay boot event failed', bad);
  consoleError.mockRestore();
});

import './wx';

const error = new Error('capture failed');
const capture = jest.fn(() => {
  throw error;
});
const takeover = jest.fn(() => []);
const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

afterAll(() => consoleError.mockRestore());

(global as any).wx.__weDebugBoot__ = {
  events: [],
  dropped: 0,
  lastId: 0,
  originals: {},
  emit: null,
  takeover,
  capture
};

const ALL_OFF = {
  launcher: false,
  plugin: { network: false, api: false, error: false, router: false, uiCheck: false, appData: false, storage: false }
};

test('capture 抛错时 core 继续加载并可正常 init', () => {
  let Debug: any;
  expect(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    Debug = require('../src/index').default;
  }).not.toThrow();
  expect(consoleError).toHaveBeenCalledTimes(1);
  expect(consoleError).toHaveBeenCalledWith('[we-debug] capture boot lifecycle failed', error);
  expect(() => Debug.init(ALL_OFF)).not.toThrow();
});

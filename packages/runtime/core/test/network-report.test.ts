const stubReport = jest.fn();

(global as any).wx = {
  __weDebugReportNetwork__: stubReport
};

// eslint-disable-next-line @typescript-eslint/no-var-requires
require('../src/api/network');

test('启动桩已定义上报入口时 core 不覆盖', () => {
  expect((global as any).wx.__weDebugReportNetwork__).toBe(stubReport);
});

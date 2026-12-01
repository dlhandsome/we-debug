import './wx';
import Debug from '../src/index';

const manifest = {
  npmDirname: 'miniprogram_npm',
  packages: {
    'demo-plugin': {
      components: { panel: 'c0', cashier: 'c1' },
      pages: ['pages/feedback/index']
    }
  }
};

let currentPageId = 'pageId:1';
(global as any).getCurrentPages = () => [{ getPageId: () => currentPageId }];

test('warns once when manifest is missing', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const ui = Debug.scope('demo-plugin');
  ui.createPanel({ component: 'panel', title: 'A' });
  ui.createOverlay({ component: 'cashier' });
  expect(warn).toHaveBeenCalledTimes(1);
  expect(error).not.toHaveBeenCalled();
  warn.mockRestore();
  error.mockRestore();
});

describe('with manifest', () => {
  let ui: ReturnType<typeof Debug.scope>;

  beforeAll(() => {
    Debug.registerUIManifest(manifest);
    ui = Debug.scope('demo-plugin');
  });

  test('unknown component logs declared components and is not added', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const panel = ui.createPanel({ component: 'missing', title: 'X' });
    expect(panel.componentId).toBe('');
    expect(error.mock.calls[0][0]).toContain('panel, cashier');
    ui.addPanel(panel);
    expect(Debug.store.panelviews.get()).not.toContain(panel);
    error.mockRestore();
  });

  test('panel add, update and remove within its group', () => {
    const updates = jest.fn();
    Debug.event.on('panelview:update', updates);
    const panel = ui.createPanel({ component: 'panel', title: 'Mock', props: { n: 1 } });
    expect(panel.key).toBe('demo-plugin/panel');
    expect(panel.componentId).toBe('c0');
    ui.addPanel(panel);
    expect(Debug.store.group.get('Mock').get()).toContain(panel);
    ui.updatePanel(panel, { props: { n: 2 } });
    expect(panel.props).toEqual({ n: 2 });
    ui.removePanel(panel);
    expect(Debug.store.group.get('Mock').get()).not.toContain(panel);
    expect(updates).toHaveBeenCalledTimes(3);
    Debug.event.off('panelview:update', updates);
  });

  test('adding the same panel twice does not leave a duplicate', () => {
    const panel = ui.createPanel({ component: 'panel', title: 'Duplicate' });
    ui.addPanel(panel);
    ui.addPanel(panel);
    ui.removePanel(panel);
    expect(Debug.store.panelviews.get()).not.toContain(panel);
  });

  test('moving a panel between groups removes it from the old group', () => {
    const panel = ui.createPanel({ component: 'panel', title: 'Movable' });
    ui.addPanel(panel, { group: { name: 'A' } });
    ui.addPanel(panel, { group: { name: 'B' } });
    ui.removePanel(panel);
    expect(Debug.store.group.get('A').get()).not.toContain(panel);
    expect(Debug.store.group.get('B').get()).not.toContain(panel);
  });

  test('overlay is scoped to the page and resolves with close result', async () => {
    currentPageId = 'pageId:1';
    const overlay = ui.createOverlay({ component: 'cashier' });
    const promise = ui.showOverlay(overlay, { amount: 1 });
    expect(Debug.getPageOverlays('pageId:1')).toEqual([{ overlayId: overlay.id, componentId: 'c1', props: { amount: 1 } }]);
    expect(Debug.getPageOverlays('pageId:2')).toEqual([]);
    expect(ui.showOverlay(overlay, { amount: 2 })).toBe(promise);
    expect(Debug.getPageOverlays('pageId:1')[0].props).toEqual({ amount: 2 });
    Debug.closeOverlay('pageId:1', 'c1', { paid: true });
    await expect(promise).resolves.toEqual({ paid: true });
    expect(Debug.getPageOverlays('pageId:1')).toEqual([]);
  });

  test('hide, replace and page release resolve undefined', async () => {
    currentPageId = 'pageId:3';
    const a = ui.createOverlay({ component: 'cashier' });
    const b = ui.createOverlay({ component: 'cashier' });
    const pa = ui.showOverlay(a);
    const pb = ui.showOverlay(b);
    await expect(pa).resolves.toBeUndefined();
    ui.hideOverlay(b);
    await expect(pb).resolves.toBeUndefined();
    const pc = ui.showOverlay(a);
    const updates = jest.fn();
    Debug.event.on('overlay:update', updates);
    Debug.releasePageOverlays('pageId:3');
    await expect(pc).resolves.toBeUndefined();
    expect(Debug.getPageOverlays('pageId:3')).toEqual([]);
    expect(updates).toHaveBeenCalledTimes(1);
    Debug.event.off('overlay:update', updates);
  });

  test('the same overlay can be shown independently on another page', () => {
    currentPageId = 'pageId:A';
    const overlay = ui.createOverlay({ component: 'cashier' });
    const first = ui.showOverlay(overlay);
    currentPageId = 'pageId:B';
    const second = ui.showOverlay(overlay);
    expect(second).not.toBe(first);
    expect(Debug.getPageOverlays('pageId:B')).toEqual([
      { overlayId: overlay.id, componentId: 'c1', props: {} }
    ]);
    Debug.releasePageOverlays('pageId:A');
    Debug.releasePageOverlays('pageId:B');
  });

  test('navigateTo builds the npm page url and rejects undeclared pages', async () => {
    const navigateTo = jest.fn((opt: any) => opt.success({}));
    (global as any).wx.navigateTo = navigateTo;
    await ui.navigateTo('pages/feedback/index', { from: 'panel', omitted: undefined, n: 1 });
    expect(navigateTo.mock.calls[0][0].url).toBe('/miniprogram_npm/demo-plugin/pages/feedback/index?from=panel&n=1');
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(ui.navigateTo('pages/none/index')).resolves.toBeUndefined();
    expect(navigateTo).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  test('navigateTo resolves undefined when wx.navigateTo throws', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    (global as any).wx.navigateTo = () => {
      throw new Error('navigate failed');
    };
    await expect(ui.navigateTo('pages/feedback/index')).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  test('createCache prefixes the package name', () => {
    const cache: any = ui.createCache('config');
    expect(cache.key).toBe('demo-plugin:config');
  });
});

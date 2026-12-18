import AppDataPlugin from '../../plugin-appdata/src/index';

function install(getLogicData?: (page: any) => Record<string, any> | undefined) {
  const page = {
    data: { title: 'page' },
    logic: { rows: [{ id: 1 }] },
    setData: jest.fn()
  };
  const getPages = jest.fn(() => [page]);
  const globals = global as any;
  const previous = globals.getCurrentPages;
  globals.getCurrentPages = getPages;
  const createJsonView = jest.fn(options => options);
  const addJsonView = jest.fn();
  AppDataPlugin.install({ createJsonView, addJsonView } as any, { getLogicData } as any);
  return {
    page,
    getPages,
    handler: createJsonView.mock.calls[0][0].handler,
    restore: () => { globals.getCurrentPages = previous; }
  };
}

test('AppData 按需展示逻辑层对象，编辑时不把它写入 Page.data', () => {
  const getLogicData = jest.fn(page => page.logic);
  const { page, getPages, handler, restore } = install(getLogicData);
  try {
    expect(getPages).not.toHaveBeenCalled();
    expect(handler.getData()).toEqual({ title: 'page', rows: [{ id: 1 }] });
    expect(handler.getData().rows).toBe(page.logic.rows);

    handler.bindChange({ changes: [{ field: 'rows', value: [{ id: 2 }] }] });
    expect(page.logic.rows).toEqual([{ id: 2 }]);
    expect(page.setData).not.toHaveBeenCalled();

    handler.bindChange({ changes: [{ field: 'rows', value: undefined }, { field: 'title', value: 'new' }] });
    expect(page.logic).toEqual({});
    expect(page.setData).toHaveBeenLastCalledWith({ title: 'new' });
  } finally {
    restore();
  }
});

test('逻辑层字段同名时以 Page.data 为准，未配置时保留默认读取和回写', () => {
  for (const getLogicData of [undefined, () => ({ title: 'logic' })]) {
    const { page, handler, restore } = install(getLogicData);
    try {
      expect(handler.getData()).toEqual({ title: 'page' });
      handler.bindChange({ changes: [{ field: 'title', value: 'new' }] });
      expect(page.setData).toHaveBeenLastCalledWith({ title: 'new' });
    } finally {
      restore();
    }
  }
});

import {
  IAnyObject,
  IPlugin,
  IPluginInitOptions
} from './types';

const APP_DATA_VIEW_CONFIG = {
  group: {
    name: 'AppData'
  }
};

const AppDataPlugin: IPlugin = {
  install () {}
};

const hasOwn = (data: IAnyObject, field: string) => Object.prototype.hasOwnProperty.call(data, field);

// 获取当前页面实例
function getCurrentPage(): WechatMiniprogram.Page.Instance<any, any> | null {
  const pages = getCurrentPages();
  return pages.length > 0 ? pages[pages.length - 1] : null;
}

AppDataPlugin.install = function (weDebug, options: IPluginInitOptions) {
  const jsonView = weDebug.createJsonView({
    editable: options.editable ?? true,
    expandLevel: options.expandLevel ?? 1,
    handler: {
      // 页面数据只留在逻辑层，AppData 可见时才读取当前页。
      getData() {
        const page = getCurrentPage();
        if (!page) return {};
        const logicData = options.getLogicData?.(page);
        const pageData = page.data || {};
        return logicData ? { ...logicData, ...pageData } : pageData;
      },
      bindChange(data: { changes: { field: string, value: IAnyObject }[] }) {
        const page = getCurrentPage();
        if (!page) return;
        const logicData = options.getLogicData?.(page);
        const changeData: IAnyObject = {};
        data.changes.forEach(({ field, value }) => {
          if (logicData && hasOwn(logicData, field) && !hasOwn(page.data, field)) {
            if (value === undefined) delete logicData[field];
            else logicData[field] = value;
          } else {
            changeData[field] = value;
          }
        });
        if (Object.keys(changeData).length) page.setData(changeData);
      }
    }
  });
  weDebug.addJsonView(jsonView, APP_DATA_VIEW_CONFIG);
}

export default AppDataPlugin;

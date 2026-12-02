import {
  IPlugin,
  IFormRuleState,
  IPluginInitOption
} from './types';

const ErrorPlugin: IPlugin = {
  install () {}
};

/**
 * 异常调试插件
 *
 * @param {*} weDebug
 * @param {*} [options={}]
 */

interface ILauncherBadge {
  type?: string;
  show?: boolean | (() => boolean);
}

const errManage = {
  _errStack: [] as WechatMiniprogram.Error[],
  get() {
    return this._errStack;
  },
  add(e: WechatMiniprogram.Error) {
    this._errStack.push(e);
  },
  clear() {
    this._errStack = [];
  }
};

ErrorPlugin.install = function (weDebug, options: IPluginInitOption = {}) {
  if (ErrorPlugin.installed) return;
  ErrorPlugin.installed = true;

  const badgeOption = options.badge || {};
  const hasLauncher = (): boolean =>
    weDebug
      .getBadge()
      .some(
        (badge: ILauncherBadge) =>
          badge.type === 'launcher' && (typeof badge.show === 'function' ? badge.show() : badge.show)
      );
  const copyOption = options.copyRule || {};
  const clearOption = options.clearRule || {};

  const errorBadge = weDebug.createBadge(
    Object.assign(
      {},
      {
        key: 'error',
        value: 0,
        color: 'red',
        // 有悬浮球时改由悬浮球红点提醒
        show: () => !hasLauncher(),
        draggable: true,
        position: {
          right: 0,
          top: 10
        }
      },
      badgeOption
    )
  );

  const copyErrStackRule = weDebug.createFormRule(
    Object.assign(
      {},
      {
        title: '获取错误信息',
        desc: '复制错误信息到剪切板',
        type: 'button',
        state: {
          disabled: false
        },
        handler: {
          bindTap(state: IFormRuleState) {
            if (!state.disabled) {
              weDebug.silent(() =>
                wx.setClipboardData({
                  data: JSON.stringify(errManage.get(), null, 2)
                })
              );
            }
          }
        }
      },
      copyOption
    )
  );

  const clearErrStackRule = weDebug.createFormRule(
    Object.assign(
      {},
      {
        title: '清空错误信息',
        desc: '',
        type: 'button',
        state: {
          name: '清空',
          disabled: false
        },
        handler: {
          bindTap(state: IFormRuleState) {
            if (!state.disabled) {
              errManage.clear();
              updateState();
              weDebug.hideLauncherDot('error');
            }
          }
        }
      },
      clearOption
    )
  );

  weDebug.addBadge([errorBadge]);

  weDebug.addFormRule([copyErrStackRule, clearErrStackRule], {
    group: '系统'
  });

  function updateState() {
    const errStack = errManage.get();
    const errLen = errStack.length;

    errorBadge.emit({
      value: errLen
    });

    copyErrStackRule.emit({
      meta: errLen
    });
  }
  function onAppError(err: WechatMiniprogram.Error) {
    errManage.add(err);
    updateState();
    weDebug.showLauncherDot('error', { group: weDebug.DEFAULT_GROUP.SYSTEM });
  }
  // 小程序插件不支持
  wx.onError && wx.onError(onAppError);
  // 分包模式下，启动桩在 we-debug 加载前收到的错误
  weDebug.event.on('boot:error', onAppError);

  (wx as any).onAppRoute &&
  (wx as any).onAppRoute(() => {
      updateState();
    });
};

export default ErrorPlugin;

export * from './types';

/* global Page */

const weDebug = require('@we-debug/miniprogram');
const createAppDataStress = require('../../utils/appdata-stress');

const REQUESTS = [
  {
    url: 'https://httpbin.org/get',
    method: 'GET',
    data: { scene: 'ui-plugin-demo', page: 'index' }
  },
  {
    url: 'https://httpbin.org/post',
    method: 'POST',
    header: { 'content-type': 'application/json' },
    data: {
      orderId: 'D20261218001',
      amount: 19.9,
      goods: ['调试面板', '悬浮球']
    }
  },
  {
    url: 'https://httpbin.org/status/404',
    method: 'GET'
  }
];

function writeStorage() {
  wx.setStorageSync('token', 'demo-token-8f3c');
  wx.setStorageSync('user', {
    id: 10001,
    nickName: '演示用户',
    vip: true
  });
  wx.setStorageSync('cart', [
    { sku: 'sku-panel', name: '调试面板', count: 1, price: 0 },
    { sku: 'sku-launcher', name: '悬浮球', count: 2, price: 0 }
  ]);
  wx.setStorageSync('settings', {
    theme: 'light',
    locale: 'zh_CN',
    networkLog: true
  });
}

function requestSamples() {
  REQUESTS.forEach(item => {
    wx.request({
      ...item,
      fail() {}
    });
  });
}

function callApis() {
  ['getDeviceInfo', 'getWindowInfo', 'getAppBaseInfo', 'getSystemSetting'].forEach(name => {
    if (typeof wx[name] !== 'function') return;
    try {
      wx[name]();
    } catch (e) {}
  });
  wx.getNetworkType({ fail() {} });
  wx.getStorage({ key: 'user', fail() {} });
}

Page({
  data: {
    user: { nickName: '演示用户', vip: true },
    order: { id: 'D20261218001', amount: 19.9, status: '待支付' },
    appDataStressMode: ''
  },

  onShow() {
    if (this._seedTimer) return;
    // 首次路由会清空 Network / API 记录，等回调过后再写入
    this._seedTimer = setTimeout(() => this.seedData(), 50);
  },

  seedData() {
    writeStorage();
    requestSamples();
    callApis();
  },

  openDebug() {
    this.seedData();
    weDebug.event.emit('debug:mask:show-modal');
  },

  toggleAppDataStress(e) {
    const { mode } = e.currentTarget.dataset;
    if (mode !== 'logic' && mode !== 'page') return;
    const nextMode = mode === this.data.appDataStressMode ? '' : mode;
    const logic = this._appDataLogic || (this._appDataLogic = {});
    const fixture = nextMode && (logic.appDataStress || this.data.appDataStress || createAppDataStress());
    delete logic.appDataStress;
    delete this.data.appDataStress;
    this.setData({ appDataStressMode: nextMode });
    if (nextMode === 'logic') logic.appDataStress = fixture;
    // 仅用于复现工具的整页同步，不通过 setData 发送大对象。
    if (nextMode === 'page') this.data.appDataStress = fixture;
  },

  printLogs() {
    const circular = { name: 'circular' };
    circular.self = circular;
    console.log('log', 1, true, null, undefined);
    console.info('info', { user: { id: 1, tags: ['a', 'b'] } });
    console.debug('debug', [1, 2, 3], function onTap() {});
    console.warn('warn', circular);
    console.error(new Error('demo error'));
  }
});

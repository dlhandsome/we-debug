import {
  WxKey,
  IAnyObject,
} from '../types';
import store from '../store/index';
import { isFunc } from '../utils/simple-type-function';
import { getBoot } from './boot';

const requestApi: WxKey[] = ['request', 'downloadFile', 'uploadFile'];

let requestId = 0;

// 分包模式下由启动桩独占网络劫持：提前缓存了 wx.request 的三方库仍会调用启动桩，
// core 再包一层会出现两套请求 id 互相覆盖记录
const methods: WxKey[] = getBoot() ? [] : requestApi;

methods.forEach(method => {
  const requestFunc: any = wx[method];

  Object.defineProperty(wx, method, {
    get:
      () =>
      (opt: IAnyObject = {}) => {    
        let out = Object.assign({}, opt);
        const id = ++requestId;
        const startTime = Date.now();
    
        if (!out.header) {
            out.header = {};
        }
    
        if (!out.data) {
            out.data = {};
        }

        store.event.emit('network:request-start', {
          id,
          method,
          option: out,
          startTime,
        });
    
        out.success = function (...args: any[]) {
          store.event.emit('network:request-finished', {
            id,
            method,
            option: out,
            response: args[0],
            startTime,
            endTime: Date.now(),
          });
          isFunc(opt.success) && opt.success.apply(this, args);
        };
    
        out.fail = function (...args: any[]) {
          store.event.emit('network:request-finished', {
            id,
            method,
            option: out,
            error: args[0],
            startTime,
            endTime: Date.now(),
          });
          isFunc(opt.fail) && opt.fail.apply(this, args);
        };
    
        return requestFunc.call(this, out);
      }
  });
});

const NETWORK_EVENTS = ['network:request-start', 'network:request-finished'];

if (typeof wx !== 'undefined' && !isFunc((wx as any).__weDebugReportNetwork__)) {
  Object.defineProperty(wx, '__weDebugReportNetwork__', {
    configurable: true,
    writable: true,
    enumerable: false,
    value: (type: string, payload: IAnyObject) => {
      if (NETWORK_EVENTS.indexOf(type) === -1) return;
      if (!payload || typeof payload !== 'object') return;
      store.event.emit(type, payload);
    }
  });
}

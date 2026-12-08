import store from '../store/index';
import { IAnyObject } from '../types';

export interface IBootEvent {
  type: string;
  payload: any;
}

/** 启动桩记录的页面生命周期事件 */
export interface IBootLifecycle {
  seq: number;
  name: string;
  args: any[];
}

/** 分包模式下主包启动桩挂在 wx 上的对象，结构由 @we-debug/compiler-core 的 generateStub 生成 */
export interface IBoot {
  events: IBootEvent[];
  dropped: number;
  lastId: number;
  originals: IAnyObject;
  takeover(emit: (type: string, payload: any) => void): IBootEvent[];
  /** 旧版启动桩没有以下方法 */
  capture?(): void;
  dispatch?(event: IBootLifecycle): void;
  release?(): void;
}

export const BOOT_ERROR_EVENT = 'boot:error';
const BOOT_LIFECYCLE_EVENT = 'lifecycle';

export function getBoot(): IBoot | undefined {
  return typeof wx === 'undefined' ? undefined : (wx as any).__weDebugBoot__;
}

// 必须在入口内的插件 install 之前执行，插件注册的生命周期监听才能被登记并补发
const bootOnLoad = getBoot();
if (bootOnLoad && typeof bootOnLoad.capture === 'function') {
  try {
    bootOnLoad.capture();
  } catch (e) {
    console.error('[we-debug] capture boot lifecycle failed', e);
  }
}

let tookOver = false;

/** 接管启动桩：按时间线补发缓存的早期事件，之后启动桩直接转发仍未结束的请求 */
export function takeoverBoot() {
  const boot = getBoot();
  if (!boot || tookOver) return;
  tookOver = true;

  const emit = (type: string, payload: any) => {
    store.event.emit(type === 'error' ? BOOT_ERROR_EVENT : type, payload);
  };
  const dropped = boot.dropped;
  boot.takeover(emit).forEach(e => {
    try {
      if (e.type !== BOOT_LIFECYCLE_EVENT) return emit(e.type, e.payload);
      if (typeof boot.dispatch === 'function') boot.dispatch(e.payload);
    } catch (e) {
      console.error('[we-debug] replay boot event failed', e);
    }
  });
  if (dropped > 0) emit('error', `[we-debug] 启动阶段缓存已满，丢弃了 ${dropped} 条早期记录`);
}

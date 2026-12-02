import store from '../store/index';
import { IAnyObject } from '../types';

export interface IBootEvent {
  type: string;
  payload: any;
}

/** 分包模式下主包启动桩挂在 wx 上的对象，结构由 @we-debug/compiler-core 的 generateStub 生成 */
export interface IBoot {
  events: IBootEvent[];
  dropped: number;
  lastId: number;
  originals: IAnyObject;
  takeover(emit: (type: string, payload: any) => void): IBootEvent[];
}

export const BOOT_ERROR_EVENT = 'boot:error';

export function getBoot(): IBoot | undefined {
  return typeof wx === 'undefined' ? undefined : (wx as any).__weDebugBoot__;
}

let tookOver = false;

/** 接管启动桩：补发缓存的早期事件，之后启动桩直接转发仍未结束的请求 */
export function takeoverBoot() {
  const boot = getBoot();
  if (!boot || tookOver) return;
  tookOver = true;

  const emit = (type: string, payload: any) => {
    store.event.emit(type === 'error' ? BOOT_ERROR_EVENT : type, payload);
  };
  const dropped = boot.dropped;
  boot.takeover(emit).forEach(e => emit(e.type, e.payload));
  if (dropped > 0) emit('error', `[we-debug] 启动阶段缓存已满，丢弃了 ${dropped} 条早期记录`);
}

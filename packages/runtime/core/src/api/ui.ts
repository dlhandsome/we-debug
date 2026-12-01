import store from '../store/index';
import { addViewByGroup, removeGroupView } from './group';
import { createCache } from './cache';
import { PanelView, createPanelView, Overlay, createOverlay } from '../model/index';
import {
  IAnyObject,
  IUIManifest,
  IAddPanelViewOption,
  IUpdatePanelViewOption,
  IPageOverlay,
  IScopePanelOption,
  IScopeOverlayOption,
  IScopeNavigateOption
} from '../types';

const LOG_PREFIX = '[we-debug]';

interface IActiveOverlay {
  overlay: Overlay;
  pageId: string;
  props: IAnyObject;
  resolve: (result: any) => void;
  promise: Promise<any>;
}

let manifest: IUIManifest | null = null;
let manifestWarned = false;
let activeOverlays: IActiveOverlay[] = [];

export function registerUIManifest(m: IUIManifest) {
  manifest = m;
}

export function getUIManifest() {
  return manifest;
}

function ensureManifest(): IUIManifest | null {
  if (!manifest && !manifestWarned) {
    manifestWarned = true;
    console.warn(`${LOG_PREFIX} 未检测到 UI 插件清单，自定义 UI 插件需要通过 @we-debug/cli 或 @we-debug/gulp-tool 编译接入`);
  }
  return manifest;
}

function resolveComponentId(pkg: string, name: string): string {
  const m = ensureManifest();
  if (!m) return '';
  const p = m.packages[pkg];
  const id = p ? p.components[name] : '';
  if (!id) {
    const declared = p ? Object.keys(p.components).join(', ') || '无' : '该包未被编译工具识别';
    console.error(`${LOG_PREFIX} 插件 ${pkg} 未声明组件 ${name}，已声明的组件：${declared}`);
  }
  return id || '';
}

export function getCurrentPageId(): string {
  const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
  const top: any = pages[pages.length - 1];
  return top && typeof top.getPageId === 'function' ? String(top.getPageId()) : '';
}

function emitPanelUpdate() {
  store.event.emit('panelview:update');
  store.event.emit('group:update');
}

export function addPanelView(panel: PanelView, options?: IAddPanelViewOption) {
  if (!panel.componentId) return;
  const group = (options && options.group && options.group.name) || panel.title;
  if (panel.group && panel.group !== group) removeGroupView(panel.group, panel);
  panel.group = group;
  if (!store.panelviews.getById(panel.id)) store.panelviews.add(panel);
  addViewByGroup(panel.group, panel);
  emitPanelUpdate();
}

export function updatePanelView(panel: PanelView, patch: IUpdatePanelViewOption = {}) {
  if (patch.title !== undefined) panel.title = patch.title;
  if (patch.props !== undefined) panel.props = patch.props;
  store.panelviews.update(panel);
  emitPanelUpdate();
}

export function removePanelView(panel: PanelView) {
  store.panelviews.remove(panel);
  if (panel.group) removeGroupView(panel.group, panel);
  emitPanelUpdate();
}

function settle(entry: IActiveOverlay, result: any) {
  activeOverlays = activeOverlays.filter(o => o !== entry);
  entry.resolve(result);
}

export function showOverlay(overlay: Overlay, props?: IAnyObject): Promise<any> {
  if (!overlay.componentId) return Promise.resolve(undefined);

  const pageId = getCurrentPageId();
  const existing = activeOverlays.filter(o => o.overlay.id === overlay.id && o.pageId === pageId)[0];
  if (existing) {
    if (props) existing.props = props;
    store.event.emit('overlay:update');
    return existing.promise;
  }

  activeOverlays
    .filter(o => o.pageId === pageId && o.overlay.componentId === overlay.componentId)
    .forEach(o => settle(o, undefined));

  let resolve: (result: any) => void = () => {};
  const promise = new Promise<any>(r => {
    resolve = r;
  });
  activeOverlays.push({ overlay, pageId, props: props || overlay.props, resolve, promise });
  store.event.emit('overlay:update');
  return promise;
}

export function hideOverlay(overlay: Overlay) {
  activeOverlays.filter(o => o.overlay.id === overlay.id).forEach(o => settle(o, undefined));
  store.event.emit('overlay:update');
}

export function getPageOverlays(pageId: string): IPageOverlay[] {
  return activeOverlays
    .filter(o => o.pageId === pageId)
    .map(o => ({ overlayId: o.overlay.id, componentId: o.overlay.componentId, props: o.props }));
}

export function closeOverlay(pageId: string, componentId: string, result?: any) {
  activeOverlays
    .filter(o => o.pageId === pageId && o.overlay.componentId === componentId)
    .forEach(o => settle(o, result));
  store.event.emit('overlay:update');
}

export function releasePageOverlays(pageId: string) {
  activeOverlays.filter(o => o.pageId === pageId).forEach(o => settle(o, undefined));
  store.event.emit('overlay:update');
}

function navigateToPluginPage(pkg: string, page: string, query?: IAnyObject, options?: IScopeNavigateOption): Promise<any> {
  const m = ensureManifest();
  if (!m) return Promise.resolve(undefined);
  const p = m.packages[pkg];
  if (!p || p.pages.indexOf(page) === -1) {
    const declared = p ? p.pages.join(', ') || '无' : '该包未被编译工具识别';
    console.error(`${LOG_PREFIX} 插件 ${pkg} 未声明页面 ${page}，已声明的页面：${declared}`);
    return Promise.resolve(undefined);
  }
  const q = query || {};
  const qs = Object.keys(q)
    .filter(k => q[k] !== undefined)
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(String(q[k]))}`)
    .join('&');
  const url = `/${m.npmDirname}/${pkg}/${page}${qs ? `?${qs}` : ''}`;
  return new Promise(resolve => {
    try {
      wx.navigateTo({
        url,
        events: options && options.events,
        success: res => resolve(res),
        fail(err: any) {
          console.error(`${LOG_PREFIX} 跳转插件页面失败：${url}`, err);
          resolve(undefined);
        }
      });
    } catch (err) {
      console.error(`${LOG_PREFIX} 跳转插件页面失败：${url}`, err);
      resolve(undefined);
    }
  });
}

export function scope(pkg: string) {
  return {
    createPanel(opt: IScopePanelOption) {
      return createPanelView({
        key: `${pkg}/${opt.component}`,
        componentId: resolveComponentId(pkg, opt.component),
        title: opt.title,
        props: opt.props
      });
    },
    addPanel: addPanelView,
    updatePanel: updatePanelView,
    removePanel: removePanelView,
    createOverlay(opt: IScopeOverlayOption) {
      return createOverlay({
        key: `${pkg}/${opt.component}`,
        componentId: resolveComponentId(pkg, opt.component),
        props: opt.props
      });
    },
    showOverlay,
    hideOverlay,
    navigateTo(page: string, query?: IAnyObject, options?: IScopeNavigateOption) {
      return navigateToPluginPage(pkg, page, query, options);
    },
    createCache(key: string) {
      return createCache(`${pkg}:${key}`);
    }
  };
}

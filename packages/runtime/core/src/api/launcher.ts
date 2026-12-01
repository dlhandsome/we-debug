import store from '../store/index';
import { ILauncherDotOption } from '../types';

export const LAUNCHER_DOT_UPDATE = 'launcher:dot:update';

interface ILauncherDotSource {
  group?: string;
  time: number;
}

const sources: { [key: string]: ILauncherDotSource } = {};
let seq = 0;

const emitUpdate = () => store.event.emit(LAUNCHER_DOT_UPDATE, hasLauncherDot());

/**
 * 悬浮球是否展示红点：任一来源亮起即展示
 */
export function hasLauncherDot(): boolean {
  return Object.keys(sources).length > 0;
}

/**
 * 有红点的分组，最近点亮的在前
 */
export function getLauncherDotGroups(): string[] {
  const groups: string[] = [];
  Object.keys(sources)
    .map(key => sources[key])
    .sort((a, b) => b.time - a.time)
    .forEach(({ group }) => {
      if (group && groups.indexOf(group) === -1) groups.push(group);
    });
  return groups;
}

/**
 * 点亮悬浮球红点，提醒用户打开面板查看
 * @param key 来源标识，建议用插件名，不同来源互不影响
 * @param option.group 工具所在分组：打开面板时自动切到该分组，切到该分组后熄灭；不传则打开面板即熄灭
 */
export function showLauncherDot(key: string, option: ILauncherDotOption = {}) {
  sources[key] = { group: option.group, time: ++seq };
  emitUpdate();
}

/**
 * 熄灭某个来源的悬浮球红点
 */
export function hideLauncherDot(key: string) {
  if (!(key in sources)) return;
  delete sources[key];
  emitUpdate();
}

function clearWhere(match: (source: ILauncherDotSource) => boolean) {
  const keys = Object.keys(sources).filter(key => match(sources[key]));
  if (!keys.length) return;
  keys.forEach(key => delete sources[key]);
  emitUpdate();
}

/**
 * 用户已查看某个分组，熄灭该分组的红点
 */
export function readLauncherDotGroup(group: string) {
  clearWhere(source => source.group === group);
}

// 打开面板即视为已查看未指定分组的红点
store.event.on('debug:mask:show-modal', () => {
  clearWhere(source => !source.group);
});

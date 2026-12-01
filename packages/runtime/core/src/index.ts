import store from './store/index';
import * as util from './utils/simple-type-function';
import * as textEncoder from './utils/text-encoder';
import './api/network';
import { use } from './api/use';
import { init } from './api/init';
import { createCache } from './api/cache';
import { createBadge, getBadge, addBadge, removeBadge } from './api/badge';
import {
  hasLauncherDot,
  showLauncherDot,
  hideLauncherDot,
  getLauncherDotGroups,
  readLauncherDotGroup,
  LAUNCHER_DOT_UPDATE
} from './api/launcher';
import { createFormRule, getFormRule, addFormRule, removeFormRule } from './api/rule';
import { createJsonView, getJsonView, addJsonView, updateJsonView, removeJsonView } from './api/jsonview';
import { createTableView, getTableView, addTableView, updateTableView, removeTableView } from './api/tableview';
import { createNetworkView, getNetworkView, addNetworkView, updateNetworkView, removeNetworkView } from './api/networkview';
import { createApiView, getApiView, addApiView, updateApiView, removeApiView } from './api/apiview';
import { getGroupsAllKeys, addRuleByGroup, getRuleByGroup, removeGroupRule, addJsonViewByGroup, getJsonViewByGroup, removeGroupJsonView } from './api/group';
import { setBridgeInfo, getBridgeInfo } from './api/bridge';
import { ENV_TYPE, getEnv } from './utils/env';
import { silent, isSilent } from './utils/silent';
import { DEFAULT_GROUP } from './config/group';
import { version } from './version';
import {
  registerUIManifest,
  getUIManifest,
  scope,
  getCurrentPageId,
  addPanelView,
  updatePanelView,
  removePanelView,
  showOverlay,
  hideOverlay,
  closeOverlay,
  getPageOverlays,
  releasePageOverlays
} from './api/ui';
import { createPanelView, createOverlay } from './model/index';

const event = store.event;

export * from './types';

export {
  ENV_TYPE,
  DEFAULT_GROUP,
  getEnv,
  silent,
  isSilent,
  use,
  init,
  createCache,
  event,
  store,
  util,
  textEncoder,
  /** Badge 相关 API */
  createBadge,
  getBadge,
  addBadge,
  removeBadge,
  /** 悬浮球红点相关 API */
  hasLauncherDot,
  showLauncherDot,
  hideLauncherDot,
  getLauncherDotGroups,
  readLauncherDotGroup,
  LAUNCHER_DOT_UPDATE,
  /** FormRule 相关 API */
  createFormRule,
  getFormRule,
  addFormRule,
  removeFormRule,
  /** JsonView 相关 API */
  createJsonView,
  getJsonView,
  addJsonView,
  updateJsonView,
  removeJsonView,
  /** TableView 相关 API */
  createTableView,
  getTableView,
  addTableView,
  updateTableView,
  removeTableView,
  /** NetworkView 相关 API */
  createNetworkView,
  getNetworkView,
  addNetworkView,
  updateNetworkView,
  removeNetworkView,
  /** ApiView 相关 API */
  createApiView,
  getApiView,
  addApiView,
  updateApiView,
  removeApiView,
  getGroupsAllKeys,
  addRuleByGroup,
  getRuleByGroup,
  removeGroupRule,
  addJsonViewByGroup,
  getJsonViewByGroup,
  removeGroupJsonView,
  setBridgeInfo,
  getBridgeInfo,
  /** 自定义 UI 插件相关 API */
  registerUIManifest,
  getUIManifest,
  scope,
  getCurrentPageId,
  createPanelView,
  addPanelView,
  updatePanelView,
  removePanelView,
  createOverlay,
  showOverlay,
  hideOverlay,
  closeOverlay,
  getPageOverlays,
  releasePageOverlays,
  version
};

export default {
  ENV_TYPE,
  DEFAULT_GROUP,
  getEnv,
  silent,
  isSilent,
  use,
  init,
  createCache,
  event,
  store,
  util,
  textEncoder,
  createBadge,
  getBadge,
  addBadge,
  removeBadge,
  hasLauncherDot,
  showLauncherDot,
  hideLauncherDot,
  getLauncherDotGroups,
  readLauncherDotGroup,
  LAUNCHER_DOT_UPDATE,
  createFormRule,
  getFormRule,
  addFormRule,
  removeFormRule,
  createJsonView,
  getJsonView,
  addJsonView,
  updateJsonView,
  removeJsonView,
  createTableView,
  getTableView,
  addTableView,
  updateTableView,
  removeTableView,
  createNetworkView,
  getNetworkView,
  addNetworkView,
  updateNetworkView,
  removeNetworkView,
  createApiView,
  getApiView,
  addApiView,
  updateApiView,
  removeApiView,
  getGroupsAllKeys,
  addRuleByGroup,
  getRuleByGroup,
  removeGroupRule,
  addJsonViewByGroup,
  getJsonViewByGroup,
  removeGroupJsonView,
  setBridgeInfo,
  getBridgeInfo,
  registerUIManifest,
  getUIManifest,
  scope,
  getCurrentPageId,
  createPanelView,
  addPanelView,
  updatePanelView,
  removePanelView,
  createOverlay,
  showOverlay,
  hideOverlay,
  closeOverlay,
  getPageOverlays,
  releasePageOverlays,
  version
};

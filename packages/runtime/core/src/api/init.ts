import {
  use
} from './use';
import ErrorPlugin from '@we-debug/plugin-error';
import RouterPlugin from '@we-debug/plugin-router';
import LauncherPlugin from '@we-debug/plugin-launcher';
import networkPlugin from '@we-debug/plugin-network';
import apiPlugin from '@we-debug/plugin-api';
import uiCheckPlugin from '@we-debug/plugin-ui-check/plugin';
import AppdataPlugin from '@we-debug/plugin-appdata';
import StoragePlugin from '@we-debug/plugin-storage';
import merge from 'deepmerge';
import {
  IWedebugInitOption
} from '../types';
import { takeoverBoot } from './boot';

/**
 * 初始化方法
 * 
 * @param {*} options
 */
export function init(this: any, options?: IWedebugInitOption) {
  const opt = merge(
    {
      launcher: true,
      plugin: {
        network: true,
        api: true,
        error: true,
        router: true,
        uiCheck: true,
        appData: true,
        storage: true,
      }
    },
    options || {}
  );

  if (opt.launcher) use.call(this, LauncherPlugin, opt.launcher || {});
  const appData = opt.plugin.appData;
  if (appData) use.call(this, AppdataPlugin, typeof appData === 'object' ? appData : {});
  if (opt.plugin.storage) use.call(this, StoragePlugin, opt.plugin.storage || {});
  if (opt.plugin.network) use.call(this, networkPlugin, opt.plugin.network || {});
  if (opt.plugin.api) use.call(this, apiPlugin, opt.plugin.api || {});
  if (opt.plugin.error) use.call(this, ErrorPlugin, opt.plugin.error || {});
  if (opt.plugin.router) use.call(this, RouterPlugin, opt.plugin.router || {});
  if (opt.plugin.uiCheck) use.call(this, uiCheckPlugin, opt.plugin.uiCheck || {});

  takeoverBoot();
  return this;
}

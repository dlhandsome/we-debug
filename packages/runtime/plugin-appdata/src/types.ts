import { IAppDataInitOption, IPluginInstance } from '@we-debug/core';

export * from '@we-debug/core';

export interface IPlugin extends IPluginInstance {
  installed?: boolean;
}

export type IPluginInitOption = IAppDataInitOption;
export type IPluginInitOptions = IPluginInitOption;

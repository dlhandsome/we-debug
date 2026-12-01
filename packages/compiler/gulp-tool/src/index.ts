import lead from 'lead';
import through from 'through2';
import PluginError from 'plugin-error';
import { Injector, ICompilerOption, IFile } from '@we-debug/compiler-core';
import { PLUGIN_NAME } from './constants';

let injector: Injector | null = null;

function getInjector(options: ICompilerOption, file: IFile) {
  if (!injector) {
    const instance = new Injector(options);
    instance.init(file);
    injector = instance;
  }
  return injector;
}

function mpGlobalComp(options: ICompilerOption = {}) {
  const stream = through.obj(function (file: any, _encoding: any, callback: any) {
    try {
      const instance = getInjector(options, file as IFile);
      if (file.isNull() || file.isDirectory()) return callback(null, file);
      instance.transform(file as IFile);
    } catch (e) {
      return callback(new PluginError(PLUGIN_NAME, e instanceof Error ? e.message : String(e)));
    }
    callback(null, file);
  });

  return lead(stream);
}

module.exports = mpGlobalComp;

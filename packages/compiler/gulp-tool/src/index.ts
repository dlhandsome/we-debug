import fs from 'fs';
import path from 'path';
import lead from 'lead';
import through from 'through2';
import Vinyl from 'vinyl';
import PluginError from 'plugin-error';
import { Injector, ICompilerOption, IFile } from '@we-debug/compiler-core';
import { PLUGIN_NAME } from './constants';

let initializedInjector: Injector | null = null;

function getInjector(options: ICompilerOption, file: IFile) {
  if (!initializedInjector) {
    const instance = new Injector(options);
    instance.init(file);
    initializedInjector = instance;
    return instance;
  }
  const instance = new Injector(options);
  instance.adoptInitState(initializedInjector);
  return instance;
}

function mpGlobalComp(options: ICompilerOption = {}) {
  // 只推送本流处理过的扩展名，保证 UI 文件经过与业务文件相同的后续处理
  const seenExtnames: { [extname: string]: true } = {};
  let streamInjector: Injector | null = null;

  const stream = through.obj(
    function (file: any, _encoding: any, callback: any) {
      try {
        const instance = streamInjector || (streamInjector = getInjector(options, file as IFile));
        if (file.isNull() || file.isDirectory()) return callback(null, file);
        seenExtnames[file.extname] = true;
        instance.transform(file as IFile);
      } catch (e) {
        return callback(new PluginError(PLUGIN_NAME, e instanceof Error ? e.message : String(e)));
      }
      callback(null, file);
    },
    function (this: any, callback: any) {
      if (!streamInjector) return callback();
      try {
        streamInjector.warnings.forEach(w => console.warn(`[${PLUGIN_NAME}] ${w}`));
        const base = streamInjector.options.baseDir;
        streamInjector.getOutputFiles().forEach(f => {
          if (!seenExtnames[path.extname(f.relative)]) return;
          this.push(
            new Vinyl({
              cwd: process.cwd(),
              base,
              path: path.join(base, f.relative),
              contents: f.contents || fs.readFileSync(f.sourcePath as string)
            })
          );
        });
      } catch (e) {
        return callback(new PluginError(PLUGIN_NAME, e instanceof Error ? e.message : String(e)));
      }
      callback();
    }
  );

  return lead(stream);
}

module.exports = mpGlobalComp;

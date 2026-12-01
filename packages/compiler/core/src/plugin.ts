import path from 'path';
import { createRequire } from 'module';
import {
  IRegistration,
  ICompilerPluginOption,
  IPlugin,
  ICompilerPluginPackageOption,
  IFile,
  Lifecycle,
  Meta
} from './types';
import { PLUGIN_NAME } from './constants';

export class PluginHost implements IPlugin {
  /** 子插件生命周期 */
  lifecycles: IRegistration[] = [];
  /** 插件元信息 */
  meta: Meta = {
    pages: []
  };

  getLifecycles() {
    return this.lifecycles;
  }

  register(options: IRegistration) {
    this.lifecycles.push(options);
  }

  execLifecycle(lifetime: Lifecycle, file: IFile) {
    this.lifecycles.forEach(i => {
      const lifecycle = i[lifetime];
      if (typeof lifecycle === 'function') {
        lifecycle.call(this, file);
      }
    });
  }

  loadPlugin(pkg: ICompilerPluginPackageOption) {
    if (typeof pkg === 'function') {
      return pkg;
    }
    // 从项目目录解析插件，而不是从本包所在目录
    const mod = createRequire(path.join(this.meta.projectDir || process.cwd(), 'noop.js'))(pkg);
    return typeof mod === 'function' ? mod : mod.default;
  }

  initPlugin(packages: ICompilerPluginOption[], meta: Meta) {
    this.meta = meta;

    packages.forEach(p => {
      try {
        const fn = this.loadPlugin(p.package);
        fn.call(this, this, p.options || {});
      } catch (e) {
        throw new Error(`[${PLUGIN_NAME}] load package ${p.package} error: ${e}`);
      }
    });
  }
}

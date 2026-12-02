import { FilterOption, IAnyObject, ICompilerOption } from '@we-debug/compiler-core';

export interface IInjectOption<T extends IAnyObject = IAnyObject> extends Omit<ICompilerOption<T>, 'npmDirname'> {
  /** 输出目录，不传则原地修改 baseDir */
  outDir?: string;
  /** 不处理也不拷贝的文件，string 为路径包含匹配，function 返回 true 表示排除 */
  exclude?: FilterOption | FilterOption[];
  /** 原地模式下，即使检测到已注入也强制再次注入 */
  force?: boolean;
  /** 关闭日志输出 */
  silent?: boolean;
}

export interface IInjectResult {
  /** 原地模式下检测到已注入而跳过 */
  skipped: boolean;
  /** 注入了 wxml 的页面（相对 baseDir） */
  injectedPages: string[];
  /** 是否注册了全局组件 */
  injectedAppJson: boolean;
  /** 是否注入了入口文件 */
  injectedAppScript: boolean;
  /** 写入的文件数 */
  writtenFiles: number;
  /** 分包模式下的提示，例如主包仍引用了 @we-debug/* */
  warnings: string[];
}

export interface IAnyObject {
  [key: string]: any;
}

export namespace WechatMiniprogram {
  export type AppJsonSubpage = {
    root: string;
    pages: string[];
  };
  export type AppJsonSubpages = AppJsonSubpage[];

  export interface IAppJson {
    pages: string[];
    subpackages?: AppJsonSubpages;
    subPackages?: AppJsonSubpages;
  }
}

/** 与 vinyl 保持一致的文件对象，保证 gulp-tool 插件可以直接复用 */
export interface IFile {
  cwd: string;
  base: string;
  path: string;
  contents: Buffer | null;
  readonly relative: string;
  readonly dirname: string;
  readonly basename: string;
  readonly stem: string;
  readonly extname: string;
  isNull(): boolean;
  isBuffer(): boolean;
  isDirectory(): boolean;
}

export type ProcessDefine = (file: IFile, encoding?: string) => IFile | void;

export interface IRegistration {
  // 插件名称
  pluginName: string;
  // tool 初始化前执行
  beforeInit?: ProcessDefine;
  // tool 初始化时执行
  onInit?: ProcessDefine;
  // 检测到项目 wxml 文件后立即执行
  wxml?: ProcessDefine;
  // 插入 we-debug 片段之前执行
  beforeInsertWxml?: ProcessDefine;
  // 插入 we-debug 片段之后执行
  afterInsertWxml?: ProcessDefine;
  // 检测到项目 json 文件后立即执行
  json?: ProcessDefine;
  // 检测到项目 js 文件后立即执行
  script?: ProcessDefine;
  // app.js 插入 we-debug import 片段前执行
  beforeInsertScript?: ProcessDefine;
  // app.js 插入 we-debug import 片段后执行
  afterInsertScript?: ProcessDefine;
}

export type Lifecycle = Exclude<keyof IRegistration, 'pluginName'>;

export type FilterOption = string | Function | RegExp;

export type Meta<T extends IAnyObject = IAnyObject> = ICompilerOption<T> & { pages: string[] };

export interface IPlugin<T extends IAnyObject = IAnyObject> {
  /** 插件生命周期钩子声明 */
  lifecycles: IRegistration[];
  /** 插件元信息 */
  meta: Meta<T>;
  /** 注册插件 */
  register(options: IRegistration): void;
  /** 获取插件生命周期钩子声明 */
  getLifecycles(): IRegistration[];
  /** 执行插件生命周期钩子声明 */
  execLifecycle(lifetime: Lifecycle, file: IFile): void;
}

export type ICompilerPluginPackage<T extends IAnyObject = IAnyObject> = (register: IPlugin, options: T) => void;

export type ICompilerPluginPackageOption<T extends IAnyObject = IAnyObject> = string | ICompilerPluginPackage<T>;

export interface ICompilerPluginOption<T extends IAnyObject = IAnyObject> {
  package: ICompilerPluginPackageOption<T>;
  options?: T;
}

/** 与 @we-debug/gulp-tool 一致的注入配置 */
export interface ICompilerOption<T extends IAnyObject = IAnyObject> {
  baseDir?: string;
  wxml?: string | ((props: { useCustomMask: boolean }) => string);
  filter?: FilterOption | FilterOption[];
  compName?: string;
  compPath?: string;
  entryFile?: string;
  plugins?: ICompilerPluginOption<T>[];
}

export interface IInjectOption<T extends IAnyObject = IAnyObject> extends ICompilerOption<T> {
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
}

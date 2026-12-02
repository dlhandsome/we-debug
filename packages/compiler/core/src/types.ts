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

export interface ISubpackageOption {
  /** 分包根目录，默认 we-debug-pkg */
  root?: string;
  /** 启动桩缓存的早期事件条数上限，默认 200 */
  bufferSize?: number;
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
  /** 显式指定 UI 插件包名，指定后不再自动发现 */
  uiPlugins?: string[];
  /** 是否从项目 package.json 的依赖中自动发现 UI 插件，默认 true */
  autoDiscoverUIPlugins?: boolean;
  /** UI 插件产物的 npm 输出目录，默认 miniprogram_npm */
  npmDirname?: string;
  /** package.json 与 node_modules 所在目录，默认 process.cwd() */
  projectDir?: string;
  /** 把 we-debug 放进分包并异步加载，主包只保留启动桩 */
  subpackage?: boolean | ISubpackageOption;
}

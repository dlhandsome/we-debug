export interface IAnyObject {
  [x: string]: any;
}

export type IEventFn = (...args: any[]) => any;

export interface IEventFns {
  [x: string]: IEventFn[] | null;
};

export interface IEventObjKey {
  event: string;
  fn: IEventFn;
}

export type singleEventKey = string | IEventObjKey;

export type IEventKey = singleEventKey | singleEventKey[];

export interface IBaseModel {
  id: number;
}

export interface IFormRuleState {
  /** 操作名称 */
  name?: string;
  /** 控件是否禁用 */
  disabled?: boolean;
  /** switch 控件状态 */
  checked?: boolean;
}

export interface IBaseModelHandler {
  bindTap?: (state: IFormRuleState) => any;
  bindChange?: (state: IFormRuleState) => any;
}

/**
 * Base Model 构造器参数
 */
export interface IBaseManageConstructorOption extends IBaseModel {
  handler: IBaseModelHandler;
}

/**
 * 组件定位
 */
export interface IPosition {
  /** 对应绝对定位 left 属性 */
  left?: number;
  /** 对应绝对定位 top 属性 */
  top?: number;
  /** 对应绝对定位 right 属性 */
  right?: number;
  /** 对应绝对定位 bottom 属性 */
  bottom?: number
}

/**
 * badge model 构造器属性
 */
export interface IBadgeManageConstructorOption extends IBaseManageConstructorOption {
  /** 胶囊左边的内容 */
  key?: string;
  /** 胶囊右边的内容 */
  value?: string | number;
  /** 胶囊的颜色类型 */
  color?: string;
  /** 是否展示 */
  show?: boolean;
  /** 是否允许组件拖拽 */
  draggable?: boolean;
  /** 组件定位坐标 */
  position?: IPosition;
  /** 组件样式内容 */
  styles?: string;
  /** 是否只展示文字 */
  textOnly?: boolean;
  /** 展示形态：default 为胶囊，launcher 为可吸边的悬浮球 */
  type?: 'default' | 'launcher';
}

/** 悬浮球红点设置项 */
export interface ILauncherDotOption {
  /** 工具所在分组：打开面板时自动切到该分组，切到该分组后红点熄灭 */
  group?: string;
}

/** 规则表单类型 */
export type FormRuleType = 'button' | 'arrow' | 'switch';

/**
 * 规则表单 FormRule 构造器属性
 */
export interface IFormRuleManageConstructorOption extends IBaseManageConstructorOption {
  /** 功能标题 */
  title?: string;
  /** 功能描述 */
  desc?: string;
  /** 功能其他信息 */
  meta?: string | number;
  /** 表单控件类型 */
  type?: FormRuleType;
  /** 表单状态值 */
  state?: IFormRuleState;
}

export interface IJsonViewManagerConstructorOption extends IBaseManageConstructorOption {
  /** json 数据 */
  data?: IAnyObject;
  /** 是否允许编辑 */
  editable?: boolean;
  /** 默认展开层级 */
  expandLevel?: number;
}

export interface ITableViewManagerConstructorOption extends IBaseManageConstructorOption {
  /** json 数据 */
  data?: IAnyObject;
}

/**
 * NetworkView 与插件之间的交互接口
 */
export interface INetworkViewHandler extends IBaseModelHandler {
  /** 获取当前请求记录 */
  getRecords?: () => IAnyObject[];
  /** 清空请求记录 */
  bindClear?: () => any;
  /** 开始/暂停录制 */
  bindRecordChange?: (recording: boolean) => any;
  /** 切换页面时是否保留日志 */
  bindPreserveLogChange?: (preserveLog: boolean) => any;
  /** 获取录制状态 */
  getState?: () => { recording: boolean; preserveLog: boolean };
}

export interface INetworkViewManagerConstructorOption extends IBaseManageConstructorOption {
  handler: INetworkViewHandler;
}

export type INetworkViewGroup = IGroupOption;

/**
 * 新增 NetworkView 函数参数
 */
export interface IAddNetworkViewOption {
  /** 视图会展示在调试面板对应类目中 */
  group?: INetworkViewGroup;
}

/**
 * ApiView 与插件之间的交互接口
 */
export interface IApiViewHandler extends IBaseModelHandler {
  /** 获取当前 API 调用记录 */
  getRecords?: () => IAnyObject[];
  /** 清空调用记录 */
  bindClear?: () => any;
  /** 开始/暂停录制 */
  bindRecordChange?: (recording: boolean) => any;
  /** 切换页面时是否保留日志 */
  bindPreserveLogChange?: (preserveLog: boolean) => any;
  /** 获取录制状态 */
  getState?: () => { recording: boolean; preserveLog: boolean };
}

export interface IApiViewManagerConstructorOption extends IBaseManageConstructorOption {
  handler: IApiViewHandler;
}

export type IApiViewGroup = IGroupOption;

/**
 * 新增 ApiView 函数参数
 */
export interface IAddApiViewOption {
  /** 视图会展示在调试面板对应类目中 */
  group?: IApiViewGroup;
}

/**
 * 功能分组排序函数类型
 */
export type compareFn = (a: string, b: string) => number;

/**
 * wx api key 类型
 */
export type WxKey = keyof WechatMiniprogram.Wx;

/**
 * 桥接函数
 */
export type GetBridgeInfoFunc =  ((key: string, callback: (...args: any[]) => any) => void) & { hasEventBind?: boolean; };

export type IGroupOption = {
  name: string;
  private?: boolean;
}

export type IFormRuleGroup = IGroupOption | string | string[];

/**
 * 新增表单规则函数参数
 */
export interface IAddFormRuleOption {
   /** 规则会展示在调试面板对应类目中 */
  group?: IFormRuleGroup;
}

export type IJsonViewGroup = IGroupOption;

/**
 * 新增 JsonView 函数参数
 */
export interface IAddJsonViewOption {
  /** 规则会展示在调试面板对应类目中 */
 group?: IJsonViewGroup;
}

export type ITableViewGroup = IGroupOption;

/**
 * 新增 JsonView 函数参数
 */
export interface IAddTableViewOption {
  /** 规则会展示在调试面板对应类目中 */
 group?: ITableViewGroup;
}

export interface IAppDataInitOption extends IAnyObject {
  editable?: boolean;
  expandLevel?: number;
  /** 读取当前页上不参与 WXML 渲染的可变数据对象。 */
  getLogicData?: (page: WechatMiniprogram.Page.Instance<any, any>) => IAnyObject | undefined;
}

/**
 * we-debug init 参数
 */
export interface IWedebugInitOption {
  /** debug 启动按钮属性配置 */
  launcher?: IAnyObject;
  /** 内置功能插件配置 */
  plugin?: {
    /** 调试抓包属性配置 */
    network?: IAnyObject;
    /** wx API 抓包属性配置 */
    api?: IAnyObject;
    /** jsError日志属性配置 */
    error?: IAnyObject;
    /** 路由插件配置 */
    router?: IAnyObject;
    /** 视觉搞对比属性配置 */
    uiCheck?: IAnyObject;
    /** AppData配置 */
    appData?: boolean | IAppDataInitOption;
    /** Storage配置 */
    storage?: IAnyObject;
  }
}

/**
 * we-debug 插件方法声明
 */
export interface IPluginInstance<T extends IAnyObject = IAnyObject> {
  install (weDebug: T, ...args: any[]): void;
}

/** 编译工具生成的 UI 插件清单 */
export interface IUIManifest {
  npmDirname: string;
  packages: {
    [pkg: string]: {
      components: { [name: string]: string };
      pages: string[];
    };
  };
}

export interface IPanelViewConstructorOption {
  key: string;
  componentId: string;
  title: string;
  props?: IAnyObject;
}

export interface IAddPanelViewOption {
  group?: IGroupOption;
}

export interface IUpdatePanelViewOption {
  title?: string;
  props?: IAnyObject;
}

export interface IOverlayConstructorOption {
  key: string;
  componentId: string;
  props?: IAnyObject;
}

export interface IScopePanelOption {
  component: string;
  title: string;
  props?: IAnyObject;
}

export interface IScopeOverlayOption {
  component: string;
  props?: IAnyObject;
}

export interface IScopeNavigateOption {
  events?: IAnyObject;
}

export interface IPageOverlay {
  overlayId: number;
  componentId: string;
  props: IAnyObject;
}

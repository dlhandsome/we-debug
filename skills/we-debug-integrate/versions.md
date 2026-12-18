# 依赖版本检测与升级

接入、改配置或排查问题前，先确认业务项目里 we-debug 相关依赖的版本满足要用到的功能；低于要求时先建议升级，不要用旧版本硬凑新功能。

## 功能与最低版本

`@we-debug/*` 由 lerna 统一版本号发布，但每次只发布有改动的包，所以同一批包的补丁号可能不同（如 `@we-debug/cli@0.51.0` 与 `@we-debug/miniprogram@0.51.1` 属于同一批）。比较时以**实际安装版本**为准，同时要求运行时包与注入工具处于同一个 minor 版本。

| 功能 | 涉及的包 | 最低版本 |
| - | - | - |
| AppData 开板后异步加载、JSON 树分页追加、可选 `plugin.appData.getLogicData` | `@we-debug/miniprogram`（含 `@we-debug/core`、`@we-debug/plugin-appdata`） | 0.55.2 |
| 自定义请求上报（`wx.__weDebugReportNetwork__`，Network 按 `source` 筛选） | `@we-debug/miniprogram`（含 `@we-debug/core`）；分包模式还需 `@we-debug/cli` 或 `@we-debug/gulp-tool` | 0.54.0 |
| 分包模式下面板先于 `init` 挂载时，默认分组尚未创建也不报错 | `@we-debug/miniprogram` | 0.53.1 |
| 分包模式补发页面生命周期（`wx.onAppShow` / `wx.onAppRoute` / `wx.onAfterPageLoad`，与网络事件按时间线交错） | `@we-debug/cli` 或 `@we-debug/gulp-tool`、`@we-debug/miniprogram`（含 `@we-debug/core`） | 0.53.0 |
| 分包模式的网络拦截只由启动桩持有，避免与提前包装 `wx.request` 的库分配出重复请求 id | `@we-debug/core`（随 `@we-debug/miniprogram` 安装） | 0.52.1 |
| 分包模式（`subpackage`、`--subpackage`、启动阶段网络请求与 `boot:error` 补记） | `@we-debug/cli` 或 `@we-debug/gulp-tool`、`@we-debug/miniprogram`（含 `@we-debug/core`） | 0.52.0 |
| `@we-debug/cli` 注入工具、编译期插件钩子（cli 与 gulp-tool 共用 `@we-debug/compiler-core`） | `@we-debug/cli` / `@we-debug/gulp-tool` | 0.51.0 |
| 自定义 UI 插件（`wedebug` 字段、`weDebug.scope`、`uiBehavior`、面板 / 浮层 / 插件页面） | 注入工具 + `@we-debug/miniprogram` | 0.51.0 |
| 悬浮球入口与红点（`showLauncherDot` 等）、响应式调试面板 | `@we-debug/miniprogram` | 0.51.0 |
| gulp 等 npm 提取器能正确带上 UI 插件宿主的默认空组件 | `@we-debug/miniprogram` | 0.51.1 |
| Chrome 风格 Network 面板、wx API 面板 | `@we-debug/miniprogram` | 0.50.0 |
| `createTableView` | `@we-debug/miniprogram` | 0.45.0 |
| `createJsonView` | `@we-debug/miniprogram` | 0.41.0 |

宿主环境要求：

| 项 | 要求 | 查看方式 |
| - | - | - |
| Node.js（运行注入工具） | ≥ 14.14.0 | `node -v` |
| 小程序基础库（仅分包模式） | ≥ 2.11.2 | `project.config.json` / `project.private.config.json` 的 `libVersion`，以及小程序后台设置的最低基础库版本 |

## 检测步骤

在业务项目根目录（`package.json` 所在处）执行：

```bash
# 1. package.json 中声明的版本范围
node -e "const p=require('./package.json');const d={...p.dependencies,...p.devDependencies};Object.keys(d).filter(n=>n.startsWith('@we-debug/')).forEach(n=>console.log(n, d[n]))"

# 2. 实际安装的版本（以此为准）
node -e "const fs=require('fs');const dir='node_modules/@we-debug';fs.existsSync(dir)&&fs.readdirSync(dir).forEach(n=>{try{console.log('@we-debug/'+n, require('./'+dir+'/'+n+'/package.json').version)}catch(e){}})"

# 3. registry 上的最新版本（沿用项目自己的 npm registry 配置）
npm view @we-debug/miniprogram version
npm view @we-debug/cli version

# 4. Node 版本
node -v
```

判断规则：

1. **已安装版本低于所需功能的最低版本**：建议升级，说明是哪个功能需要哪个版本。
2. **声明的范围满足、但安装版本偏低**（锁文件或缓存未更新）：建议重新安装，而不是改代码适配。
3. **运行时包与注入工具的 minor 版本不一致**（如 `@we-debug/miniprogram@0.51.x` 搭配 `@we-debug/cli@0.50.x`）：建议对齐到同一 minor。
4. **registry 最新版本仍低于所需版本**：说明该功能尚未发布，告知用户，不要继续按该功能接入。
5. **UI 插件包**：检查其 `peerDependencies['@we-debug/miniprogram']` 是否与已安装版本匹配。
6. **Node 或基础库不满足**：先提示升级环境；基础库低于 2.11.2 时不能使用分包模式。

## 升级

保持依赖原来所在的分组（`dependencies` / `devDependencies`），一次把相关包升到同一 minor。`<版本>` 取“所需功能的最低版本”与 registry 最新版本中较新的那个：

```bash
# 运行时（分包模式下放在 devDependencies，见 SKILL.md）
npm i @we-debug/miniprogram@^<版本> -S
# 注入工具
npm i @we-debug/cli@^<版本> -D        # gulp 项目改为 @we-debug/gulp-tool
# 项目里直接依赖的其他 @we-debug/* 插件同样升到 ^<版本>
```

升级后：

1. 开发者工具重新“构建 npm”（或重跑项目自己的 npm 处理），避免 `miniprogram_npm` 里留着旧版本。
2. 重新执行注入（原地模式加 `--force`），再按 SKILL.md 的“验证”一节检查。
3. 跨 minor 升级时阅读仓库 `CHANGELOG.md` 中对应版本的变更。

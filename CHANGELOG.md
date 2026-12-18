# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [0.55.2](https://github.com/dlhandsome/we-debug/compare/v0.55.1...v0.55.2) (2026-12-18)


### Bug Fixes

* **miniprogram:** 对齐 JSON 树字段并显示数组下标 ([e14313e](https://github.com/dlhandsome/we-debug/commit/e14313e4631f57467111aff2bbd2e497b3f95d7e))


### Performance Improvements

* **appdata:** 开板后异步加载大数据 ([f0a4234](https://github.com/dlhandsome/we-debug/commit/f0a4234af32ddcd073e8d950eff78a7acd62dd29))





## [0.55.1](https://github.com/dlhandsome/we-debug/compare/v0.55.0...v0.55.1) (2026-12-18)


### Bug Fixes

* **miniprogram:** 保留 AppData 新增字段后的展开状态 ([ec5ba72](https://github.com/dlhandsome/we-debug/commit/ec5ba729dbe7e99c112a3f8f1659afb8f2902245))


### Features

* **miniprogram:** refactor JsonView to align with DevTools tree style ([31d8067](https://github.com/dlhandsome/we-debug/commit/31d80670967c3287c1bca9a29243ace8500afdee))





# [0.55.0](https://github.com/dlhandsome/we-debug/compare/v0.54.0...v0.55.0) (2026-12-18)


### Features

* **miniprogram:** 让 TableView 对齐 Network 面板，并补齐示例演示数据 ([f8ee1a4](https://github.com/dlhandsome/we-debug/commit/f8ee1a4e7245c112a8403c4c7cd4e7dfa90e148a))





# [0.54.0](https://github.com/dlhandsome/we-debug/compare/v0.53.1...v0.54.0) (2026-12-08)


### Bug Fixes

* **core:** 启动事件回放单条失败不影响后续事件 ([198f1a3](https://github.com/dlhandsome/we-debug/commit/198f1a3e859bf71388835426515621dd64060862))
* **miniprogram:** 来源去重不受对象原型属性影响 ([570dd6d](https://github.com/dlhandsome/we-debug/commit/570dd6d7c618ebc24139f5a89b7bcd1d6f17366a))
* **miniprogram:** 空来源 key 的列表与详情分类一致 ([6549738](https://github.com/dlhandsome/we-debug/commit/6549738de15d1ccf05e9129805791d1d44703e0a))
* **network:** 上报入口不可枚举并忽略无效 payload ([f4522e9](https://github.com/dlhandsome/we-debug/commit/f4522e9b174dcf2e58b565a6b0986394ca07958a))
* **network:** 无来源请求的记录不增加 source 字段 ([86e4bd6](https://github.com/dlhandsome/we-debug/commit/86e4bd6435f9061d3f80e9ae73b85f40bdc92ab6))


### Features

* **compiler-core:** 启动桩提供自定义网络请求上报入口 ([707c102](https://github.com/dlhandsome/we-debug/commit/707c102baa48ef99e203263c3e4a61f5c3fff2b2))
* **miniprogram:** Network 面板按请求来源筛选与展示 ([5d50584](https://github.com/dlhandsome/we-debug/commit/5d50584e9b1d54ab2b17ed95dcecd4b5b3e8a7b7))
* **network:** 支持上报自定义来源的网络请求 ([5194f54](https://github.com/dlhandsome/we-debug/commit/5194f5488cadacd0a694e5cf06fa5e24973c3a18))





## [0.53.1](https://github.com/dlhandsome/we-debug/compare/v0.53.0...v0.53.1) (2026-12-04)


### Bug Fixes

* **miniprogram:** tolerate missing default group before init in subpackage mode ([9868e10](https://github.com/dlhandsome/we-debug/commit/9868e1009ea202d48f65ca0c52487eaaddde53e9))





# [0.53.0](https://github.com/dlhandsome/we-debug/compare/v0.52.1...v0.53.0) (2026-12-02)


### Bug Fixes

* **compiler:** deliver each replayed lifecycle event to a listener once ([1524901](https://github.com/dlhandsome/we-debug/commit/1524901832157616801a04eed9092baded3dfca8))
* **compiler:** isolate lifecycle wrapping errors ([cdcc189](https://github.com/dlhandsome/we-debug/commit/cdcc189bfc567a4d87daf40675c6fbc2b1ea5bb7))
* **core:** keep loading when boot stub capture throws ([49a02aa](https://github.com/dlhandsome/we-debug/commit/49a02aaf4fd57f34d7332737e15cf61512d8613f))


### Features

* **compiler:** record and replay page lifecycle events in subpackage stub ([c0a96bc](https://github.com/dlhandsome/we-debug/commit/c0a96bc9566916995eba1a006e833e59ac4e4c54))
* **core:** capture plugin lifecycle listeners and replay them on boot takeover ([278f44c](https://github.com/dlhandsome/we-debug/commit/278f44c42750c03902d2a617e73886bc6e94546d))





## [0.52.1](https://github.com/dlhandsome/we-debug/compare/v0.52.0...v0.52.1) (2026-12-02)


### Bug Fixes

* **core:** let boot stub own network hooking in subpackage mode ([51d66c4](https://github.com/dlhandsome/we-debug/commit/51d66c43ddbf0ceee6ede45dbcf12d1c9fd83a52))





# [0.52.0](https://github.com/dlhandsome/we-debug/compare/v0.51.1...v0.52.0) (2026-12-02)


### Bug Fixes

* resolve subpackage UI plugin host ([0c73838](https://github.com/dlhandsome/we-debug/commit/0c73838496548038dade71630038e7df09c5c10b))
* **cli:** re-inject subpackage when UI plugins are added ([8d0ac91](https://github.com/dlhandsome/we-debug/commit/8d0ac91600c2bc58b6ecb7c58f40532716aacf07))
* **cli:** transform TypeScript subpackage entries ([9db5e00](https://github.com/dlhandsome/we-debug/commit/9db5e00d2d69100128b4409d53bb4da0883720b8))
* **compiler:** relocate copied npm dependencies ([b45f345](https://github.com/dlhandsome/we-debug/commit/b45f345c2b8a1e0ca0a984616dd57ce7147f8e19))
* **compiler:** relocate gulp compiled entries ([52cc367](https://github.com/dlhandsome/we-debug/commit/52cc36716b02ffe85dfc50da31816d555bab965f))
* **compiler:** retain async subpackage modules ([85c500e](https://github.com/dlhandsome/we-debug/commit/85c500e14e06ae3ccaa5d6a0cc90b32f23574847))
* **compiler-core:** avoid duplicate index.js when generating npm main shim ([893df19](https://github.com/dlhandsome/we-debug/commit/893df19a5e15a9cacef0603d244ae81168ce93f8))
* **compiler-core:** make isInside path-normalized ([11c4613](https://github.com/dlhandsome/we-debug/commit/11c4613cf5ca338bf7493a76a193be8529bc3b19))
* **compiler-core:** validate subpackage root ([b685d0f](https://github.com/dlhandsome/we-debug/commit/b685d0f2a419fec8c31c156fa08570b60be2caab))
* **core:** detect subpackage root conflicts early ([d554694](https://github.com/dlhandsome/we-debug/commit/d554694cf618a7da9d8b40e59194013998d3d4c3))
* **core:** escape boot stub paths ([aed51b8](https://github.com/dlhandsome/we-debug/commit/aed51b8775ce4e4784db95f3993e0476fd0a6ea0))
* **core:** preflight mixed injection modes ([0d3c6ee](https://github.com/dlhandsome/we-debug/commit/0d3c6eeabbedd7dcf33e0f0118e4d5c0ca8a739c))
* **core:** reject mixed injection modes ([36f8510](https://github.com/dlhandsome/we-debug/commit/36f8510b6bffc9a4a2abe6a309b68b58e2052668))
* **core:** validate subpackage buffer size ([1873422](https://github.com/dlhandsome/we-debug/commit/187342227827065d54d911331f471310683fcaeb))
* **network:** preserve launch request records ([7bf84f0](https://github.com/dlhandsome/we-debug/commit/7bf84f089c3cc18556584d1f920d18776d94f86a))
* **network:** scope launch preservation to boot ([7e448f1](https://github.com/dlhandsome/we-debug/commit/7e448f1ff263f017d4603efdfc5083984c2c8b08))


### Features

* **cli:** support subpackage injection mode ([b2799be](https://github.com/dlhandsome/we-debug/commit/b2799be47f5b3efbb120385d1d72f022cd3c94c4))
* **compiler-core:** collect npm package outputs for subpackage ([28a1aed](https://github.com/dlhandsome/we-debug/commit/28a1aed5c603154f7f30a3b2c94c2377ac706b74))
* **compiler-core:** generate boot stub that buffers early network and error events ([60fed40](https://github.com/dlhandsome/we-debug/commit/60fed408457785be3208c89ccdcbb212a04ba994))
* **compiler-core:** relocate entry directory and rewrite module paths ([7aada14](https://github.com/dlhandsome/we-debug/commit/7aada14151061497de5201da59151d93e0c5fb51))
* **compiler-core:** support subpackage injection mode ([de1226e](https://github.com/dlhandsome/we-debug/commit/de1226ee86becb530760a4c8131244b19bc75bc6))
* **core:** take over boot stub and replay early network and error events ([e4dc85f](https://github.com/dlhandsome/we-debug/commit/e4dc85f9fa32e1e4a3127a374d613b8616037d2f))
* **gulp-tool:** support subpackage injection mode ([e729ed9](https://github.com/dlhandsome/we-debug/commit/e729ed91fa5e40f9dffe6646a757a0f38d5973c3))





## [0.51.1](https://github.com/dlhandsome/we-debug/compare/v0.51.0...v0.51.1) (2026-12-01)


### Bug Fixes

* **miniprogram:** keep arrow rule label in flow so long text wraps before it ([388c053](https://github.com/dlhandsome/we-debug/commit/388c053dccca8bda03fbb8b81755d6f0f7e39afa))
* **miniprogram:** reference host-empty in usingComponents so npm extractors bundle it ([7bb2c70](https://github.com/dlhandsome/we-debug/commit/7bb2c7073f62e90abec3f03fd175295ea7c66a3d))





# [0.51.0](https://github.com/dlhandsome/we-debug/compare/v0.50.0...v0.51.0) (2026-12-01)


### Bug Fixes

* **cli:** reinject newly discovered UI plugins ([740f9f3](https://github.com/dlhandsome/we-debug/commit/740f9f38d2fdd090d6d70726b139906972375d75))
* **compiler-core:** harden UI plugin compilation ([ecad19d](https://github.com/dlhandsome/we-debug/commit/ecad19d4c749eeca69562f67841b9c511700b262))
* **compiler-core:** 增量注入时保证清单顺序并为已有标签补 generic ([08a0eb7](https://github.com/dlhandsome/we-debug/commit/08a0eb79c67a7b0516061328f34d3ffb2e51124e))
* **compiler-core:** 恢复 beforeInit 在插件注册前执行的顺序 ([0c10c90](https://github.com/dlhandsome/we-debug/commit/0c10c90c8441e04d054db953e19dc2d464256f3c))
* **core:** correct custom UI state handling ([749439d](https://github.com/dlhandsome/we-debug/commit/749439ddbf199bdb34f7e25f0e5109038768ba18))
* **core:** 跳转同步异常不 reject、面板重复添加去重 ([f534662](https://github.com/dlhandsome/we-debug/commit/f534662538cf74d6909a691bfcadf9724bdae8f9))
* **example:** 示例以 file 依赖引入 core 的插件包并忽略私有配置 ([2d80175](https://github.com/dlhandsome/we-debug/commit/2d80175cf851cb8deb49dfcf26ad5356596a816a))
* **gulp-tool:** flush 中的异常以 PluginError 报告 ([211db0f](https://github.com/dlhandsome/we-debug/commit/211db0f6b25a5fd94175e34dd6714449ab743f85))
* **gulp-tool:** isolate per-call compiler options ([c92d116](https://github.com/dlhandsome/we-debug/commit/c92d1161ad73082dc4e01ee531d6cb8d9dbb1dee))
* **gulp-tool:** 初始化钩子沿用流中的首个文件 ([8e0fe23](https://github.com/dlhandsome/we-debug/commit/8e0fe2320c392647e7833a4ef1f7634c2b4400d8))
* **miniprogram:** guard unsupported page ids ([b433bd3](https://github.com/dlhandsome/we-debug/commit/b433bd3a6ff32dc13a909ced2bd2df1c6e72e9e5))
* **miniprogram:** 主组件卸载时正确解绑事件监听 ([f7a95ca](https://github.com/dlhandsome/we-debug/commit/f7a95cabc8089867b797b66d2a4e426634178973))
* lerna 发布跳过 granular token 的 whoami 校验 ([2304486](https://github.com/dlhandsome/we-debug/commit/2304486ada029231f6e93b89f7491fe0e5d298c6))
* 固定 npmjs 发布源并兼容 TypeScript 4.9 构建 ([4945622](https://github.com/dlhandsome/we-debug/commit/4945622d3f1bfa392f62191a59c15fa3f688e3b7))


### Features

* **cli:** 新增不依赖 gulp 的 @we-debug/cli 注入工具，并补充自定义 UI 插件设计与计划 ([01a85fb](https://github.com/dlhandsome/we-debug/commit/01a85fb1d6b96d9d607272f4ec0b1ed9b13d1141))
* **cli:** 输出 UI 插件宿主、清单与插件文件 ([667496c](https://github.com/dlhandsome/we-debug/commit/667496c079ea962da5fd79b499c11c32fb799d50))
* **compiler:** let UI plugin panels fill the debug panel body ([a7af2b4](https://github.com/dlhandsome/we-debug/commit/a7af2b43671b0aeaac9674da5e4242a04edfed5a))
* **compiler-core:** 支持 UI 插件发现、宿主与清单生成 ([32bf67b](https://github.com/dlhandsome/we-debug/commit/32bf67be331822eef263f070a6a42a3bec9449a0))
* **core:** 新增自定义 UI 插件运行时 API ([3718755](https://github.com/dlhandsome/we-debug/commit/371875548239361668b3605cb36cd13d94bbb347))
* **example:** add vConsole-style console panel UI plugin ([588721b](https://github.com/dlhandsome/we-debug/commit/588721b699bc2b731b945b67cf15f48d6989cf97))
* **gulp-tool:** 推送 UI 插件宿主、清单与插件文件 ([151dd23](https://github.com/dlhandsome/we-debug/commit/151dd233d48bc1c78e4a45188614b028f8be5531))
* **miniprogram:** responsive debug panel and floating launcher ([eb08b8c](https://github.com/dlhandsome/we-debug/commit/eb08b8c6b09faab4ad2cb4aa25ae0141c347c912))
* **miniprogram:** 新增插件宿主抽象节点与 UI Behavior ([461b3db](https://github.com/dlhandsome/we-debug/commit/461b3dbb49b06423e9a285500b38d8658cb23ba1))





# [0.50.0](https://github.com/dlhandsome/we-debug/compare/v0.49.2...v0.50.0) (2026-11-27)


### Features

* **api:** 新增 wx API 抓包面板 ([da85c30](https://github.com/dlhandsome/we-debug/commit/da85c30bbdd5d40b314b74d64dd22f1137157304))
* **network:** 新增 Chrome 风格的 Network 抓包面板 ([5e69881](https://github.com/dlhandsome/we-debug/commit/5e69881c74e24f5605fd5ef996f7b66f139d43bb))





## [0.49.2](https://github.com/dlhandsome/we-debug/compare/v0.49.1...v0.49.2) (2025-11-12)

**Note:** Version bump only for package we-debug





## [0.49.1](https://github.com/dlhandsome/we-debug/compare/v0.49.0...v0.49.1) (2025-10-31)

**Note:** Version bump only for package we-debug





# [0.49.0](https://github.com/dlhandsome/we-debug/compare/v0.48.0...v0.49.0) (2025-10-31)


### Features

* 添加文本编码器功能并更新相关引用 ([62c2267](https://github.com/dlhandsome/we-debug/commit/62c2267fa6bbe020a334d74f88b9e684516cba9c))





# [0.48.0](https://github.com/dlhandsome/we-debug/compare/v0.47.4...v0.48.0) (2025-10-31)


### Features

* 添加网络请求 API 处理逻辑 ([6c7e0c2](https://github.com/dlhandsome/we-debug/commit/6c7e0c2056ddbef155df0b71cc37023ed290db45))





## [0.47.4](https://github.com/dlhandsome/we-debug/compare/v0.47.3...v0.47.4) (2025-07-09)


### Bug Fixes

* 默认使用自定义 mask ([c547992](https://github.com/dlhandsome/we-debug/commit/c547992e166c4819fa7a2507175e345634b7145f))





## [0.47.3](https://github.com/dlhandsome/we-debug/compare/v0.47.2...v0.47.3) (2025-07-09)


### Bug Fixes

* 默认使用自定义 mask ([5898851](https://github.com/dlhandsome/we-debug/commit/5898851680293b052e91e5fe0c8659406dcfa4a9))





## [0.47.2](https://github.com/dlhandsome/we-debug/compare/v0.47.1...v0.47.2) (2025-07-09)


### Bug Fixes

* 默认使用自定义 mask ([f819e3f](https://github.com/dlhandsome/we-debug/commit/f819e3f4ab8d434829b498be34f53f99d678b650))





## [0.47.1](https://github.com/dlhandsome/we-debug/compare/v0.47.0...v0.47.1) (2025-06-10)


### Bug Fixes

* fixed custom mask animation ([786648a](https://github.com/dlhandsome/we-debug/commit/786648a78eacd3863268b4d88f25834afe083389))
* fixed eslint ([c190558](https://github.com/dlhandsome/we-debug/commit/c190558c94c0545fdd0f8a1c215b40a8ea664ddf))





# [0.47.0](https://github.com/dlhandsome/we-debug/compare/v0.46.1...v0.47.0) (2025-05-23)


### Features

* support auto inject custom mask props ([6b2df07](https://github.com/dlhandsome/we-debug/commit/6b2df071b1137f516e1e61001e73531aeb983ef6))





## [0.46.1](https://github.com/dlhandsome/we-debug/compare/v0.46.0...v0.46.1) (2025-03-11)


### Bug Fixes

* **core:** added storage dependence ([eefa368](https://github.com/dlhandsome/we-debug/commit/eefa368ddf638e6d6fd24f2ddf86658c80699280))





# [0.46.0](https://github.com/dlhandsome/we-debug/compare/v0.45.2...v0.46.0) (2025-03-11)


### Bug Fixes

* fixed tableview update event ([a6adc1c](https://github.com/dlhandsome/we-debug/commit/a6adc1c3768430c184aa898deb5110eb8555fced))


### Features

* **core:** import storage plugin ([0183edf](https://github.com/dlhandsome/we-debug/commit/0183edfb920c46c2dfb0a16166832728c1064b75))
* support tablew view plugin ([fb65d5d](https://github.com/dlhandsome/we-debug/commit/fb65d5de5899bb9d3a582b5041ae566e76dd8dad))





## [0.45.2](https://github.com/dlhandsome/we-debug/compare/v0.45.1...v0.45.2) (2025-03-11)


### Bug Fixes

* fixed table view render ([9dd8ee7](https://github.com/dlhandsome/we-debug/commit/9dd8ee7d09600648dbd5468a76e408b00140f47f))





## [0.45.1](https://github.com/dlhandsome/we-debug/compare/v0.45.0...v0.45.1) (2025-03-11)


### Bug Fixes

* fixed wxml error ([64d9590](https://github.com/dlhandsome/we-debug/commit/64d9590f0fd69f147e9ea2689638441cd0cdae2c))





# [0.45.0](https://github.com/dlhandsome/we-debug/compare/v0.44.2...v0.45.0) (2025-03-11)


### Features

* support tableview ([26f8d0d](https://github.com/dlhandsome/we-debug/commit/26f8d0d0a3b42d7a63e900ad8b2ca09805edb2fb))





## [0.44.2](https://github.com/dlhandsome/we-debug/compare/v0.44.1...v0.44.2) (2025-03-10)


### Bug Fixes

* fixed plugin appdata ([f961f60](https://github.com/dlhandsome/we-debug/commit/f961f60570c9cabecd9290448cd3a9ed1aa76f98))





## [0.44.1](https://github.com/dlhandsome/we-debug/compare/v0.44.0...v0.44.1) (2025-03-10)


### Bug Fixes

* fixed addJsonView export ([84df0b1](https://github.com/dlhandsome/we-debug/commit/84df0b1f617f84973d760eeb50fbe89d92a4f334))





# [0.44.0](https://github.com/dlhandsome/we-debug/compare/v0.43.5...v0.44.0) (2025-03-10)


### Features

* support json view update ([12c0822](https://github.com/dlhandsome/we-debug/commit/12c0822fd4d1c87e893a0a61e087d8e5f2975a09))
* **miniprogram:** added table view ([d9ddefa](https://github.com/dlhandsome/we-debug/commit/d9ddefa1e7590a9f0ccb161523587cc710b519a3))





## [0.43.5](https://github.com/dlhandsome/we-debug/compare/v0.43.4...v0.43.5) (2025-03-10)


### Bug Fixes

* fixed group refresh ([69b560f](https://github.com/dlhandsome/we-debug/commit/69b560f40afbfe00b55842f3f77f526356be19db))





## [0.43.4](https://github.com/dlhandsome/we-debug/compare/v0.43.3...v0.43.4) (2025-03-10)


### Bug Fixes

* update appdata plugin ([2bc6432](https://github.com/dlhandsome/we-debug/commit/2bc6432411e60a00c0ae7a2d22616886d5c51734))





## [0.43.3](https://github.com/dlhandsome/we-debug/compare/v0.43.2...v0.43.3) (2025-03-10)


### Bug Fixes

* fixed remove jsonview group ([4afd574](https://github.com/dlhandsome/we-debug/commit/4afd574ec7f1ac6712d00ea41b979c729825bd92))





## [0.43.2](https://github.com/dlhandsome/we-debug/compare/v0.43.1...v0.43.2) (2025-03-10)


### Bug Fixes

* fixed remove jsonview ([4e29877](https://github.com/dlhandsome/we-debug/commit/4e298770e2a6e55bbd6847e9ce9cb3ae046323a6))





## [0.43.1](https://github.com/dlhandsome/we-debug/compare/v0.43.0...v0.43.1) (2025-03-10)


### Bug Fixes

* fixed appdata plugin export ([1236acc](https://github.com/dlhandsome/we-debug/commit/1236acc016302f1b70dc89dfc5a474e52cda9c03))





# [0.43.0](https://github.com/dlhandsome/we-debug/compare/v0.42.6...v0.43.0) (2025-03-10)


### Features

* support jsonview appdata ([0d1e4f7](https://github.com/dlhandsome/we-debug/commit/0d1e4f76ffee0f5351a3d1c4e3d686a238ab56eb))





## [0.42.6](https://github.com/dlhandsome/we-debug/compare/v0.42.5...v0.42.6) (2025-03-10)


### Bug Fixes

* **miniprogram:** fixed json view handler ([2e0da5a](https://github.com/dlhandsome/we-debug/commit/2e0da5a317093192c74e020f06a08bc17f78eb15))





## [0.42.5](https://github.com/dlhandsome/we-debug/compare/v0.42.4...v0.42.5) (2025-03-09)


### Bug Fixes

* **miniprogram:** fixed json view render ([79edd5e](https://github.com/dlhandsome/we-debug/commit/79edd5ea73dd1279d5873a06b34553b394258123))





## [0.42.4](https://github.com/dlhandsome/we-debug/compare/v0.42.3...v0.42.4) (2025-03-09)


### Bug Fixes

* **miniprogram:** fixed json view props ([5465b23](https://github.com/dlhandsome/we-debug/commit/5465b23423cc471f9833c1ed1dcef6926c5ec55d))





## [0.42.3](https://github.com/dlhandsome/we-debug/compare/v0.42.2...v0.42.3) (2025-03-09)


### Bug Fixes

* **miniprogram:** fixed json view update ([0a519b9](https://github.com/dlhandsome/we-debug/commit/0a519b9b4c3f7e45c65572a2ca01120fd7d7f792))





## [0.42.2](https://github.com/dlhandsome/we-debug/compare/v0.42.1...v0.42.2) (2025-03-09)


### Bug Fixes

* **miniprogram:** fixed json view scroll ([2f720f5](https://github.com/dlhandsome/we-debug/commit/2f720f55cf9329db3f19c1641e8181a61c2b8c24))





## [0.42.1](https://github.com/dlhandsome/we-debug/compare/v0.42.0...v0.42.1) (2025-03-09)


### Bug Fixes

* **miniprogram:** fixed json view refer ([d3a18b5](https://github.com/dlhandsome/we-debug/commit/d3a18b57056b61325beaef09adbb072c2218feef))





# [0.42.0](https://github.com/dlhandsome/we-debug/compare/v0.41.0...v0.42.0) (2025-03-09)


### Features

* **miniprogram:** support jsonview ([09cf21c](https://github.com/dlhandsome/we-debug/commit/09cf21cf6d65af71c5bb823fc2ebe63e3c1c1d76))





# [0.41.0](https://github.com/dlhandsome/we-debug/compare/v0.40.2...v0.41.0) (2025-03-09)


### Features

* **core:** support jsonview ([57538d3](https://github.com/dlhandsome/we-debug/commit/57538d323858e53dc6fbcf02c976f7b5073a6ec6))





## [0.40.2](https://github.com/dlhandsome/we-debug/compare/v0.40.1...v0.40.2) (2025-03-07)


### Bug Fixes

* remove file pkg.json ([07c9166](https://github.com/dlhandsome/we-debug/commit/07c916616a6950802ae36837b114f7d89b6ff3d2))





## [0.40.1](https://github.com/dlhandsome/we-debug/compare/v0.40.0...v0.40.1) (2025-03-07)


### Bug Fixes

* fixed eslint ([c058f87](https://github.com/dlhandsome/we-debug/commit/c058f8743961cac8cdae38b8fe72c12fd78139c7))





# [0.40.0](https://github.com/dlhandsome/we-debug/compare/v0.39.0...v0.40.0) (2025-03-07)


### Features

* added something ([d439b85](https://github.com/dlhandsome/we-debug/commit/d439b855a52687ec3e0d7cbfde021a847b33fbc6))





# [0.39.0](https://github.com/dlhandsome/we-debug/compare/v0.38.1...v0.39.0) (2025-03-07)


### Features

* **plugin-appdata:** support appdata ([6df8fe8](https://github.com/dlhandsome/we-debug/commit/6df8fe83cef9f5b4d41859754893697376dd9732))





## [0.38.1](https://github.com/dlhandsome/we-debug/compare/v0.38.0...v0.38.1) (2025-03-07)


### Bug Fixes

* fixed search input ([728f841](https://github.com/dlhandsome/we-debug/commit/728f8414962bf6b28e639ece8e981652481e4f3a))





# [0.38.0](https://github.com/dlhandsome/we-debug/compare/v0.37.4...v0.38.0) (2025-03-07)


### Features

* support private rule group ([7e3804f](https://github.com/dlhandsome/we-debug/commit/7e3804f49899882203c8456a1ea76b77581cc8b2))





## [0.37.4](https://github.com/dlhandsome/we-debug/compare/v0.37.3...v0.37.4) (2025-03-07)


### Bug Fixes

* fixed remove rule ([e3d6e69](https://github.com/dlhandsome/we-debug/commit/e3d6e69e0719f62f942590017f1692dcb1f9b192))





## [0.37.3](https://github.com/dlhandsome/we-debug/compare/v0.37.2...v0.37.3) (2025-02-19)


### Bug Fixes

* fixed core types ([6a59706](https://github.com/dlhandsome/we-debug/commit/6a59706344a37100c2d51c8a4b379d268bd0486c))
* 给@we-debug/plugin-ui-check添加deep import索引 ([6b0d4d3](https://github.com/dlhandsome/we-debug/commit/6b0d4d3b556b1b4cfe4187ffe6e268338beca267))





## [0.37.2](https://github.com/dlhandsome/we-debug/compare/v0.37.1...v0.37.2) (2024-11-25)


### Bug Fixes

* 修复动态更新 group 逻辑 ([b2319f5](https://github.com/dlhandsome/we-debug/commit/b2319f57188f99ee64f41752c4dde522d4bb16c4))





## [0.37.1](https://github.com/dlhandsome/we-debug/compare/v0.37.0...v0.37.1) (2024-11-25)


### Bug Fixes

* 修复动态更新 group 逻辑 ([53885fb](https://github.com/dlhandsome/we-debug/commit/53885fb1e20fc014e95ded31ceb1f7b9ac7d61c2))





# [0.37.0](https://github.com/dlhandsome/we-debug/compare/v0.36.0...v0.37.0) (2024-11-25)


### Features

* 支持动态更新 group ([ff4c1a2](https://github.com/dlhandsome/we-debug/commit/ff4c1a20944b5fa3113383e361271f85062c9a4f))





# [0.36.0](https://github.com/dlhandsome/we-debug/compare/v0.35.0...v0.36.0) (2024-11-25)


### Features

* 添加规则时更新视图 ([f303b29](https://github.com/dlhandsome/we-debug/commit/f303b29a877cb20e6dae21cb3c055b9da560d2a6))





# [0.35.0](https://github.com/dlhandsome/we-debug/compare/v0.34.1...v0.35.0) (2024-11-13)


### Features

* **minprogram:** 支持 type 导出 ([1bd7f02](https://github.com/dlhandsome/we-debug/commit/1bd7f025e11e7785133a7eb09618abf5bd24eabd))





## [0.34.1](https://github.com/dlhandsome/we-debug/compare/v0.34.0...v0.34.1) (2024-10-12)


### Bug Fixes

* **router:** 参数为空时展示兜底文案 ([7df5cb0](https://github.com/dlhandsome/we-debug/commit/7df5cb0faf0e0d6afb5df423233628f8e9569499))





# [0.34.0](https://github.com/dlhandsome/we-debug/compare/v0.33.1...v0.34.0) (2024-10-12)


### Features

* **router:** 菜单界面展示页面路径 & 参数 ([bf03097](https://github.com/dlhandsome/we-debug/commit/bf03097fcae7fa0c43c90627b7278e4dbcb7555e))





## [0.33.1](https://github.com/dlhandsome/we-debug/compare/v0.33.0...v0.33.1) (2024-10-12)


### Bug Fixes

* **miniprogram:** remove useless package ([1714747](https://github.com/dlhandsome/we-debug/commit/17147476637c8c16fe108ce9d4fe2b47659a8575))
* fixed typo ([5ba7b67](https://github.com/dlhandsome/we-debug/commit/5ba7b6701c822a2b92e6eebc115d8d58c2581973))





# [0.33.0](https://github.com/dlhandsome/we-debug/compare/v0.32.3...v0.33.0) (2024-08-08)


### Features

* **gulp-tool:** 兼容subPackages写法 ([17bd7df](https://github.com/dlhandsome/we-debug/commit/17bd7df33f51c4eae3cbc54040913ff16cecf23e))





## [0.32.3](https://github.com/dlhandsome/we-debug/compare/v0.32.2...v0.32.3) (2024-07-10)


### Bug Fixes

* **miniprogram:** 修复mask 组件报错问题 ([837f016](https://github.com/dlhandsome/we-debug/commit/837f016de1baa3e65a0a22098a07251d29d2eeb0))





## [0.32.2](https://github.com/dlhandsome/we-debug/compare/v0.32.1...v0.32.2) (2024-06-24)


### Bug Fixes

* **plugin-launcher:** fixed empty pkg ([46d797f](https://github.com/dlhandsome/we-debug/commit/46d797f514047fb9f21137dda01e16e733c4806c))





## [0.32.1](https://github.com/dlhandsome/we-debug/compare/v0.32.0...v0.32.1) (2024-06-24)


### Bug Fixes

* **plugin-launcher:** fixed empty pkg ([87f8591](https://github.com/dlhandsome/we-debug/commit/87f859196f323325f3d332374d110c8111a096e3))





# [0.32.0](https://github.com/dlhandsome/we-debug/compare/v0.31.18...v0.32.0) (2024-06-24)


### Bug Fixes

* **core:** fixed types ([168ff8e](https://github.com/dlhandsome/we-debug/commit/168ff8ee9ad7c45fd6f300798b571f9c5261db75))


### Features

* 自定义 tabbar 模式下使用 自定义 mask ([154085b](https://github.com/dlhandsome/we-debug/commit/154085b9b6e2468fa44ff701f1925519d82fe6d5))





## [0.31.18](https://github.com/dlhandsome/we-debug/compare/v0.31.17...v0.31.18) (2024-06-21)


### Bug Fixes

* **plugin-error:** fixed types ([0095d68](https://github.com/dlhandsome/we-debug/commit/0095d682d660de10d5881c9338a643fc6d55777b))
* **plugin-error:** fixed types ([115a336](https://github.com/dlhandsome/we-debug/commit/115a33692f9442aee2a4770b2f39cca533e0f254))
* **plugin-navigate:** fixed types ([63f2cd4](https://github.com/dlhandsome/we-debug/commit/63f2cd4a11549c4fe1a3ef4a1d8d87dcf5d8abe3))
* fixed types ([b572792](https://github.com/dlhandsome/we-debug/commit/b572792b9de3801c39c3d3b178c902511975baba))





## [0.31.17](https://github.com/dlhandsome/we-debug/compare/v0.31.16...v0.31.17) (2024-06-20)


### Bug Fixes

* added types entry ([015dcac](https://github.com/dlhandsome/we-debug/commit/015dcac508adb5fb0a3a140a9dd083d6323a4225))





## [0.31.16](https://github.com/dlhandsome/we-debug/compare/v0.31.15...v0.31.16) (2024-06-20)

**Note:** Version bump only for package we-debug





## [0.31.15](https://github.com/dlhandsome/we-debug/compare/v0.31.14...v0.31.15) (2024-05-08)


### Bug Fixes

* 修复 option chain 兼容性问题 ([c3260c9](https://github.com/dlhandsome/we-debug/commit/c3260c9ca752ff83b83eec8868d5b3f71f8f08b3))





## [0.31.14](https://github.com/dlhandsome/we-debug/compare/v0.31.13...v0.31.14) (2024-03-26)


### Bug Fixes

* 修复多页面时，新页面打开we-debug后，页面栈中其他页面we-debug被异常打开的问题 ([4c4f9eb](https://github.com/dlhandsome/we-debug/commit/4c4f9eb0c2765cd1676d261574259898f57549ad))





## [0.31.13](https://github.com/dlhandsome/we-debug/compare/v0.31.12...v0.31.13) (2024-01-30)

**Note:** Version bump only for package we-debug





## [0.31.12](https://github.com/dlhandsome/we-debug/compare/v0.31.11...v0.31.12) (2024-01-19)

**Note:** Version bump only for package we-debug





## [0.31.11](https://github.com/dlhandsome/we-debug/compare/v0.31.10...v0.31.11) (2024-01-19)

**Note:** Version bump only for package we-debug





## [0.31.10](https://github.com/dlhandsome/we-debug/compare/v0.31.9...v0.31.10) (2024-01-18)


### Bug Fixes

* **core:** fixed types ([b6541d0](https://github.com/dlhandsome/we-debug/commit/b6541d055c1b8eddcc53cfb01303022afabe759a))
* **core:** fixed types export ([48e6672](https://github.com/dlhandsome/we-debug/commit/48e667217c602150db805020f61f771bc5324c10))





## [0.31.9](https://github.com/dlhandsome/we-debug/compare/v0.31.8...v0.31.9) (2024-01-18)

**Note:** Version bump only for package we-debug





## [0.31.8](https://github.com/dlhandsome/we-debug/compare/v0.31.7...v0.31.8) (2024-01-18)


### Bug Fixes

* **miniprogram:** fixed optional option ([fe20449](https://github.com/dlhandsome/we-debug/commit/fe20449afb616f5c857c1767006fd6567c3fc2a9))





## [0.31.7](https://github.com/dlhandsome/we-debug/compare/v0.31.6...v0.31.7) (2024-01-18)

**Note:** Version bump only for package we-debug





## [0.31.6](https://github.com/dlhandsome/we-debug/compare/v0.31.5...v0.31.6) (2024-01-17)


### Bug Fixes

* **gulp-tool:** fixed typo ([7eb90c3](https://github.com/dlhandsome/we-debug/commit/7eb90c31376cc27bcbbccdee6c273058256549a7))





## [0.31.5](https://github.com/dlhandsome/we-debug/compare/v0.31.4...v0.31.5) (2024-01-16)


### Bug Fixes

* fixed type ([ca4ad26](https://github.com/dlhandsome/we-debug/commit/ca4ad26a6b8e208a6597aca0b1ce5661ac8d502b))
* **gulp-tool:** fixed type ([5b9f2f0](https://github.com/dlhandsome/we-debug/commit/5b9f2f0bb93c2340e0f0871c509706c06a79673e))





## [0.31.4](https://github.com/dlhandsome/we-debug/compare/v0.31.3...v0.31.4) (2024-01-16)


### Bug Fixes

* **gulp-tool:** fixed type ([6881288](https://github.com/dlhandsome/we-debug/commit/6881288af720be3f569373576a327775afb7b669))





## [0.31.3](https://github.com/dlhandsome/we-debug/compare/v0.31.2...v0.31.3) (2024-01-16)

**Note:** Version bump only for package we-debug





## [0.31.2](https://github.com/dlhandsome/we-debug/compare/v0.31.1...v0.31.2) (2024-01-03)


### Bug Fixes

* **miniprogram:** 修复按钮样式 ([993e95b](https://github.com/dlhandsome/we-debug/commit/993e95bc4215d0f96a489440012a5a047652dc54))





## [0.31.1](https://github.com/dlhandsome/we-debug/compare/v0.31.0...v0.31.1) (2024-01-03)


### Bug Fixes

* **core:** 修复引用报错问题 ([d45119d](https://github.com/dlhandsome/we-debug/commit/d45119dd4a508abd8f86810bf7133dee081fcd25))





# [0.31.0](https://github.com/dlhandsome/we-debug/compare/v0.30.1...v0.31.0) (2024-01-03)


### Features

* **miniprogram:** 调整按钮样式 ([d511714](https://github.com/dlhandsome/we-debug/commit/d51171450481b04f51bb2d1fd20b7f27f24774e1))





## [0.30.1](https://github.com/dlhandsome/we-debug/compare/v0.30.0...v0.30.1) (2023-12-25)


### Bug Fixes

* **runtime/minprogram:** 分类列表设置wx:key ([b513ac2](https://github.com/dlhandsome/we-debug/commit/b513ac262b2b46f4f9fb823f492273b431d3c4d6))





# [0.30.0](https://github.com/dlhandsome/we-debug/compare/v0.29.7...v0.30.0) (2023-12-22)


### Features

* **runtime/miniprogram:** 使用内嵌图标 ([aa89221](https://github.com/dlhandsome/we-debug/commit/aa89221622b90bedb8d4269ac76f5ae77045b729))





## [0.29.7](https://github.com/dlhandsome/we-debug/compare/v0.29.6...v0.29.7) (2023-12-22)


### Bug Fixes

* **runtime:** 修复分类排序逻辑 ([4f481ea](https://github.com/dlhandsome/we-debug/commit/4f481ea55e2f7e0de14a3d13e448c4ce18133c26))





## [0.29.6](https://github.com/dlhandsome/we-debug/compare/v0.29.5...v0.29.6) (2023-12-22)


### Bug Fixes

* **runtim:** 修复分类排序逻辑 ([ef6e558](https://github.com/dlhandsome/we-debug/commit/ef6e5582044a56024c5fd09940aed51300acf34d))





## [0.29.5](https://github.com/dlhandsome/we-debug/compare/v0.29.4...v0.29.5) (2023-12-22)


### Bug Fixes

* **runtim:** 修复分类排序逻辑 ([6eeb508](https://github.com/dlhandsome/we-debug/commit/6eeb50841182bdaeda781864db4f2202f954ec15))





## [0.29.4](https://github.com/dlhandsome/we-debug/compare/v0.29.3...v0.29.4) (2023-12-22)


### Bug Fixes

* **runtime/miniprogram:** 分组默认排序设定 ([cb259e2](https://github.com/dlhandsome/we-debug/commit/cb259e2ed222bde56828090430674015d6d855b5))





## [0.29.3](https://github.com/dlhandsome/we-debug/compare/v0.29.2...v0.29.3) (2023-12-22)


### Bug Fixes

* **runtime:** 修复默认rule 展示逻辑 ([08dcdc0](https://github.com/dlhandsome/we-debug/commit/08dcdc0091e941534af7364e7c980a7994e5a577))





## [0.29.2](https://github.com/dlhandsome/we-debug/compare/v0.29.1...v0.29.2) (2023-12-22)


### Bug Fixes

* **runtime/miniprogram:** 修复分组缓存逻辑 ([9f44004](https://github.com/dlhandsome/we-debug/commit/9f440045362f2b9fc99cbf47b7ddc90967ddc21d))





## [0.29.1](https://github.com/dlhandsome/we-debug/compare/v0.29.0...v0.29.1) (2023-12-22)


### Bug Fixes

* **runtime/miniprogram:** 修复分组缓存逻辑 ([8bd6f35](https://github.com/dlhandsome/we-debug/commit/8bd6f3575e983c6bd7b52e5a20d202a3463f2f71))





# [0.29.0](https://github.com/dlhandsome/we-debug/compare/v0.28.2...v0.29.0) (2023-12-22)


### Features

* **runtime/miniprogram:** 支持缓存上一次点击的分组 ([ef5e8fc](https://github.com/dlhandsome/we-debug/commit/ef5e8fc55bb7f7ea007d1e39b3cf79de050b6035))





## [0.28.2](https://github.com/dlhandsome/we-debug/compare/v0.28.1...v0.28.2) (2023-12-22)


### Bug Fixes

* **runtime/core:** fixed border style ([bc5702d](https://github.com/dlhandsome/we-debug/commit/bc5702de8f2ddcce9d0633e772f249dc726d776e))





## [0.28.1](https://github.com/dlhandsome/we-debug/compare/v0.28.0...v0.28.1) (2023-12-22)


### Bug Fixes

* **runtime/core:** fixed border style ([5d96e26](https://github.com/dlhandsome/we-debug/commit/5d96e26c8656315e7f1edeccb27d042730f32e4e))
* **runtime/core:** fixed typo ([7fa77ce](https://github.com/dlhandsome/we-debug/commit/7fa77cea624e643fb9e28e77e7dd3deb0b0a683a))





# [0.28.0](https://github.com/dlhandsome/we-debug/compare/v0.27.3...v0.28.0) (2023-12-21)


### Features

* **runtime/miniprogram:** 新增分类 ([2a12a29](https://github.com/dlhandsome/we-debug/commit/2a12a29eb5c576c9a03030057a5edad45f8b10d6))





## [0.27.3](https://github.com/dlhandsome/we-debug/compare/v0.27.2...v0.27.3) (2023-12-21)


### Bug Fixes

* 内置插件传入分类 ([00477f9](https://github.com/dlhandsome/we-debug/commit/00477f9a5993e88d0d5b84a75115ba79c6d8060d))





## [0.27.2](https://github.com/dlhandsome/we-debug/compare/v0.27.1...v0.27.2) (2023-12-21)


### Bug Fixes

* **runtime/core:** 修复分组逻辑 ([b4af180](https://github.com/dlhandsome/we-debug/commit/b4af180413b7c03644fa0ee73b9e53510963fd9f))





## [0.27.1](https://github.com/dlhandsome/we-debug/compare/v0.27.0...v0.27.1) (2023-12-21)


### Bug Fixes

* **runtime/core:** 修复分组逻辑 ([b1c12ff](https://github.com/dlhandsome/we-debug/commit/b1c12ff3aed4451b4ab2091d78514bd72bb3ed82))





# [0.27.0](https://github.com/dlhandsome/we-debug/compare/v0.26.0...v0.27.0) (2023-12-21)


### Features

* **runtime/core:** 添加 rule 时传入分组 ([5ef866b](https://github.com/dlhandsome/we-debug/commit/5ef866b87d838bd486f4b9227e619999cb0f5e02))





# [0.26.0](https://github.com/dlhandsome/we-debug/compare/v0.25.0...v0.26.0) (2023-12-21)


### Features

* **runtime/core:** 新增分组能力 ([5df1e83](https://github.com/dlhandsome/we-debug/commit/5df1e83f7fe7a169d5f29740c24dd6e69ed873d1))





# [0.25.0](https://github.com/dlhandsome/we-debug/compare/v0.24.1...v0.25.0) (2023-12-21)


### Features

* **runtime/plugin-navigate:** 调整 rule 类型 ([3827381](https://github.com/dlhandsome/we-debug/commit/3827381b8bc781daedcba459b9c661ac19e13f89))





## [0.24.1](https://github.com/dlhandsome/we-debug/compare/v0.24.0...v0.24.1) (2023-12-21)


### Bug Fixes

* **runtime/miniprogram:** 修复 rule 样式 ([09abd5d](https://github.com/dlhandsome/we-debug/commit/09abd5d452d7e98d35df20c521332e17c8835327))





# [0.24.0](https://github.com/dlhandsome/we-debug/compare/v0.23.1...v0.24.0) (2023-12-21)


### Features

* **runtime/miniprogram:** 新增 arrow 类型表单 ([e3fd07e](https://github.com/dlhandsome/we-debug/commit/e3fd07e32c39ccae16d7d32e77faaad9eb1c118f))





## [0.23.1](https://github.com/dlhandsome/we-debug/compare/v0.23.0...v0.23.1) (2023-12-20)


### Bug Fixes

* **runtime/miniprogram:** 修复 logo 展示 ([3cea30b](https://github.com/dlhandsome/we-debug/commit/3cea30b1b4f8ccd8e997a2cbcb5ff5315c488f34))





# [0.23.0](https://github.com/dlhandsome/we-debug/compare/v0.22.2...v0.23.0) (2023-12-20)


### Features

* **runtime/miniprogram:** 搜索框支持一键清除 ([9ee99ec](https://github.com/dlhandsome/we-debug/commit/9ee99ece3eaaf0d0f52c79e9105484fea219c6d7))





## [0.22.2](https://github.com/dlhandsome/we-debug/compare/v0.22.1...v0.22.2) (2023-12-20)


### Bug Fixes

* **runtime/miniprogram:** 修复样式问题 ([7de6b6d](https://github.com/dlhandsome/we-debug/commit/7de6b6db1258423e54f0a52c722d6d1bde1e0f34))





## [0.22.1](https://github.com/dlhandsome/we-debug/compare/v0.22.0...v0.22.1) (2023-12-20)


### Bug Fixes

* **runtime:** 使用 variable less 变量 ([f2325d8](https://github.com/dlhandsome/we-debug/commit/f2325d8b8d5e7fa3a93a2a6571fc3da0592f23f7))
* **runtime/miniprogram:** 修复 cell 样式问题 ([13717eb](https://github.com/dlhandsome/we-debug/commit/13717eb043e87657695df8432023e89bd2dc3f2d))





# [0.22.0](https://github.com/dlhandsome/we-debug/compare/v0.21.0...v0.22.0) (2023-12-19)


### Features

* **runtime/miniprogram:** 使用 page-container 重构半屏弹窗 ([508201a](https://github.com/dlhandsome/we-debug/commit/508201aa8c091076c4bf492b6b628d01a17880a5))
* **runtime/miniprogram:** 支持插件搜索能力 ([7c3d93d](https://github.com/dlhandsome/we-debug/commit/7c3d93dae1fe739cb7f802e64689494359cefce4))
* **runtime/miniprogram:** 调整 panel 高度 ([fee62be](https://github.com/dlhandsome/we-debug/commit/fee62bee5ac0d28bc9345f194ab3961b0cfd09fa))





# [0.21.0](https://github.com/dlhandsome/we-debug/compare/v0.20.0...v0.21.0) (2023-12-12)


### Features

* **miniprogram:** rule 参数支持函数计算 ([963a4fc](https://github.com/dlhandsome/we-debug/commit/963a4fcaf024f5ac49ef27e8e169f25c3fc53d0b))





# [0.20.0](https://github.com/dlhandsome/we-debug/compare/v0.19.0...v0.20.0) (2023-12-12)


### Features

* **gulp-tool:** add plugin docs ([fed1056](https://github.com/dlhandsome/we-debug/commit/fed1056508ee5d7dae614199f03bca2b2205e0fd))





# [0.19.0](https://github.com/dlhandsome/we-debug/compare/v0.18.1...v0.19.0) (2023-11-01)


### Bug Fixes

* fixed eslint ([c5765fe](https://github.com/dlhandsome/we-debug/commit/c5765fe4495e82f39a88894804b8b55b7ed216c8))


### Features

* **gulp-tool:** support plugins ([7eb8e97](https://github.com/dlhandsome/we-debug/commit/7eb8e97b87e5918026b0ddb27b7beaba30cf3448))





## [0.18.1](https://github.com/dlhandsome/we-debug/compare/v0.18.0...v0.18.1) (2023-10-17)


### Bug Fixes

* 解决we-debug gulp tool在某些情况下无法识别app.js的问题 ([767fb71](https://github.com/dlhandsome/we-debug/commit/767fb7162d267553ea9d5321f155062948cdaaf0))





# [0.18.0](https://github.com/dlhandsome/we-debug/compare/v0.17.3...v0.18.0) (2023-08-18)


### Features

* gulp-tool支持通过配置给未设置id的组件设置id ([13d5415](https://github.com/dlhandsome/we-debug/commit/13d54155f9c95665c13e82b8bbe10155297a5edb))





## [0.17.3](https://github.com/dlhandsome/we-debug/compare/v0.17.2...v0.17.3) (2022-03-02)


### Bug Fixes

* **miniprogram:** 修复组件在 attach 阶段数据更新的问题 ([ca98e2d](https://github.com/dlhandsome/we-debug/commit/ca98e2d8a6696c0243253e0dbd3ecce2d39abef5))





## [0.17.2](https://github.com/dlhandsome/we-debug/compare/v0.17.1...v0.17.2) (2022-03-01)


### Bug Fixes

* **plugin-network:** 兼容插件环境 ([126ec58](https://github.com/dlhandsome/we-debug/commit/126ec58e5b602fae3e4fe21979942f3721345eff))





## [0.17.1](https://github.com/dlhandsome/we-debug/compare/v0.17.0...v0.17.1) (2022-03-01)


### Bug Fixes

* **plugin-error:** 兼容插件环境 ([1dd0df1](https://github.com/dlhandsome/we-debug/commit/1dd0df1dc982494f4b2bb5ef64e2b252a5ba74a5))





# [0.17.0](https://github.com/dlhandsome/we-debug/compare/v0.16.1...v0.17.0) (2021-08-02)


### Features

* **core:** 桥接数据支持 query 传递 ([28f40cf](https://github.com/dlhandsome/we-debug/commit/28f40cf9f53219b34f49fbe3d493e3226876b2bf))





## [0.16.1](https://github.com/dlhandsome/we-debug/compare/v0.16.0...v0.16.1) (2021-07-14)

**Note:** Version bump only for package we-debug





# [0.16.0](https://github.com/dlhandsome/we-debug/compare/v0.15.0...v0.16.0) (2021-07-13)


### Features

* filter支持数组类型或不填写 ([3fd6e40](https://github.com/dlhandsome/we-debug/commit/3fd6e40e3eee1f25866c245b98c5353002c5a1d6))





# [0.15.0](https://github.com/dlhandsome/we-debug/compare/v0.14.3...v0.15.0) (2021-07-06)


### Bug Fixes

* 修复file.path变量 ([f1dbd78](https://github.com/dlhandsome/we-debug/commit/f1dbd78f82ea2c5d83f20ec448d8facae540d184))


### Features

* gulp-tool支持配置filter ([c1ee232](https://github.com/dlhandsome/we-debug/commit/c1ee23272235200e5430d98f90e9c0e717dfffbe))





## [0.14.3](https://github.com/dlhandsome/we-debug/compare/v0.14.2...v0.14.3) (2021-07-01)


### Bug Fixes

* **runtime/core:** 修复下游小程序获取桥接数据时机的问题 ([e85572e](https://github.com/dlhandsome/we-debug/commit/e85572ed8f46631235a172cd81b022f073fb3f36))





## [0.14.2](https://github.com/dlhandsome/we-debug/compare/v0.14.1...v0.14.2) (2021-07-01)


### Bug Fixes

* **core:** 修复桥接数据获取时机的问题 ([ced4d63](https://github.com/dlhandsome/we-debug/commit/ced4d6326afd4ea556a25694b5db4d5bb907f468))





## [0.14.1](https://github.com/dlhandsome/we-debug/compare/v0.14.0...v0.14.1) (2021-07-01)


### Bug Fixes

* **runtime/core:** 修复桥接数据字段问题 ([c244ce7](https://github.com/dlhandsome/we-debug/commit/c244ce707e032902005b38503f4ad5e9572396b1))





# [0.14.0](https://github.com/dlhandsome/we-debug/compare/v0.13.0...v0.14.0) (2021-07-01)


### Features

* **runtime/core:** 支持 version 字段 ([a4bdb4f](https://github.com/dlhandsome/we-debug/commit/a4bdb4f983c974d0f2ccaa761e584154e5e032cf))





# [0.13.0](https://github.com/dlhandsome/we-debug/compare/v0.12.2...v0.13.0) (2021-06-30)


### Features

* **runtime/core:** 支持桥接数据共享 ([d5d8e6e](https://github.com/dlhandsome/we-debug/commit/d5d8e6e1a89927b6e3937e1d7668e988c5291588))





## [0.12.2](https://github.com/dlhandsome/we-debug/compare/v0.12.1...v0.12.2) (2021-05-10)


### Features

* add uglify ([47fe3ec](https://github.com/dlhandsome/we-debug/commit/47fe3ecb46ed8d99a83c1560d44b8fa5c94435b8))





## [0.12.1](https://github.com/dlhandsome/we-debug/compare/v0.12.0...v0.12.1) (2021-04-25)


### Bug Fixes

* **miniprogram:** fixed badge styles ([3e47e3b](https://github.com/dlhandsome/we-debug/commit/3e47e3b420a9d7c7080b9b00da0d11e292060da6))





# [0.12.0](https://github.com/dlhandsome/we-debug/compare/v0.11.0...v0.12.0) (2021-04-25)


### Features

* **core:** support styles ([fe4856e](https://github.com/dlhandsome/we-debug/commit/fe4856ebffbff3a655019b5cf04dd9a81057580d))
* **core:** support textOnly ([0aa2c8d](https://github.com/dlhandsome/we-debug/commit/0aa2c8d9d9c23de2c59939c29445c71c6ba42720))
* **miniprogram:** support textOnly ([f43abe6](https://github.com/dlhandsome/we-debug/commit/f43abe660a43dfda8b4e85d6c1734d6311ceedb6))





# [0.11.0](https://github.com/dlhandsome/we-debug/compare/v0.10.5...v0.11.0) (2021-03-30)


### Features

* reduce logo size ([712e748](https://github.com/dlhandsome/we-debug/commit/712e748f8872181d77037b254d2e662c89ef1819))





## [0.10.5](https://github.com/dlhandsome/we-debug/compare/v0.10.4...v0.10.5) (2021-03-24)


### Bug Fixes

* **plugin-ui-check:** fixed debug object not exist ([bd70e93](https://github.com/dlhandsome/we-debug/commit/bd70e9324d5c46428e1081316969a214412ac4c4))





## [0.10.4](https://github.com/dlhandsome/we-debug/compare/v0.10.3...v0.10.4) (2021-03-24)


### Bug Fixes

* fixed miniprogram npm import ([65fe03e](https://github.com/dlhandsome/we-debug/commit/65fe03ee3f74b241586096863cecbf992ef3cc1a))





## [0.10.3](https://github.com/dlhandsome/we-debug/compare/v0.10.2...v0.10.3) (2021-03-23)


### Bug Fixes

* **plugin-ui-check:** fixed entry file ([968e833](https://github.com/dlhandsome/we-debug/commit/968e833094d9c01d1f3ed0fa68d4a6aee0c980fb))





## [0.10.2](https://github.com/dlhandsome/we-debug/compare/v0.10.1...v0.10.2) (2021-03-23)


### Bug Fixes

* **plugin-ui-check:** removed core dependency ([1dc6a69](https://github.com/dlhandsome/we-debug/commit/1dc6a69920587f8726e3e25805ed932ac41e5ef2))





## [0.10.1](https://github.com/dlhandsome/we-debug/compare/v0.10.0...v0.10.1) (2021-03-23)


### Bug Fixes

* **core:** fixed ui-check plugin import path ([b8a75d9](https://github.com/dlhandsome/we-debug/commit/b8a75d95838ba61750483c65f71499c187319b3f))


### Performance Improvements

* **miniprogram:** compress logo size ([dd976ac](https://github.com/dlhandsome/we-debug/commit/dd976ac96eb4c6b39a8705aa87af0080aa2138d0))





# [0.10.0](https://github.com/dlhandsome/we-debug/compare/v0.9.0...v0.10.0) (2020-12-17)


### Features

* 兼容gulp-mp-npm的bug ([cf44e09](https://github.com/dlhandsome/we-debug/commit/cf44e09850b332a8198504ad1d1c459e43fba893))





# [0.9.0](https://github.com/dlhandsome/we-debug/compare/v0.8.0...v0.9.0) (2020-12-16)


### Bug Fixes

* **runtime/plugin-ui-check:** support qq miniprogram ([b0c41e2](https://github.com/dlhandsome/we-debug/commit/b0c41e2ea3c87ce27ec438668a2e3e9a8fbe9c1c))


### Features

* **runtime/core:** added env file ([2ee73a9](https://github.com/dlhandsome/we-debug/commit/2ee73a9c0171a952ce84f03736791b7707a0b250))





# [0.8.0](https://github.com/dlhandsome/we-debug/compare/v0.7.0...v0.8.0) (2020-12-09)


### Features

* **runtime/miniprogram:** added logo ([f0afd51](https://github.com/dlhandsome/we-debug/commit/f0afd51cc5b633c7547828bfe8464c2d358ea3fb))





# [0.7.0](https://github.com/dlhandsome/we-debug/compare/v0.6.4...v0.7.0) (2020-12-08)


### Bug Fixes

* **runtime/core:** fixed import path ([1a9a00a](https://github.com/dlhandsome/we-debug/commit/1a9a00a2f43098e2c43a355101e15cf3dec34e1d))


### Features

* **runtime/core:** support async event ([f1d45c0](https://github.com/dlhandsome/we-debug/commit/f1d45c05213f7c6864426453aa5008ce011b5efb))





## [0.6.4](https://github.com/dlhandsome/we-debug/compare/v0.6.3...v0.6.4) (2020-12-07)


### Bug Fixes

* **runtime/miniprogram:** fixed mask component ([e6497e1](https://github.com/dlhandsome/we-debug/commit/e6497e1936071cefc5dec7a889e906cf84337f02))





## [0.6.3](https://github.com/dlhandsome/we-debug/compare/v0.6.2...v0.6.3) (2020-12-04)


### Bug Fixes

* **runtime/miniprogram:** support multiple slots ([dc1a86c](https://github.com/dlhandsome/we-debug/commit/dc1a86ca03533150bb1a99b69dfb19b8343c0388))





## [0.6.2](https://github.com/dlhandsome/we-debug/compare/v0.6.1...v0.6.2) (2020-12-04)


### Bug Fixes

* **runtime/core:** 补充包描述文件依赖包 ([debcf9a](https://github.com/dlhandsome/we-debug/commit/debcf9a337b366bb9de183e1a0d07ea00159f2c3))





## [0.6.1](https://github.com/dlhandsome/we-debug/compare/v0.6.0...v0.6.1) (2020-11-25)


### Bug Fixes

* **plugin-ui-check:** add peer peerDependencies ([ae17181](https://github.com/dlhandsome/we-debug/commit/ae1718109f373e430db2b0ff4498a27b258c39a3))





# [0.6.0](https://github.com/dlhandsome/we-debug/compare/v0.5.0...v0.6.0) (2020-11-25)


### Features

* **core:** fixed init api ([8b5a258](https://github.com/dlhandsome/we-debug/commit/8b5a258a046852e0c35f3f230c851cf25745ddc3))





# [0.5.0](https://github.com/dlhandsome/we-debug/compare/v0.4.4...v0.5.0) (2020-11-25)


### Features

* **miniprogram:** add entry file ([bf071c3](https://github.com/dlhandsome/we-debug/commit/bf071c3cdb3ff372ea9820681015f8960200fb16))





## [0.4.4](https://github.com/dlhandsome/we-debug/compare/v0.4.3...v0.4.4) (2020-11-24)

**Note:** Version bump only for package we-debug





## [0.4.3](https://github.com/dlhandsome/we-debug/compare/v0.4.2...v0.4.3) (2020-11-24)


### Bug Fixes

* **miniprogram:** fixed ui-check dependence ([5505e34](https://github.com/dlhandsome/we-debug/commit/5505e34ca987f8de998740417a7b912f0af95990))





## [0.4.2](https://github.com/dlhandsome/we-debug/compare/v0.4.1...v0.4.2) (2020-11-24)

**Note:** Version bump only for package we-debug





## [0.4.1](https://github.com/dlhandsome/we-debug/compare/v0.4.0...v0.4.1) (2020-11-24)

**Note:** Version bump only for package we-debug





# [0.4.0](https://github.com/dlhandsome/we-debug/compare/v0.3.7...v0.4.0) (2020-11-24)


### Features

* **miniprogram:** add package ([cd06c00](https://github.com/dlhandsome/we-debug/commit/cd06c00c01dc040d6dd550b783dbe26513becde8))
* **plugin-ui-check:** added package ([b2942fc](https://github.com/dlhandsome/we-debug/commit/b2942fc3582db418415142a2106c714fa51d51e3))





## [0.3.7](https://github.com/dlhandsome/we-debug/compare/v0.3.6...v0.3.7) (2020-11-24)

**Note:** Version bump only for package we-debug





## 0.3.6 (2020-11-24)


### Bug Fixes

* **ci:** fixed ci error ([7123483](https://github.com/dlhandsome/we-debug/commit/7123483b6f39aae87aea78e4a0a1c4a450b5f27b))
* **core:** fixed badge handler emit ([c6ce45d](https://github.com/dlhandsome/we-debug/commit/c6ce45d8c81fe47ea32ebacfdbe75509d5fdc110))
* **core:** fixed component style warning ([a8bad44](https://github.com/dlhandsome/we-debug/commit/a8bad44e4055c8fad7786f8662e55b6e01d2a0c4))
* **core:** fixed dependencies ([3ebaac6](https://github.com/dlhandsome/we-debug/commit/3ebaac65466d89c1022852ea59c86c243fc035cc))
* **core:** fixed eslint ([66942ea](https://github.com/dlhandsome/we-debug/commit/66942ea52aa91f6bd56535d4b6cc7fc219b5e462))
* **core:** fixed init api ([0e27a21](https://github.com/dlhandsome/we-debug/commit/0e27a210a13e482cd9f63355e01b0400192e4d05))
* **core:** fixed miniprogram npm entry ([270c74e](https://github.com/dlhandsome/we-debug/commit/270c74e428800392f1d96af1464891b8db95fd82))
* **core:** fixed options ([c954c67](https://github.com/dlhandsome/we-debug/commit/c954c676597aa1bab752f7109b19446294114506))
* **core:** fixed options ([f0ddde0](https://github.com/dlhandsome/we-debug/commit/f0ddde0d115bd8b68247d8c5f70178cc54fdf475))
* **core:** remove launcher code inside component ([3879e28](https://github.com/dlhandsome/we-debug/commit/3879e281dd7788ace9a440c201f8f939eccd1782))
* **core:** set default network value ([e350ad6](https://github.com/dlhandsome/we-debug/commit/e350ad6d680719ed2402dfe360eed1b01d1b7ea9))
* **core:** should ui-check data sync  under different pages ([1209645](https://github.com/dlhandsome/we-debug/commit/12096458bfb8f0f83c93f9e4c17165571717d7fe))
* **core:** supported ui check tool ([522421c](https://github.com/dlhandsome/we-debug/commit/522421c32ba396d7739623c03f0bd7942ea4ae67))
* **gulp-tool:** fixed subpackges missing bug ([de5e90a](https://github.com/dlhandsome/we-debug/commit/de5e90a55993c9b0335609def327705f0fdafd8b))
* **npm script:** fixed release workflow ([e4e4af1](https://github.com/dlhandsome/we-debug/commit/e4e4af191a57ba6473a5ed36698712da0789f33b))
* **plugin-error:** fixed button name ([e8a445e](https://github.com/dlhandsome/we-debug/commit/e8a445e85068b240e0a01a212acd6970ace227ea))
* **plugin-network:** fixed create proxy ([26381a1](https://github.com/dlhandsome/we-debug/commit/26381a180eaace5caeaf5d1e07c2a1284bdad78f))
* **plugin-network:** fixed network func ([b47e8c6](https://github.com/dlhandsome/we-debug/commit/b47e8c62feb1c61d50cfbe980514517daf63df3b))
* **plugin-router:** prevent duplicate install ([c9696fe](https://github.com/dlhandsome/we-debug/commit/c9696fe3604fd4050b77212d86c741e6c3b82514))
* **plugin-vconsole:** fixed handler ([433b5d1](https://github.com/dlhandsome/we-debug/commit/433b5d181ecaf6c2f0ad752ece8c758c94856884))
* **plugin-vconsole:** fixed switch state ([1a90570](https://github.com/dlhandsome/we-debug/commit/1a90570f28c2af43dcdae035f6db6831de02f613))
* **plugin-vconsole:** fixed type && handler ([52757c3](https://github.com/dlhandsome/we-debug/commit/52757c3fe0422225b42291a817eb0d9973a5f173))
* **plugin-vconsole:** prevent duplicate install ([e3c557f](https://github.com/dlhandsome/we-debug/commit/e3c557fbea07569ac9d578320b2614301c0fee4e))


### Features

* **core:** added closeBadge options for ui-check tool ([d602252](https://github.com/dlhandsome/we-debug/commit/d6022529e95dd041539eb3cb43cc49c62787ba4d))
* **core:** added network plugin ([8e1db40](https://github.com/dlhandsome/we-debug/commit/8e1db40e3902a114732bf0e33eb4128247499ad3))
* **core:** JSON.stringify add indented spaces ([22fda74](https://github.com/dlhandsome/we-debug/commit/22fda74d962759f651cf951e9b5e6290b5034296))
* **core:** rule button name support ([945e37e](https://github.com/dlhandsome/we-debug/commit/945e37e0d92c17e645eebd07a20e86b8df414cdf))
* **core:** support launch option ([976b79e](https://github.com/dlhandsome/we-debug/commit/976b79e79ebcbae874fbdf5bf061f672ac9b6c7f))
* **core:** update plugin-network version ([45c3cd9](https://github.com/dlhandsome/we-debug/commit/45c3cd9af38376643129ece6ca1fb8cacfdfed23))
* **gulp-tool:** added entryFile require ([f35f53c](https://github.com/dlhandsome/we-debug/commit/f35f53caa50929fbdc6dbd5d8ee89dbeb8ca972f))
* **gulp-tool:** added gulp tool ([3967686](https://github.com/dlhandsome/we-debug/commit/396768607a3427f0465d271016196313c4c92fc0))
* **plugin-error:** added copy & clear rule ([4e18c56](https://github.com/dlhandsome/we-debug/commit/4e18c568a95d6e0ed8b0872ca13a67d6314c332e))
* **plugin-launcher:** added launcher plugin ([4a9cca9](https://github.com/dlhandsome/we-debug/commit/4a9cca94a4317512019387daed4f97953e14a6d6))
* **plugin-navigate:** added plugin-navigate plugin ([85d1e82](https://github.com/dlhandsome/we-debug/commit/85d1e829e1328a011d90ac05fc4598322b24562f))
* **plugin-navigate:** added plugin-navigate plugin ([d79b8ef](https://github.com/dlhandsome/we-debug/commit/d79b8ef29bc2177c3ca997dd814f77fd52f76690))
* JSON.stringify add indented spaces ([6ae5850](https://github.com/dlhandsome/we-debug/commit/6ae585011fa61ae7a5ab6977612723e62a9de5eb))
* **plugin-network:** network plugin support ([445556f](https://github.com/dlhandsome/we-debug/commit/445556fdd8baf893b063d9e515d933a5e45e530d))
* **plugin-vconsole:** added vconsole plugin ([9deded3](https://github.com/dlhandsome/we-debug/commit/9deded31feb576dc43b20197ee73d861eae81392))


### Performance Improvements

* **core:** perf ui-check moveArea position ([6c3f04b](https://github.com/dlhandsome/we-debug/commit/6c3f04b27c2091afb0ad8fdc3d90448e67bc8d1a))
* **plugin-error:** perf rule title ([4ffbcb0](https://github.com/dlhandsome/we-debug/commit/4ffbcb0bdc9b9eadc01466d049157c3610d39c87))

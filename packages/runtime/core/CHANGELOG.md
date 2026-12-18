# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [0.55.2](https://github.com/dlhandsome/we-debug/compare/v0.55.1...v0.55.2) (2026-12-18)


### Performance Improvements

* **appdata:** 开板后异步加载大数据 ([f0a4234](https://github.com/dlhandsome/we-debug/commit/f0a4234af32ddcd073e8d950eff78a7acd62dd29))





# [0.55.0](https://github.com/dlhandsome/we-debug/compare/v0.54.0...v0.55.0) (2026-12-18)

**Note:** Version bump only for package @we-debug/core





# [0.54.0](https://github.com/dlhandsome/we-debug/compare/v0.53.1...v0.54.0) (2026-12-08)


### Bug Fixes

* **core:** 启动事件回放单条失败不影响后续事件 ([198f1a3](https://github.com/dlhandsome/we-debug/commit/198f1a3e859bf71388835426515621dd64060862))
* **network:** 上报入口不可枚举并忽略无效 payload ([f4522e9](https://github.com/dlhandsome/we-debug/commit/f4522e9b174dcf2e58b565a6b0986394ca07958a))
* **network:** 无来源请求的记录不增加 source 字段 ([86e4bd6](https://github.com/dlhandsome/we-debug/commit/86e4bd6435f9061d3f80e9ae73b85f40bdc92ab6))


### Features

* **network:** 支持上报自定义来源的网络请求 ([5194f54](https://github.com/dlhandsome/we-debug/commit/5194f5488cadacd0a694e5cf06fa5e24973c3a18))





# [0.53.0](https://github.com/dlhandsome/we-debug/compare/v0.52.1...v0.53.0) (2026-12-02)


### Bug Fixes

* **compiler:** isolate lifecycle wrapping errors ([cdcc189](https://github.com/dlhandsome/we-debug/commit/cdcc189bfc567a4d87daf40675c6fbc2b1ea5bb7))
* **core:** keep loading when boot stub capture throws ([49a02aa](https://github.com/dlhandsome/we-debug/commit/49a02aaf4fd57f34d7332737e15cf61512d8613f))


### Features

* **core:** capture plugin lifecycle listeners and replay them on boot takeover ([278f44c](https://github.com/dlhandsome/we-debug/commit/278f44c42750c03902d2a617e73886bc6e94546d))





## [0.52.1](https://github.com/dlhandsome/we-debug/compare/v0.52.0...v0.52.1) (2026-12-02)


### Bug Fixes

* **core:** let boot stub own network hooking in subpackage mode ([51d66c4](https://github.com/dlhandsome/we-debug/commit/51d66c43ddbf0ceee6ede45dbcf12d1c9fd83a52))





# [0.52.0](https://github.com/dlhandsome/we-debug/compare/v0.51.1...v0.52.0) (2026-12-02)


### Bug Fixes

* **network:** preserve launch request records ([7bf84f0](https://github.com/dlhandsome/we-debug/commit/7bf84f089c3cc18556584d1f920d18776d94f86a))
* **network:** scope launch preservation to boot ([7e448f1](https://github.com/dlhandsome/we-debug/commit/7e448f1ff263f017d4603efdfc5083984c2c8b08))


### Features

* **core:** take over boot stub and replay early network and error events ([e4dc85f](https://github.com/dlhandsome/we-debug/commit/e4dc85f9fa32e1e4a3127a374d613b8616037d2f))





# [0.51.0](https://github.com/dlhandsome/we-debug/compare/v0.50.0...v0.51.0) (2026-12-01)


### Bug Fixes

* **core:** correct custom UI state handling ([749439d](https://github.com/dlhandsome/we-debug/commit/749439ddbf199bdb34f7e25f0e5109038768ba18))
* **core:** 跳转同步异常不 reject、面板重复添加去重 ([f534662](https://github.com/dlhandsome/we-debug/commit/f534662538cf74d6909a691bfcadf9724bdae8f9))


### Features

* **core:** 新增自定义 UI 插件运行时 API ([3718755](https://github.com/dlhandsome/we-debug/commit/371875548239361668b3605cb36cd13d94bbb347))
* **miniprogram:** responsive debug panel and floating launcher ([eb08b8c](https://github.com/dlhandsome/we-debug/commit/eb08b8c6b09faab4ad2cb4aa25ae0141c347c912))





# [0.50.0](https://github.com/dlhandsome/we-debug/compare/v0.49.2...v0.50.0) (2026-11-27)


### Features

* **api:** 新增 wx API 抓包面板 ([da85c30](https://github.com/dlhandsome/we-debug/commit/da85c30bbdd5d40b314b74d64dd22f1137157304))
* **network:** 新增 Chrome 风格的 Network 抓包面板 ([5e69881](https://github.com/dlhandsome/we-debug/commit/5e69881c74e24f5605fd5ef996f7b66f139d43bb))





## [0.49.2](https://github.com/dlhandsome/we-debug/compare/v0.49.1...v0.49.2) (2025-11-12)

**Note:** Version bump only for package @we-debug/core





## [0.49.1](https://github.com/dlhandsome/we-debug/compare/v0.49.0...v0.49.1) (2025-10-31)

**Note:** Version bump only for package @we-debug/core





# [0.49.0](https://github.com/dlhandsome/we-debug/compare/v0.48.0...v0.49.0) (2025-10-31)


### Features

* 添加文本编码器功能并更新相关引用 ([62c2267](https://github.com/dlhandsome/we-debug/commit/62c2267fa6bbe020a334d74f88b9e684516cba9c))





# [0.48.0](https://github.com/dlhandsome/we-debug/compare/v0.47.4...v0.48.0) (2025-10-31)


### Features

* 添加网络请求 API 处理逻辑 ([6c7e0c2](https://github.com/dlhandsome/we-debug/commit/6c7e0c2056ddbef155df0b71cc37023ed290db45))





# [0.47.0](https://github.com/dlhandsome/we-debug/compare/v0.46.1...v0.47.0) (2025-05-23)

**Note:** Version bump only for package @we-debug/core





## [0.46.1](https://github.com/dlhandsome/we-debug/compare/v0.46.0...v0.46.1) (2025-03-11)


### Bug Fixes

* **core:** added storage dependence ([eefa368](https://github.com/dlhandsome/we-debug/commit/eefa368ddf638e6d6fd24f2ddf86658c80699280))





# [0.46.0](https://github.com/dlhandsome/we-debug/compare/v0.45.2...v0.46.0) (2025-03-11)


### Features

* **core:** import storage plugin ([0183edf](https://github.com/dlhandsome/we-debug/commit/0183edfb920c46c2dfb0a16166832728c1064b75))





# [0.45.0](https://github.com/dlhandsome/we-debug/compare/v0.44.2...v0.45.0) (2025-03-11)


### Features

* support tableview ([26f8d0d](https://github.com/dlhandsome/we-debug/commit/26f8d0d0a3b42d7a63e900ad8b2ca09805edb2fb))





## [0.44.2](https://github.com/dlhandsome/we-debug/compare/v0.44.1...v0.44.2) (2025-03-10)

**Note:** Version bump only for package @we-debug/core





## [0.44.1](https://github.com/dlhandsome/we-debug/compare/v0.44.0...v0.44.1) (2025-03-10)


### Bug Fixes

* fixed addJsonView export ([84df0b1](https://github.com/dlhandsome/we-debug/commit/84df0b1f617f84973d760eeb50fbe89d92a4f334))





# [0.44.0](https://github.com/dlhandsome/we-debug/compare/v0.43.5...v0.44.0) (2025-03-10)


### Features

* support json view update ([12c0822](https://github.com/dlhandsome/we-debug/commit/12c0822fd4d1c87e893a0a61e087d8e5f2975a09))





## [0.43.4](https://github.com/dlhandsome/we-debug/compare/v0.43.3...v0.43.4) (2025-03-10)

**Note:** Version bump only for package @we-debug/core





## [0.43.3](https://github.com/dlhandsome/we-debug/compare/v0.43.2...v0.43.3) (2025-03-10)


### Bug Fixes

* fixed remove jsonview group ([4afd574](https://github.com/dlhandsome/we-debug/commit/4afd574ec7f1ac6712d00ea41b979c729825bd92))





## [0.43.2](https://github.com/dlhandsome/we-debug/compare/v0.43.1...v0.43.2) (2025-03-10)


### Bug Fixes

* fixed remove jsonview ([4e29877](https://github.com/dlhandsome/we-debug/commit/4e298770e2a6e55bbd6847e9ce9cb3ae046323a6))





## [0.43.1](https://github.com/dlhandsome/we-debug/compare/v0.43.0...v0.43.1) (2025-03-10)

**Note:** Version bump only for package @we-debug/core





# [0.43.0](https://github.com/dlhandsome/we-debug/compare/v0.42.6...v0.43.0) (2025-03-10)

**Note:** Version bump only for package @we-debug/core





# [0.42.0](https://github.com/dlhandsome/we-debug/compare/v0.41.0...v0.42.0) (2025-03-09)


### Features

* **miniprogram:** support jsonview ([09cf21c](https://github.com/dlhandsome/we-debug/commit/09cf21cf6d65af71c5bb823fc2ebe63e3c1c1d76))





# [0.41.0](https://github.com/dlhandsome/we-debug/compare/v0.40.2...v0.41.0) (2025-03-09)


### Features

* **core:** support jsonview ([57538d3](https://github.com/dlhandsome/we-debug/commit/57538d323858e53dc6fbcf02c976f7b5073a6ec6))





## [0.40.2](https://github.com/dlhandsome/we-debug/compare/v0.40.1...v0.40.2) (2025-03-07)

**Note:** Version bump only for package @we-debug/core





## [0.40.1](https://github.com/dlhandsome/we-debug/compare/v0.40.0...v0.40.1) (2025-03-07)

**Note:** Version bump only for package @we-debug/core





# [0.40.0](https://github.com/dlhandsome/we-debug/compare/v0.39.0...v0.40.0) (2025-03-07)


### Features

* added something ([d439b85](https://github.com/dlhandsome/we-debug/commit/d439b855a52687ec3e0d7cbfde021a847b33fbc6))





# [0.39.0](https://github.com/dlhandsome/we-debug/compare/v0.38.1...v0.39.0) (2025-03-07)


### Features

* **plugin-appdata:** support appdata ([6df8fe8](https://github.com/dlhandsome/we-debug/commit/6df8fe83cef9f5b4d41859754893697376dd9732))





# [0.38.0](https://github.com/dlhandsome/we-debug/compare/v0.37.4...v0.38.0) (2025-03-07)


### Features

* support private rule group ([7e3804f](https://github.com/dlhandsome/we-debug/commit/7e3804f49899882203c8456a1ea76b77581cc8b2))





## [0.37.4](https://github.com/dlhandsome/we-debug/compare/v0.37.3...v0.37.4) (2025-03-07)


### Bug Fixes

* fixed remove rule ([e3d6e69](https://github.com/dlhandsome/we-debug/commit/e3d6e69e0719f62f942590017f1692dcb1f9b192))





## [0.37.3](https://github.com/dlhandsome/we-debug/compare/v0.37.2...v0.37.3) (2025-02-19)

**Note:** Version bump only for package @we-debug/core





# [0.37.0](https://github.com/dlhandsome/we-debug/compare/v0.36.0...v0.37.0) (2024-11-25)


### Features

* 支持动态更新 group ([ff4c1a2](https://github.com/dlhandsome/we-debug/commit/ff4c1a20944b5fa3113383e361271f85062c9a4f))





# [0.36.0](https://github.com/dlhandsome/we-debug/compare/v0.35.0...v0.36.0) (2024-11-25)


### Features

* 添加规则时更新视图 ([f303b29](https://github.com/dlhandsome/we-debug/commit/f303b29a877cb20e6dae21cb3c055b9da560d2a6))





# [0.35.0](https://github.com/dlhandsome/we-debug/compare/v0.34.1...v0.35.0) (2024-11-13)

**Note:** Version bump only for package @we-debug/core





## [0.34.1](https://github.com/dlhandsome/we-debug/compare/v0.34.0...v0.34.1) (2024-10-12)

**Note:** Version bump only for package @we-debug/core





# [0.34.0](https://github.com/dlhandsome/we-debug/compare/v0.33.1...v0.34.0) (2024-10-12)

**Note:** Version bump only for package @we-debug/core





## [0.33.1](https://github.com/dlhandsome/we-debug/compare/v0.33.0...v0.33.1) (2024-10-12)

**Note:** Version bump only for package @we-debug/core





# [0.33.0](https://github.com/dlhandsome/we-debug/compare/v0.32.3...v0.33.0) (2024-08-08)

**Note:** Version bump only for package @we-debug/core





## [0.32.2](https://github.com/dlhandsome/we-debug/compare/v0.32.1...v0.32.2) (2024-06-24)

**Note:** Version bump only for package @we-debug/core





## [0.32.1](https://github.com/dlhandsome/we-debug/compare/v0.32.0...v0.32.1) (2024-06-24)

**Note:** Version bump only for package @we-debug/core





# [0.32.0](https://github.com/dlhandsome/we-debug/compare/v0.31.18...v0.32.0) (2024-06-24)


### Bug Fixes

* **core:** fixed types ([168ff8e](https://github.com/dlhandsome/we-debug/commit/168ff8ee9ad7c45fd6f300798b571f9c5261db75))





## [0.31.18](https://github.com/dlhandsome/we-debug/compare/v0.31.17...v0.31.18) (2024-06-21)

**Note:** Version bump only for package @we-debug/core





## [0.31.12](https://github.com/dlhandsome/we-debug/compare/v0.31.11...v0.31.12) (2024-01-19)

**Note:** Version bump only for package @we-debug/core





## [0.31.11](https://github.com/dlhandsome/we-debug/compare/v0.31.10...v0.31.11) (2024-01-19)

**Note:** Version bump only for package @we-debug/core





## [0.31.10](https://github.com/dlhandsome/we-debug/compare/v0.31.9...v0.31.10) (2024-01-18)


### Bug Fixes

* **core:** fixed types ([b6541d0](https://github.com/dlhandsome/we-debug/commit/b6541d055c1b8eddcc53cfb01303022afabe759a))
* **core:** fixed types export ([48e6672](https://github.com/dlhandsome/we-debug/commit/48e667217c602150db805020f61f771bc5324c10))





## [0.31.9](https://github.com/dlhandsome/we-debug/compare/v0.31.8...v0.31.9) (2024-01-18)

**Note:** Version bump only for package @we-debug/core





## [0.31.8](https://github.com/dlhandsome/we-debug/compare/v0.31.7...v0.31.8) (2024-01-18)


### Bug Fixes

* **miniprogram:** fixed optional option ([fe20449](https://github.com/dlhandsome/we-debug/commit/fe20449afb616f5c857c1767006fd6567c3fc2a9))





## [0.31.7](https://github.com/dlhandsome/we-debug/compare/v0.31.6...v0.31.7) (2024-01-18)

**Note:** Version bump only for package @we-debug/core





## [0.31.1](https://github.com/dlhandsome/we-debug/compare/v0.31.0...v0.31.1) (2024-01-03)


### Bug Fixes

* **core:** 修复引用报错问题 ([d45119d](https://github.com/dlhandsome/we-debug/commit/d45119dd4a508abd8f86810bf7133dee081fcd25))





# [0.31.0](https://github.com/dlhandsome/we-debug/compare/v0.30.1...v0.31.0) (2024-01-03)

**Note:** Version bump only for package @we-debug/core





# [0.30.0](https://github.com/dlhandsome/we-debug/compare/v0.29.7...v0.30.0) (2023-12-22)

**Note:** Version bump only for package @we-debug/core





## [0.29.6](https://github.com/dlhandsome/we-debug/compare/v0.29.5...v0.29.6) (2023-12-22)


### Bug Fixes

* **runtim:** 修复分类排序逻辑 ([ef6e558](https://github.com/dlhandsome/we-debug/commit/ef6e5582044a56024c5fd09940aed51300acf34d))





## [0.29.5](https://github.com/dlhandsome/we-debug/compare/v0.29.4...v0.29.5) (2023-12-22)


### Bug Fixes

* **runtim:** 修复分类排序逻辑 ([6eeb508](https://github.com/dlhandsome/we-debug/commit/6eeb50841182bdaeda781864db4f2202f954ec15))





## [0.29.3](https://github.com/dlhandsome/we-debug/compare/v0.29.2...v0.29.3) (2023-12-22)


### Bug Fixes

* **runtime:** 修复默认rule 展示逻辑 ([08dcdc0](https://github.com/dlhandsome/we-debug/commit/08dcdc0091e941534af7364e7c980a7994e5a577))





# [0.29.0](https://github.com/dlhandsome/we-debug/compare/v0.28.2...v0.29.0) (2023-12-22)

**Note:** Version bump only for package @we-debug/core





## [0.28.1](https://github.com/dlhandsome/we-debug/compare/v0.28.0...v0.28.1) (2023-12-22)


### Bug Fixes

* **runtime/core:** fixed typo ([7fa77ce](https://github.com/dlhandsome/we-debug/commit/7fa77cea624e643fb9e28e77e7dd3deb0b0a683a))





# [0.28.0](https://github.com/dlhandsome/we-debug/compare/v0.27.3...v0.28.0) (2023-12-21)

**Note:** Version bump only for package @we-debug/core





## [0.27.3](https://github.com/dlhandsome/we-debug/compare/v0.27.2...v0.27.3) (2023-12-21)

**Note:** Version bump only for package @we-debug/core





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

**Note:** Version bump only for package @we-debug/core





# [0.24.0](https://github.com/dlhandsome/we-debug/compare/v0.23.1...v0.24.0) (2023-12-21)

**Note:** Version bump only for package @we-debug/core





# [0.23.0](https://github.com/dlhandsome/we-debug/compare/v0.22.2...v0.23.0) (2023-12-20)

**Note:** Version bump only for package @we-debug/core





# [0.22.0](https://github.com/dlhandsome/we-debug/compare/v0.21.0...v0.22.0) (2023-12-19)

**Note:** Version bump only for package @we-debug/core





# [0.21.0](https://github.com/dlhandsome/we-debug/compare/v0.20.0...v0.21.0) (2023-12-12)

**Note:** Version bump only for package @we-debug/core





# [0.20.0](https://github.com/dlhandsome/we-debug/compare/v0.19.0...v0.20.0) (2023-12-12)

**Note:** Version bump only for package @we-debug/core





# [0.19.0](https://github.com/dlhandsome/we-debug/compare/v0.18.1...v0.19.0) (2023-11-01)

**Note:** Version bump only for package @we-debug/core





# [0.18.0](https://github.com/dlhandsome/we-debug/compare/v0.17.3...v0.18.0) (2023-08-18)

**Note:** Version bump only for package @we-debug/core





## [0.17.2](https://github.com/dlhandsome/we-debug/compare/v0.17.1...v0.17.2) (2022-03-01)

**Note:** Version bump only for package @we-debug/core





## [0.17.1](https://github.com/dlhandsome/we-debug/compare/v0.17.0...v0.17.1) (2022-03-01)

**Note:** Version bump only for package @we-debug/core





# [0.17.0](https://github.com/dlhandsome/we-debug/compare/v0.16.1...v0.17.0) (2021-08-02)


### Features

* **core:** 桥接数据支持 query 传递 ([28f40cf](https://github.com/dlhandsome/we-debug/commit/28f40cf9f53219b34f49fbe3d493e3226876b2bf))





# [0.16.0](https://github.com/dlhandsome/we-debug/compare/v0.15.0...v0.16.0) (2021-07-13)

**Note:** Version bump only for package @we-debug/core





# [0.15.0](https://github.com/dlhandsome/we-debug/compare/v0.14.3...v0.15.0) (2021-07-06)

**Note:** Version bump only for package @we-debug/core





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

**Note:** Version bump only for package @we-debug/core





# [0.12.0](https://github.com/dlhandsome/we-debug/compare/v0.11.0...v0.12.0) (2021-04-25)


### Features

* **core:** support styles ([fe4856e](https://github.com/dlhandsome/we-debug/commit/fe4856ebffbff3a655019b5cf04dd9a81057580d))
* **core:** support textOnly ([0aa2c8d](https://github.com/dlhandsome/we-debug/commit/0aa2c8d9d9c23de2c59939c29445c71c6ba42720))





# [0.11.0](https://github.com/dlhandsome/we-debug/compare/v0.10.5...v0.11.0) (2021-03-30)

**Note:** Version bump only for package @we-debug/core





## [0.10.5](https://github.com/dlhandsome/we-debug/compare/v0.10.4...v0.10.5) (2021-03-24)

**Note:** Version bump only for package @we-debug/core





## [0.10.4](https://github.com/dlhandsome/we-debug/compare/v0.10.3...v0.10.4) (2021-03-24)


### Bug Fixes

* fixed miniprogram npm import ([65fe03e](https://github.com/dlhandsome/we-debug/commit/65fe03ee3f74b241586096863cecbf992ef3cc1a))





## [0.10.3](https://github.com/dlhandsome/we-debug/compare/v0.10.2...v0.10.3) (2021-03-23)

**Note:** Version bump only for package @we-debug/core





## [0.10.2](https://github.com/dlhandsome/we-debug/compare/v0.10.1...v0.10.2) (2021-03-23)

**Note:** Version bump only for package @we-debug/core





## [0.10.1](https://github.com/dlhandsome/we-debug/compare/v0.10.0...v0.10.1) (2021-03-23)


### Bug Fixes

* **core:** fixed ui-check plugin import path ([b8a75d9](https://github.com/dlhandsome/we-debug/commit/b8a75d95838ba61750483c65f71499c187319b3f))





# [0.10.0](https://github.com/dlhandsome/we-debug/compare/v0.9.0...v0.10.0) (2020-12-17)


### Features

* 兼容gulp-mp-npm的bug ([cf44e09](https://github.com/dlhandsome/we-debug/commit/cf44e09850b332a8198504ad1d1c459e43fba893))





# [0.9.0](https://github.com/dlhandsome/we-debug/compare/v0.8.0...v0.9.0) (2020-12-16)


### Features

* **runtime/core:** added env file ([2ee73a9](https://github.com/dlhandsome/we-debug/commit/2ee73a9c0171a952ce84f03736791b7707a0b250))





# [0.8.0](https://github.com/dlhandsome/we-debug/compare/v0.7.0...v0.8.0) (2020-12-09)

**Note:** Version bump only for package @we-debug/core





# [0.7.0](https://github.com/dlhandsome/we-debug/compare/v0.6.4...v0.7.0) (2020-12-08)


### Bug Fixes

* **runtime/core:** fixed import path ([1a9a00a](https://github.com/dlhandsome/we-debug/commit/1a9a00a2f43098e2c43a355101e15cf3dec34e1d))


### Features

* **runtime/core:** support async event ([f1d45c0](https://github.com/dlhandsome/we-debug/commit/f1d45c05213f7c6864426453aa5008ce011b5efb))





## [0.6.2](https://github.com/dlhandsome/we-debug/compare/v0.6.1...v0.6.2) (2020-12-04)


### Bug Fixes

* **runtime/core:** 补充包描述文件依赖包 ([debcf9a](https://github.com/dlhandsome/we-debug/commit/debcf9a337b366bb9de183e1a0d07ea00159f2c3))





# [0.6.0](https://github.com/dlhandsome/we-debug/compare/v0.5.0...v0.6.0) (2020-11-25)


### Features

* **core:** fixed init api ([8b5a258](https://github.com/dlhandsome/we-debug/commit/8b5a258a046852e0c35f3f230c851cf25745ddc3))





# [0.5.0](https://github.com/dlhandsome/we-debug/compare/v0.4.4...v0.5.0) (2020-11-25)

**Note:** Version bump only for package @we-debug/core





## [0.4.4](https://github.com/dlhandsome/we-debug/compare/v0.4.3...v0.4.4) (2020-11-24)

**Note:** Version bump only for package @we-debug/core





## [0.4.2](https://github.com/dlhandsome/we-debug/compare/v0.4.1...v0.4.2) (2020-11-24)

**Note:** Version bump only for package @we-debug/core





## [0.4.1](https://github.com/dlhandsome/we-debug/compare/v0.4.0...v0.4.1) (2020-11-24)

**Note:** Version bump only for package @we-debug/core





# [0.4.0](https://github.com/dlhandsome/we-debug/compare/v0.3.7...v0.4.0) (2020-11-24)

**Note:** Version bump only for package @we-debug/core





## [0.3.7](https://github.com/dlhandsome/we-debug/compare/v0.3.6...v0.3.7) (2020-11-24)

**Note:** Version bump only for package @we-debug/core





## 0.3.6 (2020-11-24)

**Note:** Version bump only for package @we-debug/core

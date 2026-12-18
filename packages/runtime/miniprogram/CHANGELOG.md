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

* **miniprogram:** 来源去重不受对象原型属性影响 ([570dd6d](https://github.com/dlhandsome/we-debug/commit/570dd6d7c618ebc24139f5a89b7bcd1d6f17366a))
* **miniprogram:** 空来源 key 的列表与详情分类一致 ([6549738](https://github.com/dlhandsome/we-debug/commit/6549738de15d1ccf05e9129805791d1d44703e0a))


### Features

* **miniprogram:** Network 面板按请求来源筛选与展示 ([5d50584](https://github.com/dlhandsome/we-debug/commit/5d50584e9b1d54ab2b17ed95dcecd4b5b3e8a7b7))





## [0.53.1](https://github.com/dlhandsome/we-debug/compare/v0.53.0...v0.53.1) (2026-12-04)


### Bug Fixes

* **miniprogram:** tolerate missing default group before init in subpackage mode ([9868e10](https://github.com/dlhandsome/we-debug/commit/9868e1009ea202d48f65ca0c52487eaaddde53e9))





# [0.53.0](https://github.com/dlhandsome/we-debug/compare/v0.52.1...v0.53.0) (2026-12-02)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.52.1](https://github.com/dlhandsome/we-debug/compare/v0.52.0...v0.52.1) (2026-12-02)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.52.0](https://github.com/dlhandsome/we-debug/compare/v0.51.1...v0.52.0) (2026-12-02)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.51.1](https://github.com/dlhandsome/we-debug/compare/v0.51.0...v0.51.1) (2026-12-01)


### Bug Fixes

* **miniprogram:** keep arrow rule label in flow so long text wraps before it ([388c053](https://github.com/dlhandsome/we-debug/commit/388c053dccca8bda03fbb8b81755d6f0f7e39afa))
* **miniprogram:** reference host-empty in usingComponents so npm extractors bundle it ([7bb2c70](https://github.com/dlhandsome/we-debug/commit/7bb2c7073f62e90abec3f03fd175295ea7c66a3d))





# [0.51.0](https://github.com/dlhandsome/we-debug/compare/v0.50.0...v0.51.0) (2026-12-01)


### Bug Fixes

* **miniprogram:** guard unsupported page ids ([b433bd3](https://github.com/dlhandsome/we-debug/commit/b433bd3a6ff32dc13a909ced2bd2df1c6e72e9e5))
* **miniprogram:** 主组件卸载时正确解绑事件监听 ([f7a95ca](https://github.com/dlhandsome/we-debug/commit/f7a95cabc8089867b797b66d2a4e426634178973))


### Features

* **miniprogram:** responsive debug panel and floating launcher ([eb08b8c](https://github.com/dlhandsome/we-debug/commit/eb08b8c6b09faab4ad2cb4aa25ae0141c347c912))
* **miniprogram:** 新增插件宿主抽象节点与 UI Behavior ([461b3db](https://github.com/dlhandsome/we-debug/commit/461b3dbb49b06423e9a285500b38d8658cb23ba1))





# [0.50.0](https://github.com/dlhandsome/we-debug/compare/v0.49.2...v0.50.0) (2026-11-27)


### Features

* **api:** 新增 wx API 抓包面板 ([da85c30](https://github.com/dlhandsome/we-debug/commit/da85c30bbdd5d40b314b74d64dd22f1137157304))
* **network:** 新增 Chrome 风格的 Network 抓包面板 ([5e69881](https://github.com/dlhandsome/we-debug/commit/5e69881c74e24f5605fd5ef996f7b66f139d43bb))





## [0.49.2](https://github.com/dlhandsome/we-debug/compare/v0.49.1...v0.49.2) (2025-11-12)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.49.1](https://github.com/dlhandsome/we-debug/compare/v0.49.0...v0.49.1) (2025-10-31)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.49.0](https://github.com/dlhandsome/we-debug/compare/v0.48.0...v0.49.0) (2025-10-31)


### Features

* 添加文本编码器功能并更新相关引用 ([62c2267](https://github.com/dlhandsome/we-debug/commit/62c2267fa6bbe020a334d74f88b9e684516cba9c))





# [0.48.0](https://github.com/dlhandsome/we-debug/compare/v0.47.4...v0.48.0) (2025-10-31)

**Note:** Version bump only for package @we-debug/miniprogram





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

**Note:** Version bump only for package @we-debug/miniprogram





# [0.46.0](https://github.com/dlhandsome/we-debug/compare/v0.45.2...v0.46.0) (2025-03-11)


### Bug Fixes

* fixed tableview update event ([a6adc1c](https://github.com/dlhandsome/we-debug/commit/a6adc1c3768430c184aa898deb5110eb8555fced))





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

**Note:** Version bump only for package @we-debug/miniprogram





## [0.44.1](https://github.com/dlhandsome/we-debug/compare/v0.44.0...v0.44.1) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.44.0](https://github.com/dlhandsome/we-debug/compare/v0.43.5...v0.44.0) (2025-03-10)


### Features

* **miniprogram:** added table view ([d9ddefa](https://github.com/dlhandsome/we-debug/commit/d9ddefa1e7590a9f0ccb161523587cc710b519a3))





## [0.43.5](https://github.com/dlhandsome/we-debug/compare/v0.43.4...v0.43.5) (2025-03-10)


### Bug Fixes

* fixed group refresh ([69b560f](https://github.com/dlhandsome/we-debug/commit/69b560f40afbfe00b55842f3f77f526356be19db))





## [0.43.4](https://github.com/dlhandsome/we-debug/compare/v0.43.3...v0.43.4) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.43.3](https://github.com/dlhandsome/we-debug/compare/v0.43.2...v0.43.3) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.43.2](https://github.com/dlhandsome/we-debug/compare/v0.43.1...v0.43.2) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.43.1](https://github.com/dlhandsome/we-debug/compare/v0.43.0...v0.43.1) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.43.0](https://github.com/dlhandsome/we-debug/compare/v0.42.6...v0.43.0) (2025-03-10)

**Note:** Version bump only for package @we-debug/miniprogram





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

**Note:** Version bump only for package @we-debug/miniprogram





## [0.40.2](https://github.com/dlhandsome/we-debug/compare/v0.40.1...v0.40.2) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.40.1](https://github.com/dlhandsome/we-debug/compare/v0.40.0...v0.40.1) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.40.0](https://github.com/dlhandsome/we-debug/compare/v0.39.0...v0.40.0) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.39.0](https://github.com/dlhandsome/we-debug/compare/v0.38.1...v0.39.0) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.38.1](https://github.com/dlhandsome/we-debug/compare/v0.38.0...v0.38.1) (2025-03-07)


### Bug Fixes

* fixed search input ([728f841](https://github.com/dlhandsome/we-debug/commit/728f8414962bf6b28e639ece8e981652481e4f3a))





# [0.38.0](https://github.com/dlhandsome/we-debug/compare/v0.37.4...v0.38.0) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.37.4](https://github.com/dlhandsome/we-debug/compare/v0.37.3...v0.37.4) (2025-03-07)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.37.3](https://github.com/dlhandsome/we-debug/compare/v0.37.2...v0.37.3) (2025-02-19)

**Note:** Version bump only for package @we-debug/miniprogram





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

**Note:** Version bump only for package @we-debug/miniprogram





# [0.34.0](https://github.com/dlhandsome/we-debug/compare/v0.33.1...v0.34.0) (2024-10-12)


### Features

* **router:** 菜单界面展示页面路径 & 参数 ([bf03097](https://github.com/dlhandsome/we-debug/commit/bf03097fcae7fa0c43c90627b7278e4dbcb7555e))





## [0.33.1](https://github.com/dlhandsome/we-debug/compare/v0.33.0...v0.33.1) (2024-10-12)


### Bug Fixes

* **miniprogram:** remove useless package ([1714747](https://github.com/dlhandsome/we-debug/commit/17147476637c8c16fe108ce9d4fe2b47659a8575))





# [0.33.0](https://github.com/dlhandsome/we-debug/compare/v0.32.3...v0.33.0) (2024-08-08)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.32.3](https://github.com/dlhandsome/we-debug/compare/v0.32.2...v0.32.3) (2024-07-10)


### Bug Fixes

* **miniprogram:** 修复mask 组件报错问题 ([837f016](https://github.com/dlhandsome/we-debug/commit/837f016de1baa3e65a0a22098a07251d29d2eeb0))





## [0.32.2](https://github.com/dlhandsome/we-debug/compare/v0.32.1...v0.32.2) (2024-06-24)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.32.1](https://github.com/dlhandsome/we-debug/compare/v0.32.0...v0.32.1) (2024-06-24)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.32.0](https://github.com/dlhandsome/we-debug/compare/v0.31.18...v0.32.0) (2024-06-24)


### Features

* 自定义 tabbar 模式下使用 自定义 mask ([154085b](https://github.com/dlhandsome/we-debug/commit/154085b9b6e2468fa44ff701f1925519d82fe6d5))





## [0.31.18](https://github.com/dlhandsome/we-debug/compare/v0.31.17...v0.31.18) (2024-06-21)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.15](https://github.com/dlhandsome/we-debug/compare/v0.31.14...v0.31.15) (2024-05-08)


### Bug Fixes

* 修复 option chain 兼容性问题 ([c3260c9](https://github.com/dlhandsome/we-debug/commit/c3260c9ca752ff83b83eec8868d5b3f71f8f08b3))





## [0.31.14](https://github.com/dlhandsome/we-debug/compare/v0.31.13...v0.31.14) (2024-03-26)


### Bug Fixes

* 修复多页面时，新页面打开we-debug后，页面栈中其他页面we-debug被异常打开的问题 ([4c4f9eb](https://github.com/dlhandsome/we-debug/commit/4c4f9eb0c2765cd1676d261574259898f57549ad))





## [0.31.13](https://github.com/dlhandsome/we-debug/compare/v0.31.12...v0.31.13) (2024-01-30)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.12](https://github.com/dlhandsome/we-debug/compare/v0.31.11...v0.31.12) (2024-01-19)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.11](https://github.com/dlhandsome/we-debug/compare/v0.31.10...v0.31.11) (2024-01-19)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.10](https://github.com/dlhandsome/we-debug/compare/v0.31.9...v0.31.10) (2024-01-18)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.9](https://github.com/dlhandsome/we-debug/compare/v0.31.8...v0.31.9) (2024-01-18)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.8](https://github.com/dlhandsome/we-debug/compare/v0.31.7...v0.31.8) (2024-01-18)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.7](https://github.com/dlhandsome/we-debug/compare/v0.31.6...v0.31.7) (2024-01-18)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.31.2](https://github.com/dlhandsome/we-debug/compare/v0.31.1...v0.31.2) (2024-01-03)


### Bug Fixes

* **miniprogram:** 修复按钮样式 ([993e95b](https://github.com/dlhandsome/we-debug/commit/993e95bc4215d0f96a489440012a5a047652dc54))





## [0.31.1](https://github.com/dlhandsome/we-debug/compare/v0.31.0...v0.31.1) (2024-01-03)

**Note:** Version bump only for package @we-debug/miniprogram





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

**Note:** Version bump only for package @we-debug/miniprogram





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





# [0.28.0](https://github.com/dlhandsome/we-debug/compare/v0.27.3...v0.28.0) (2023-12-21)


### Features

* **runtime/miniprogram:** 新增分类 ([2a12a29](https://github.com/dlhandsome/we-debug/commit/2a12a29eb5c576c9a03030057a5edad45f8b10d6))





## [0.27.3](https://github.com/dlhandsome/we-debug/compare/v0.27.2...v0.27.3) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.27.2](https://github.com/dlhandsome/we-debug/compare/v0.27.1...v0.27.2) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.27.1](https://github.com/dlhandsome/we-debug/compare/v0.27.0...v0.27.1) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.27.0](https://github.com/dlhandsome/we-debug/compare/v0.26.0...v0.27.0) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.26.0](https://github.com/dlhandsome/we-debug/compare/v0.25.0...v0.26.0) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.25.0](https://github.com/dlhandsome/we-debug/compare/v0.24.1...v0.25.0) (2023-12-21)

**Note:** Version bump only for package @we-debug/miniprogram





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

**Note:** Version bump only for package @we-debug/miniprogram





# [0.19.0](https://github.com/dlhandsome/we-debug/compare/v0.18.1...v0.19.0) (2023-11-01)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.18.0](https://github.com/dlhandsome/we-debug/compare/v0.17.3...v0.18.0) (2023-08-18)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.17.3](https://github.com/dlhandsome/we-debug/compare/v0.17.2...v0.17.3) (2022-03-02)


### Bug Fixes

* **miniprogram:** 修复组件在 attach 阶段数据更新的问题 ([ca98e2d](https://github.com/dlhandsome/we-debug/commit/ca98e2d8a6696c0243253e0dbd3ecce2d39abef5))





## [0.17.2](https://github.com/dlhandsome/we-debug/compare/v0.17.1...v0.17.2) (2022-03-01)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.17.1](https://github.com/dlhandsome/we-debug/compare/v0.17.0...v0.17.1) (2022-03-01)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.17.0](https://github.com/dlhandsome/we-debug/compare/v0.16.1...v0.17.0) (2021-08-02)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.16.0](https://github.com/dlhandsome/we-debug/compare/v0.15.0...v0.16.0) (2021-07-13)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.15.0](https://github.com/dlhandsome/we-debug/compare/v0.14.3...v0.15.0) (2021-07-06)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.14.3](https://github.com/dlhandsome/we-debug/compare/v0.14.2...v0.14.3) (2021-07-01)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.14.2](https://github.com/dlhandsome/we-debug/compare/v0.14.1...v0.14.2) (2021-07-01)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.14.1](https://github.com/dlhandsome/we-debug/compare/v0.14.0...v0.14.1) (2021-07-01)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.14.0](https://github.com/dlhandsome/we-debug/compare/v0.13.0...v0.14.0) (2021-07-01)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.13.0](https://github.com/dlhandsome/we-debug/compare/v0.12.2...v0.13.0) (2021-06-30)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.12.2](https://github.com/dlhandsome/we-debug/compare/v0.12.1...v0.12.2) (2021-05-10)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.12.1](https://github.com/dlhandsome/we-debug/compare/v0.12.0...v0.12.1) (2021-04-25)


### Bug Fixes

* **miniprogram:** fixed badge styles ([3e47e3b](https://github.com/dlhandsome/we-debug/commit/3e47e3b420a9d7c7080b9b00da0d11e292060da6))





# [0.12.0](https://github.com/dlhandsome/we-debug/compare/v0.11.0...v0.12.0) (2021-04-25)


### Features

* **miniprogram:** support textOnly ([f43abe6](https://github.com/dlhandsome/we-debug/commit/f43abe660a43dfda8b4e85d6c1734d6311ceedb6))





# [0.11.0](https://github.com/dlhandsome/we-debug/compare/v0.10.5...v0.11.0) (2021-03-30)


### Features

* reduce logo size ([712e748](https://github.com/dlhandsome/we-debug/commit/712e748f8872181d77037b254d2e662c89ef1819))





## [0.10.5](https://github.com/dlhandsome/we-debug/compare/v0.10.4...v0.10.5) (2021-03-24)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.10.4](https://github.com/dlhandsome/we-debug/compare/v0.10.3...v0.10.4) (2021-03-24)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.10.3](https://github.com/dlhandsome/we-debug/compare/v0.10.2...v0.10.3) (2021-03-23)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.10.2](https://github.com/dlhandsome/we-debug/compare/v0.10.1...v0.10.2) (2021-03-23)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.10.1](https://github.com/dlhandsome/we-debug/compare/v0.10.0...v0.10.1) (2021-03-23)


### Performance Improvements

* **miniprogram:** compress logo size ([dd976ac](https://github.com/dlhandsome/we-debug/commit/dd976ac96eb4c6b39a8705aa87af0080aa2138d0))





# [0.10.0](https://github.com/dlhandsome/we-debug/compare/v0.9.0...v0.10.0) (2020-12-17)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.9.0](https://github.com/dlhandsome/we-debug/compare/v0.8.0...v0.9.0) (2020-12-16)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.8.0](https://github.com/dlhandsome/we-debug/compare/v0.7.0...v0.8.0) (2020-12-09)


### Features

* **runtime/miniprogram:** added logo ([f0afd51](https://github.com/dlhandsome/we-debug/commit/f0afd51cc5b633c7547828bfe8464c2d358ea3fb))





# [0.7.0](https://github.com/dlhandsome/we-debug/compare/v0.6.4...v0.7.0) (2020-12-08)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.6.4](https://github.com/dlhandsome/we-debug/compare/v0.6.3...v0.6.4) (2020-12-07)


### Bug Fixes

* **runtime/miniprogram:** fixed mask component ([e6497e1](https://github.com/dlhandsome/we-debug/commit/e6497e1936071cefc5dec7a889e906cf84337f02))





## [0.6.3](https://github.com/dlhandsome/we-debug/compare/v0.6.2...v0.6.3) (2020-12-04)


### Bug Fixes

* **runtime/miniprogram:** support multiple slots ([dc1a86c](https://github.com/dlhandsome/we-debug/commit/dc1a86ca03533150bb1a99b69dfb19b8343c0388))





## [0.6.2](https://github.com/dlhandsome/we-debug/compare/v0.6.1...v0.6.2) (2020-12-04)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.6.1](https://github.com/dlhandsome/we-debug/compare/v0.6.0...v0.6.1) (2020-11-25)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.6.0](https://github.com/dlhandsome/we-debug/compare/v0.5.0...v0.6.0) (2020-11-25)


### Features

* **core:** fixed init api ([8b5a258](https://github.com/dlhandsome/we-debug/commit/8b5a258a046852e0c35f3f230c851cf25745ddc3))





# [0.5.0](https://github.com/dlhandsome/we-debug/compare/v0.4.4...v0.5.0) (2020-11-25)


### Features

* **miniprogram:** add entry file ([bf071c3](https://github.com/dlhandsome/we-debug/commit/bf071c3cdb3ff372ea9820681015f8960200fb16))





## [0.4.4](https://github.com/dlhandsome/we-debug/compare/v0.4.3...v0.4.4) (2020-11-24)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.4.3](https://github.com/dlhandsome/we-debug/compare/v0.4.2...v0.4.3) (2020-11-24)


### Bug Fixes

* **miniprogram:** fixed ui-check dependence ([5505e34](https://github.com/dlhandsome/we-debug/commit/5505e34ca987f8de998740417a7b912f0af95990))





## [0.4.2](https://github.com/dlhandsome/we-debug/compare/v0.4.1...v0.4.2) (2020-11-24)

**Note:** Version bump only for package @we-debug/miniprogram





## [0.4.1](https://github.com/dlhandsome/we-debug/compare/v0.4.0...v0.4.1) (2020-11-24)

**Note:** Version bump only for package @we-debug/miniprogram





# [0.4.0](https://github.com/dlhandsome/we-debug/compare/v0.3.7...v0.4.0) (2020-11-24)


### Features

* **miniprogram:** add package ([cd06c00](https://github.com/dlhandsome/we-debug/commit/cd06c00c01dc040d6dd550b783dbe26513becde8))

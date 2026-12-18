# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.55.0](https://github.com/dlhandsome/we-debug/compare/v0.54.0...v0.55.0) (2026-12-18)

**Note:** Version bump only for package @we-debug/compiler-core





# [0.54.0](https://github.com/dlhandsome/we-debug/compare/v0.53.1...v0.54.0) (2026-12-08)


### Bug Fixes

* **network:** 上报入口不可枚举并忽略无效 payload ([f4522e9](https://github.com/dlhandsome/we-debug/commit/f4522e9b174dcf2e58b565a6b0986394ca07958a))


### Features

* **compiler-core:** 启动桩提供自定义网络请求上报入口 ([707c102](https://github.com/dlhandsome/we-debug/commit/707c102baa48ef99e203263c3e4a61f5c3fff2b2))





# [0.53.0](https://github.com/dlhandsome/we-debug/compare/v0.52.1...v0.53.0) (2026-12-02)


### Bug Fixes

* **compiler:** deliver each replayed lifecycle event to a listener once ([1524901](https://github.com/dlhandsome/we-debug/commit/1524901832157616801a04eed9092baded3dfca8))
* **compiler:** isolate lifecycle wrapping errors ([cdcc189](https://github.com/dlhandsome/we-debug/commit/cdcc189bfc567a4d87daf40675c6fbc2b1ea5bb7))


### Features

* **compiler:** record and replay page lifecycle events in subpackage stub ([c0a96bc](https://github.com/dlhandsome/we-debug/commit/c0a96bc9566916995eba1a006e833e59ac4e4c54))





# [0.52.0](https://github.com/dlhandsome/we-debug/compare/v0.51.1...v0.52.0) (2026-12-02)


### Bug Fixes

* resolve subpackage UI plugin host ([0c73838](https://github.com/dlhandsome/we-debug/commit/0c73838496548038dade71630038e7df09c5c10b))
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


### Features

* **compiler-core:** collect npm package outputs for subpackage ([28a1aed](https://github.com/dlhandsome/we-debug/commit/28a1aed5c603154f7f30a3b2c94c2377ac706b74))
* **compiler-core:** generate boot stub that buffers early network and error events ([60fed40](https://github.com/dlhandsome/we-debug/commit/60fed408457785be3208c89ccdcbb212a04ba994))
* **compiler-core:** relocate entry directory and rewrite module paths ([7aada14](https://github.com/dlhandsome/we-debug/commit/7aada14151061497de5201da59151d93e0c5fb51))
* **compiler-core:** support subpackage injection mode ([de1226e](https://github.com/dlhandsome/we-debug/commit/de1226ee86becb530760a4c8131244b19bc75bc6))





# [0.51.0](https://github.com/dlhandsome/we-debug/compare/v0.50.0...v0.51.0) (2026-12-01)


### Bug Fixes

* **compiler-core:** harden UI plugin compilation ([ecad19d](https://github.com/dlhandsome/we-debug/commit/ecad19d4c749eeca69562f67841b9c511700b262))
* **compiler-core:** 增量注入时保证清单顺序并为已有标签补 generic ([08a0eb7](https://github.com/dlhandsome/we-debug/commit/08a0eb79c67a7b0516061328f34d3ffb2e51124e))
* **compiler-core:** 恢复 beforeInit 在插件注册前执行的顺序 ([0c10c90](https://github.com/dlhandsome/we-debug/commit/0c10c90c8441e04d054db953e19dc2d464256f3c))
* **gulp-tool:** 初始化钩子沿用流中的首个文件 ([8e0fe23](https://github.com/dlhandsome/we-debug/commit/8e0fe2320c392647e7833a4ef1f7634c2b4400d8))


### Features

* **compiler:** let UI plugin panels fill the debug panel body ([a7af2b4](https://github.com/dlhandsome/we-debug/commit/a7af2b43671b0aeaac9674da5e4242a04edfed5a))
* **compiler-core:** 支持 UI 插件发现、宿主与清单生成 ([32bf67b](https://github.com/dlhandsome/we-debug/commit/32bf67be331822eef263f070a6a42a3bec9449a0))

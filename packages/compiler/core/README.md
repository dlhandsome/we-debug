# @we-debug/compiler-core

we-debug 编译注入核心逻辑，由 [`@we-debug/cli`](../cli) 与 [`@we-debug/gulp-tool`](../gulp-tool) 共用。一般不需要直接依赖本包。

如需在自定义构建流程中逐文件注入，可以直接使用 `Injector`：

```javascript
const { Injector, VirtualFile } = require('@we-debug/compiler-core');

const injector = new Injector({ baseDir: 'src' });
injector.init();

const file = new VirtualFile({ base: injector.options.baseDir, path: absPath, contents: buffer });
injector.transform(file);
```

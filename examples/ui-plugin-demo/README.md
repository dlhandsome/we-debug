# UI 插件与 AppData 压测 Demo

在仓库根目录构建，然后在微信开发者工具中打开 `examples/ui-plugin-demo`，小程序根目录由项目配置指向 `dist/`。

```bash
npm install
npm run bootstrap
npm run build
npm --prefix examples/ui-plugin-demo install
npm --prefix examples/ui-plugin-demo run build
```

## 复现 AppData 大数据场景

1. 在首页点 **加载 AppData 压测数据（Page.data）**。Demo 按需生成约 16 MiB 的数据，包含 2 万条记录、5 万项数组、1 万字段对象和 32 层嵌套树。整份数据留在 `Page.data.appDataStress`。Demo 直接设置这个字段以避免用一次超大的 `setData` 准备数据，不代表业务应这样更新 WXML。
2. 点悬浮球，分开记录面板外壳出现和 AppData 首批字段可见的时刻。也可以先停在 Console，再切到 AppData，观察切组到首批字段可见的耗时。
3. 展开 `appDataStress.records` 或 `appDataStress.longArray`，检查数字下标、展开状态和字段对齐。下方浅灰色带下划线的 `show more` 每次追加最多 200 个可见行，已显示的内容不会被替换。
4. 关板后可以切换到 **加载逻辑层压测数据（对照）**，用同一份数据复测。该模式把数据放在页面实例上，由 `getLogicData` 读取，不计入 `Page.data` 场景的成绩。再次点当前模式的按钮可清除数据。

开发者工具的全量数据同步可能让外壳本身仍然卡顿，即使 AppData 尚未读数。比较结果时注明数据模式和运行环境；模拟器耗时不能代替真机测量。

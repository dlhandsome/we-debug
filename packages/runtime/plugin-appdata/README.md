# `@we-debug/plugin-appdata`

从 `0.55.2` 起，AppData 默认按需读取当前页完整的 `Page.data`，不改业务的数据存放方式。面板先展示外壳，AppData 分组可见时再异步读取首批字段。树里的数组项使用数字下标；超出 200 个可见行时，点击末行下的 `show more` 追加下一批，保留已经显示的内容。

通过 `weDebug.init({ plugin: { appData: ... } })` 配置。AppData 默认开启，传 `false` 关闭。`editable` 默认 `true`，提交页面字段时通过页面的 `setData` 回写；`expandLevel` 默认 `1`，显示第一层字段并折叠嵌套容器。

微信开发者工具自身的整页数据同步不受这次延迟加载机制控制，即使没切到 AppData 也可能影响开板。要区分这部分耗时和 AppData 首批字段加载，可用仓库中的 [AppData 压测 Demo](https://github.com/dlhandsome/we-debug/tree/master/examples/ui-plugin-demo) 对照；模拟器耗时不能代替真机测量。

## 查看逻辑层大对象

对不参与 WXML 渲染的列表、接口原始响应或缓存，可以保存在页面实例上，通过 `getLogicData` 让 AppData 展示它们：

```js
weDebug.init({
  plugin: {
    appData: {
      getLogicData: page => page._debugData
    }
  }
});

// 页面方法内：仅供逻辑层使用，不放到 this.data。
this._debugData = { rawResponse };
```

回调应返回页面上持有的普通可变对象（没有数据时可返回 `undefined`）。同名字段以 `Page.data` 为准；编辑逻辑层字段只写回该对象，不触发页面 `setData`。

逻辑层对象本身不属于 `Page.data`，不会随整页 `Page.data` 同步。业务必须保留在 `Page.data` 的字段无需迁移；业务模板依赖的数据继续通过 `setData` 更新。

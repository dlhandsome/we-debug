# `@we-debug/plugin-appdata`

AppData 默认保留并按需读取当前页的 `Page.data`。调试面板先展示外壳；AppData 分组可见时再异步加载首批字段，编辑时通过页面的 `setData` 回写。微信开发者工具自身的整页数据同步不受这一延迟加载机制控制。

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

此方式能让大对象避开微信开发者工具的整页 AppData 同步。已经放在 `Page.data` 的大字段仍可能被工具同步；业务模板需要的内容应继续通过 `setData` 更新。

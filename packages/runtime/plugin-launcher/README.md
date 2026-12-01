# we-debug launcher plugin

we-debug 启动器插件

## 安装

这是一个 we-debug 内置插件，开发者无需额外安装

## 使用

```javascript
import weDebug from '@we-debug/core/libs/index'

// 通过 init 方法初始化启动器
weDebug.init({
  launcher : { 
    // 启动器配置
  }
})
```

## 交互

默认以悬浮球展示：

- 点击打开调试面板
- 拖动时限制在屏幕安全区内，松手后吸附到最近的左右边缘，位置会缓存，切换页面或重启后保持
- 闲置 3 秒后半透明并向边缘缩进一半，触摸后恢复
- 启用 error 插件时，出现新错误会点亮悬浮球红点，不再单独展示 error 胶囊；打开面板会自动切到「系统」分组
- 任意插件可通过 `weDebug.showLauncherDot(key, { group })` 点亮红点并指定打开面板时定位的分组，见 [API 文档](../../../docs/api.md)

## 配置

参数 | 说明 |  类型 | 默认值 | 版本
-|-|-|-|-|
type | 展示形态，`launcher` 为悬浮球，`default` 为旧版胶囊 | string | `launcher` | - |
show	 | 是否展示 | boolean | `true` | - |
draggable | 是否可拖拽 | boolean | `true` | - |
position | 初始位置，`left` 存在时贴左边，否则贴右边；`top` / `bottom` 决定纵向位置 | object | `{ right: 10, bottom: 20 }` | - |
key | 名称，仅 `type: 'default'` 时生效 | string \| number | `debug` | - |
value | 值，仅 `type: 'default'` 时生效 | string \| number | `调试胶囊` | - |
color | 启动器颜色，仅 `type: 'default'` 时生效 | string | `brightgreen` | - |

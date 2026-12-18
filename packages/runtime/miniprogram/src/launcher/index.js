import Debug from '@we-debug/core';

const store = Debug.store;
const { isFunc } = Debug.util;

// 与 less/launcher.less 中 @launcher-size 保持一致
const SIZE = 44;
const EDGE_GAP = 12;
const DEFAULT_BOTTOM = 20;
const IDLE_DELAY = 3000;
// 位移超过该值视为拖动，松手后不触发点击
const TAP_SLOP = 4;

const positionCache = Debug.createCache('__wedebug_launcher_position__');

const resolve = v => (isFunc(v) ? v() : v);

const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

const getWindow = () => {
  try {
    return wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  } catch (e) {
    return store.sys.get();
  }
};

const getTopRange = win => {
  const { windowHeight, screenHeight, safeArea } = win;
  const bottomInset = safeArea && screenHeight ? Math.max(0, screenHeight - safeArea.bottom) : 0;
  return [EDGE_GAP, windowHeight - SIZE - EDGE_GAP - bottomInset];
};

Component({
  properties: {
    config: {
      type: Object,
      value: {}
    }
  },
  observers: {
    'config.id'(id) {
      this.removeListeners();
      if (id !== undefined) {
        this.addListeners(id);
      }
    },
    'config.show'(v) {
      this.setData({ show: !!resolve(v) });
    },
    'config.position'() {
      this.layout();
    }
  },
  data: {
    show: false,
    dot: false,
    left: 0,
    top: 0,
    side: 'right',
    idle: false,
    dragging: false,
    ready: false
  },
  methods: {
    getInitialPosition(win) {
      const cached = positionCache.get();
      if (cached && cached.side) {
        return cached;
      }
      const p = this.properties.config.position || {};
      const left = resolve(p.left);
      const top = resolve(p.top);
      const bottom = resolve(p.bottom);
      return {
        side: left !== undefined ? 'left' : 'right',
        top: top !== undefined ? top : win.windowHeight - SIZE - (bottom !== undefined ? bottom : DEFAULT_BOTTOM)
      };
    },
    layout() {
      const win = getWindow();
      const { side, top } = this.getInitialPosition(win);
      this.snapTo(side, top, win);
    },
    snapTo(side, top, win = getWindow()) {
      const [minTop, maxTop] = getTopRange(win);
      this.setData({
        side,
        top: Math.round(clamp(top, minTop, maxTop)),
        left: side === 'left' ? EDGE_GAP : win.windowWidth - SIZE - EDGE_GAP,
        dragging: false,
        ready: true
      });
    },
    wake() {
      clearTimeout(this._idleTimer);
      if (this.data.idle) {
        this.setData({ idle: false });
      }
    },
    scheduleIdle() {
      clearTimeout(this._idleTimer);
      this._idleTimer = setTimeout(() => this.setData({ idle: true }), IDLE_DELAY);
    },
    touchStartHandler(e) {
      clearTimeout(this._idleTimer);
      this._moved = false;
      if (this.properties.config.draggable === false) {
        this._touch = null;
        return;
      }
      const t = e.touches[0];
      this._touch = { x: t.clientX, y: t.clientY, left: this.data.left, top: this.data.top, win: getWindow() };
    },
    touchMoveHandler(e) {
      const start = this._touch;
      if (!start) return;
      const t = e.touches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (!this._moved && Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP) return;
      this._moved = true;
      const [minTop, maxTop] = getTopRange(start.win);
      this.setData({
        idle: false,
        dragging: true,
        left: clamp(start.left + dx, 0, start.win.windowWidth - SIZE),
        top: clamp(start.top + dy, minTop, maxTop)
      });
    },
    touchEndHandler() {
      const start = this._touch;
      this._touch = null;
      if (start && this._moved) {
        const side = this.data.left + SIZE / 2 < start.win.windowWidth / 2 ? 'left' : 'right';
        this.snapTo(side, this.data.top, start.win);
        positionCache.set({ side, top: this.data.top });
      }
      this.scheduleIdle();
    },
    tapHandler() {
      if (this._moved) {
        this._moved = false;
        return;
      }
      const handler = this.properties.config.handler;
      const open = () => {
        this.wake();
        if (handler && isFunc(handler.bindTap)) handler.bindTap.call(this);
      };
      // 遮罩、悬浮球和当前面板一起渲染，避免开板时多次跨层同步。
      if (typeof this.groupSetData === 'function') this.groupSetData(open);
      else open();
      this.scheduleIdle();
    },
    emit(opt = {}) {
      if (opt.show !== undefined) {
        this.setData({ show: !!resolve(opt.show) });
      }
    },
    setDot(dot) {
      this.setData({ dot });
    },
    addListeners(id) {
      this._emitKey = `debug:badge-${id}:emit`;
      this._onEmit = this.emit.bind(this);
      store.event.on(this._emitKey, this._onEmit);
    },
    removeListeners() {
      if (this._onEmit) {
        store.event.off(this._emitKey, this._onEmit);
        this._onEmit = null;
      }
    }
  },
  lifetimes: {
    attached() {
      this.layout();
      this.scheduleIdle();
      this.setDot(Debug.hasLauncherDot());
      this._onDotUpdate = this.setDot.bind(this);
      store.event.on(Debug.LAUNCHER_DOT_UPDATE, this._onDotUpdate);
    },
    detached() {
      clearTimeout(this._idleTimer);
      this.removeListeners();
      store.event.off(Debug.LAUNCHER_DOT_UPDATE, this._onDotUpdate);
    }
  },
  pageLifetimes: {
    // 其他页面可能拖动过悬浮球，回到本页时以缓存为准
    show() {
      this.layout();
    },
    resize() {
      this.snapTo(this.data.side, this.data.top);
    }
  }
});

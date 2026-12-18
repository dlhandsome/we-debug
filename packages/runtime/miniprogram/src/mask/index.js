import Debug from '@we-debug/core';

const store = Debug.store;

const animateDuration = 300;
const animateClassName = {
  fadeIn: 'fadeIn',
  fadeOut: 'fadeOut',
  slideInUp: 'slideInUp',
  slideOutDown: 'slideOutDown'
};

// 与 less/_variable.less 中 @mask-modal-* 保持一致
const MODAL_MAX_WIDTH = 669;
const MODAL_TOP_GAP = 56;
const MODAL_SHORT_TOP_GAP = 16;
const MODAL_SHORT_HEIGHT = 500;
const MODAL_MIN_BOTTOM_GAP = 16;

const getWindowHeight = () => {
  try {
    return (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()).windowHeight;
  } catch (e) {
    return 0;
  }
};

// page-container 只能通过 custom-style 定制白底，无法用 less 里的媒体查询
const getPageContainerStyle = (windowHeight = getWindowHeight()) => {
  const topGap = windowHeight && windowHeight <= MODAL_SHORT_HEIGHT ? MODAL_SHORT_TOP_GAP : MODAL_TOP_GAP;
  return (
    `padding: 12px 24px ${MODAL_MIN_BOTTOM_GAP}px 24px;` +
    `padding-bottom: max(${MODAL_MIN_BOTTOM_GAP}px, constant(safe-area-inset-bottom));` +
    `padding-bottom: max(${MODAL_MIN_BOTTOM_GAP}px, env(safe-area-inset-bottom));` +
    `box-sizing: border-box;max-height: calc(100vh - ${topGap}px);display: flex;flex-direction: column;overflow: hidden;` +
    `left: 0;right: 0;max-width: ${MODAL_MAX_WIDTH}px;margin: 0 auto;`
  );
};

Component({
  properties: {
    show: {
      type: Boolean,
      value: false
    },
    useCustom: {
      type: Boolean,
      value: true
    }
  },
  observers: {
    show(v) {
      v ? this.showMaskHandler() : this.closeMaskHandler();
    },
    useCustom(v) {
      this.setUseCustomMask(v);
    }
  },
  data: {
    // 是否展示浮层
    showMask: false,
    // 动画类
    animateClassName: {
      mask: animateClassName.fadeIn,
      modal: animateClassName.slideInUp
    },
    styles: {
      zIndex: 999991,
      customStyle: getPageContainerStyle()
    },
    // eslint-disable-next-line no-undef
    useCustomMask: true
  },
  externalClasses: ['my-class'],
  methods: {
    noop() {},
    setUseCustomMask(v) {
      this.setData({
        // eslint-disable-next-line no-undef
        useCustomMask: (__wxConfig.tabBar && __wxConfig.tabBar.custom) || !!v
      });
    },
    showMaskHandler() {
      store.event.emit('debug:mask:show-modal');
    },
    closeMaskHandler() {
      store.event.emit('debug:mask:hide-modal');
    },
    showMask() {
      if (!this.isComponentInCurrentPage()) {
        return;
      }
      clearTimeout(this._hideTimer);
      const alreadyShown = this._showRequest?.shown;
      const request = (this._showRequest = { shown: false });
      const useCustomMask = this.data.useCustomMask;
      this.setData(
        {
          ...(useCustomMask
            ? {
                animateClassName: {
                  mask: animateClassName.fadeIn,
                  modal: animateClassName.slideInUp
                }
              }
            : { 'styles.customStyle': getPageContainerStyle() }),
          showMask: true
        },
        () => {
          if (useCustomMask || alreadyShown) this.notifyShown(request);
        }
      );
    },
    notifyShown(request) {
      if (!request || request !== this._showRequest || request.shown) return;
      request.shown = true;
      this.triggerEvent('shown');
    },
    nativeAfterEnter() {
      this.notifyShown(this._showRequest);
    },
    nativeBeforeLeave() {
      if (this._showRequest) this.closeMaskHandler();
    },
    closeMask() {
      if (!this.isComponentInCurrentPage()) {
        return;
      }
      this._showRequest = null;
      clearTimeout(this._hideTimer);
      if (!this.data.showMask) return;
      if (this.data.useCustomMask) {
        this.setData({
          animateClassName: {
            mask: animateClassName.fadeOut,
            modal: animateClassName.slideOutDown
          }
        });
        this._hideTimer = setTimeout(() => this.setData({ showMask: false }), animateDuration);
      } else {
        this.setData({ showMask: false });
      }
    },
    /** 当前组件是否在当前页面中 */
    isComponentInCurrentPage() {
      const currentPageUniqueId = this.getPageUniqueId(this.getCurrentPage());
      let parent = this.selectOwnerComponent();
      while (parent) {
        if (currentPageUniqueId === this.getPageUniqueId(parent)) {
          return true;
        }
        parent = parent && parent.selectOwnerComponent();
      }
      return false;
    },
    /** 获取当前页面实例 */
    getCurrentPage() {
      // 不支持getCurrentPages的，直接忽略上报
      if (typeof getCurrentPages !== 'function') {
        return null;
      }

      const pages = getCurrentPages();
      if (pages.length === 0) {
        return null;
      }

      return pages[pages.length - 1];
    },
    /** 获取当前页面的uniqueId */
    getPageUniqueId(page) {
      const defaultValue = '';

      const getPageUniqueId = page => {
        if (!page) {
          return defaultValue;
        }
        if (typeof page.getPageId === 'function') {
          return page.getPageId();
        }
        return page.__wxExparserNodeId__ || page.__wxWebviewId__ || page.route || page.__route__ || defaultValue;
      };
      // 如果传入page，则以page为准，如果未传入，则以当前页面为准
      const uniqueId = getPageUniqueId(page);
      if (uniqueId) {
        return uniqueId;
      }

      // 不支持getCurrentPages的，返回默认值
      if (typeof getCurrentPages !== 'function') {
        return defaultValue;
      }

      const pages = getCurrentPages();
      if (pages.length === 0) {
        return defaultValue;
      }

      return getPageUniqueId(pages[pages.length - 1]);
    },
    addListeners() {
      this._onShow = this.showMask.bind(this);
      this._onHide = this.closeMask.bind(this);
      store.event.on('debug:mask:show-modal', this._onShow);
      store.event.on('debug:mask:hide-modal', this._onHide);
    },
    removeListeners() {
      store.event.off('debug:mask:show-modal', this._onShow);
      store.event.off('debug:mask:hide-modal', this._onHide);
      this._showRequest = null;
      clearTimeout(this._hideTimer);
    }
  },
  attached() {
    this.addListeners();
  },
  detached() {
    this.removeListeners();
  },
  pageLifetimes: {
    resize(res) {
      const windowHeight = res && res.size && res.size.windowHeight;
      const customStyle = getPageContainerStyle(windowHeight || undefined);
      if (customStyle !== this.data.styles.customStyle) {
        this.setData({ 'styles.customStyle': customStyle });
      }
    }
  }
});

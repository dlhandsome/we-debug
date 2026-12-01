const Debug = require('@we-debug/core').default;

module.exports = Behavior({
  properties: {
    mode: {
      type: String,
      value: 'overlay'
    },
    active: {
      type: Object,
      value: null
    }
  },
  data: {
    overlays: {}
  },
  lifetimes: {
    attached() {
      if (this.data.mode !== 'overlay') return;
      this._pageId = String(this.getPageId());
      this._onOverlayUpdate = () => this.refreshOverlays();
      Debug.event.on('overlay:update', this._onOverlayUpdate);
      this.refreshOverlays();
    },
    detached() {
      if (this.data.mode !== 'overlay') return;
      Debug.event.off('overlay:update', this._onOverlayUpdate);
      Debug.releasePageOverlays(this._pageId);
    }
  },
  methods: {
    refreshOverlays() {
      const overlays = {};
      Debug.getPageOverlays(this._pageId).forEach(o => {
        overlays[o.componentId] = { props: o.props };
      });
      this.setData({ overlays });
    },
    onClose(e) {
      if (this.data.mode !== 'overlay') return;
      Debug.closeOverlay(this._pageId, e.currentTarget.dataset.id, e.detail && e.detail.result);
    }
  }
});

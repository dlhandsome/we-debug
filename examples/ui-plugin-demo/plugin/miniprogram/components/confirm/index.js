const { uiBehavior } = require('@we-debug/miniprogram');

Component({
  behaviors: [uiBehavior],
  methods: {
    onOk() {
      this.close({ ok: true });
    },
    onCancel() {
      this.close({ ok: false });
    }
  }
});

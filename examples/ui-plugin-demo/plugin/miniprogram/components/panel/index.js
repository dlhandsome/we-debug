const weDebug = require('@we-debug/miniprogram');
const demo = require('../../index');

Component({
  behaviors: [weDebug.uiBehavior],
  methods: {
    onConfirm() {
      weDebug.event.emit('debug:mask:hide-modal');
      demo.openConfirm();
    },
    onFeedback() {
      weDebug.event.emit('debug:mask:hide-modal');
      demo.openFeedback();
    }
  }
});

/* global Page */

const weDebug = require('@we-debug/miniprogram');

Page({
  openDebug() {
    weDebug.event.emit('debug:mask:show-modal');
  }
});

/* global Page */

const weDebug = require('@we-debug/miniprogram');

Page({
  openDebug() {
    weDebug.event.emit('debug:mask:show-modal');
  },
  printLogs() {
    const circular = { name: 'circular' };
    circular.self = circular;
    console.log('log', 1, true, null, undefined);
    console.info('info', { user: { id: 1, tags: ['a', 'b'] } });
    console.debug('debug', [1, 2, 3], function onTap() {});
    console.warn('warn', circular);
    console.error(new Error('demo error'));
  }
});

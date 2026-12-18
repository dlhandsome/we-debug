const weDebug = require('@we-debug/miniprogram');

weDebug.use(require('wedebug-plugin-ui-demo'));
weDebug.init({
  plugin: {
    appData: {
      getLogicData: page => page._appDataLogic
    }
  }
});

const consolePanel = require('./console');

let ui = null;
let panel = null;

function install(weDebug) {
  ui = weDebug.scope('wedebug-plugin-ui-demo');
  panel = ui.createPanel({ component: 'panel', title: 'UI Demo', props: { result: '' } });
  ui.addPanel(panel);
  consolePanel.install(ui);
}

function openConfirm() {
  const overlay = ui.createOverlay({ component: 'confirm' });
  return ui.showOverlay(overlay, { title: '确认支付 ¥88.88？' }).then(result => {
    ui.updatePanel(panel, { props: { result: JSON.stringify(result) } });
    return result;
  });
}

function openFeedback() {
  return ui.navigateTo('pages/feedback/index', { from: 'panel' });
}

module.exports = { install, openConfirm, openFeedback };

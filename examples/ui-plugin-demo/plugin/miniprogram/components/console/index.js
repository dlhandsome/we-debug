const { uiBehavior } = require('@we-debug/miniprogram');
const consolePanel = require('../../console');

const TABS = ['all', 'log', 'info', 'warn', 'error'];

Component({
  behaviors: [uiBehavior],
  data: {
    tabs: TABS,
    level: 'all',
    keyword: '',
    counts: {},
    list: [],
    expanded: {},
    scrollIntoView: ''
  },
  observers: {
    props() {
      this.refresh(true);
    }
  },
  methods: {
    refresh(scrollToBottom) {
      const logs = (this.data.props && this.data.props.logs) || [];
      const { level, keyword } = this.data;
      const kw = keyword.toLowerCase();
      const counts = { all: logs.length };
      const list = [];
      logs.forEach(item => {
        counts[item.level] = (counts[item.level] || 0) + 1;
        const levelMatched = level === 'all' || item.level === level || (level === 'log' && item.level === 'debug');
        if (!levelMatched) return;
        if (kw && item.text.toLowerCase().indexOf(kw) === -1) return;
        list.push(item);
      });
      const last = list[list.length - 1];
      this.setData({
        counts,
        list,
        scrollIntoView: scrollToBottom && last ? `log-${last.id}` : this.data.scrollIntoView
      });
    },
    onTab(e) {
      this.setData({ level: e.currentTarget.dataset.level });
      this.refresh(true);
    },
    onKeyword(e) {
      this.setData({ keyword: e.detail.value });
      this.refresh(true);
    },
    onToggle(e) {
      const { id } = e.currentTarget.dataset;
      this.setData({ [`expanded.${id}`]: !this.data.expanded[id] });
    },
    onCopy(e) {
      const { id } = e.currentTarget.dataset;
      const item = this.data.list.filter(i => i.id === id)[0];
      if (!item) return;
      wx.setClipboardData({ data: item.detail || item.text });
    },
    onClear() {
      this.setData({ expanded: {} });
      consolePanel.clear();
    }
  }
});

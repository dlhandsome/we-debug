import Debug from '@we-debug/core';
import { LOGO_BASE64 } from './logo';

const store = Debug.store;
const currentGroupCache = Debug.createCache('__wedebug_miniprogram_group_actived_key__', '');
const DEFAULT_GROUP = Debug.DEFAULT_GROUP;

const setGroup = () =>
  store.group.getKeys((next, prev) => {
    if (prev === '全部') {
      return 1;
    }
    if (next === '全部') {
      return -1;
    }
    if (prev === '未分类') {
      return -1;
    }
    if (next === '未分类') {
      return 1;
    }
  });

Component({
  options: {
    multipleSlots: true
  },
  properties: {
    config: {
      type: Object,
      value: {}
    },
    useCustomMask: {
      type: Boolean,
      value: true
    }
  },
  observers: {
    'config.rules'(v) {
      if (v) {
        this.setData({ rules: v });
      }
    },
    'config.badges'(v) {
      if (v) {
        this.setData({ badges: v });
      }
    },
    'config.modal'(v) {
      if (v) {
        this.setData({
          modal: { ...this.data.modal, ...v },
          modalBodyStyle: v.scrollHeight ? `height: ${v.scrollHeight}rpx;` : ''
        });
      }
    },
    'config.group'(v) {
      if (Array.isArray(v.keys)) {
        this.setData({ 'group.keys': v.keys });
      }
      if (v.actived) {
        this.setData({ 'group.actived': v.actived });
      }
    }
  },
  data: {
    sys: store.sys.get(),
    rules: store.rules.get(),
    jsonviews: store.jsonviews.get(),
    tableviews: store.tableviews.get(),
    networkviews: [],
    apiviews: [],
    panelviews: [],
    badges: store.badges.get(),
    modal: {
      logo: LOGO_BASE64
    },
    modalBodyStyle: '',
    searchStr: '',
    group: {
      keys: setGroup(),
      actived: currentGroupCache.get() || DEFAULT_GROUP.ALL
    },
    groupFade: {
      left: false,
      right: false
    },
    jsonViewActivation: 0,
    groupDots: {},
    groupScrollInto: ''
  },
  methods: {
    setSys() {
      this.setData({ sys: store.sys.get() });
    },
    setGroups() {
      const { actived, keys } = this.data.group;
      const nextActived = currentGroupCache.get() || DEFAULT_GROUP.ALL;
      const nextKeys = setGroup();
      const update = {};
      if (actived !== nextActived) update['group.actived'] = nextActived;
      if (keys.length !== nextKeys.length || keys.some((key, index) => key !== nextKeys[index])) {
        update['group.keys'] = nextKeys;
      }
      if (Object.keys(update).length) this.setData(update, () => this.updateGroupFade());
    },
    // 分包首次打开时组件可能先于 init 挂载，此时分组尚未创建
    getGroupStores() {
      const actived = currentGroupCache.get() || DEFAULT_GROUP.ALL;
      const current = store.group.get(actived);
      if (current) {
        return current.get();
      }
      const all = store.group.get(DEFAULT_GROUP.ALL);
      return all ? all.get() : [];
    },
    getPanelViews() {
      const groupStores = this.getGroupStores();
      return {
        rules: groupStores.filter(
          i => !i.isJsonView && !i.isTableView && !i.isNetworkView && !i.isApiView && !i.isPanelView
        ),
        jsonviews: groupStores.filter(i => i.isJsonView),
        tableviews: groupStores.filter(i => i.isTableView),
        networkviews: groupStores.filter(i => i.isNetworkView),
        apiviews: groupStores.filter(i => i.isApiView),
        panelviews: groupStores.filter(i => i.isPanelView)
      };
    },
    setPanelViews() {
      this.setPanelData(this.getPanelViews());
    },
    setTableViews() {
      const tableviews = this.getGroupStores().filter(i => i.isTableView);
      if (tableviews.length || this.data.tableviews.length) this.setPanelData({ tableviews });
    },
    setPanelData(update = {}) {
      const { apiviews, networkviews, tableviews, panelviews, jsonviews } = { ...this.data, ...update };
      const showJsonView =
        jsonviews.length && !(apiviews.length || networkviews.length || tableviews.length || panelviews.length);
      const activation = (showJsonView && this._visibleJsonActivation) || 0;
      if (activation !== this.data.jsonViewActivation) update.jsonViewActivation = activation;
      if (Object.keys(update).length) this.setData(update);
    },
    setBadges() {
      this.setData({ badges: store.badges.get() });
    },
    setSearch(searchStr) {
      this.setData({
        searchStr
      });
    },
    setfilterRule(searchStr) {
      if (searchStr === '') {
        // 此时搜索框内容清空，应该恢复当前分组的初始状态
        this.setPanelViews();
        return;
      }

      const rules = store.rules.get();
      const filterRules = rules.filter(i => i.title.indexOf(searchStr) > -1);

      this.setData({
        rules: filterRules
      });
    },
    searchInputHandler(e) {
      const searchStr = e.detail.value;

      this.setSearch(searchStr);
      this.setfilterRule(searchStr);
    },
    searchCleanHandler() {
      this.setSearch('');
      this.setPanelViews();
    },
    selectGroup(group) {
      // 设置当前分组 key 缓存
      currentGroupCache.set(group);

      this.setPanelData({ 'group.actived': group, ...this.getPanelViews() });
      Debug.readLauncherDotGroup(group);
    },
    groupTapHandler(e) {
      this.selectGroup(e.currentTarget.dataset.item);
    },
    setGroupDots() {
      const groupDots = {};
      Debug.getLauncherDotGroups().forEach(group => {
        groupDots[group] = true;
      });
      this.setData({ groupDots });
    },
    isInCurrentPage() {
      const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
      const current = pages[pages.length - 1];
      if (!current || typeof current.getPageId !== 'function' || typeof this.getPageId !== 'function') {
        return true;
      }
      return current.getPageId() === this.getPageId();
    },
    // 打开面板时切到最近点亮红点的分组，并把分类栏滚动到该分组
    locateDotGroup() {
      const keys = this.data.group.keys;
      const target = Debug.getLauncherDotGroups().filter(group => keys.indexOf(group) > -1)[0];
      if (!target) {
        Debug.readLauncherDotGroup(this.data.group.actived);
        return;
      }
      this.selectGroup(target);
      this.setData({ groupScrollInto: '' }, () => {
        this.setData({ groupScrollInto: `w-group-${keys.indexOf(target)}` });
      });
    },
    groupScrollHandler() {
      this.updateGroupFade();
    },
    maskShownHandler() {
      if (!this._awaitingMask || !this.isInCurrentPage()) return;
      this._awaitingMask = false;
      // 遮罩先完成展示，再在下一任务读取、提交当前 JSON 视图。
      this._jsonActivationTimer = setTimeout(() => {
        if (!this.isInCurrentPage()) return;
        this._jsonViewActivation = (this._jsonViewActivation || 0) + 1;
        this._visibleJsonActivation = this._jsonViewActivation;
        this.setPanelData();
        this.updateGroupFade();
      }, 0);
    },
    // 按首尾分类项是否超出滚动区域，决定左右两侧是否渐隐
    updateGroupFade() {
      if (this._groupFadePending) return;
      this._groupFadePending = true;
      this.createSelectorQuery()
        .select('.w-mask__modal-group-scroll')
        .boundingClientRect()
        .selectAll('.group-item')
        .boundingClientRect()
        .exec(([view, items]) => {
          this._groupFadePending = false;
          if (!view || !view.width || !items || !items.length) return;
          const left = items[0].left < view.left - 1;
          const right = items[items.length - 1].right > view.right + 1;
          const { groupFade } = this.data;
          if (groupFade.left !== left || groupFade.right !== right) {
            this.setData({ groupFade: { left, right } });
          }
        });
    },
    addListeners() {
      const setPanelViews = this.setPanelViews.bind(this);
      this._onMaskShow = () => {
        // 页面栈里每个页面都有面板实例，只由当前页处理定位，避免旧页面先把红点读掉
        if (!this.isInCurrentPage()) return;
        clearTimeout(this._jsonActivationTimer);
        this._awaitingMask = true;
        this.locateDotGroup();
      };
      this._onMaskHide = () => {
        if (!this.isInCurrentPage()) return;
        this._awaitingMask = false;
        clearTimeout(this._jsonActivationTimer);
        this._visibleJsonActivation = 0;
        if (this.data.jsonViewActivation) this.setData({ jsonViewActivation: 0 });
      };
      store.event.on('debug:mask:show-modal', this._onMaskShow);
      store.event.on('debug:mask:hide-modal', this._onMaskHide);
      this._onDotUpdate = this.setGroupDots.bind(this);
      store.event.on(Debug.LAUNCHER_DOT_UPDATE, this._onDotUpdate);
      this._listeners = {
        'rule:update': setPanelViews,
        'jsonview:update': setPanelViews,
        'tableview:update': this.setTableViews.bind(this),
        'networkview:update': setPanelViews,
        'apiview:update': setPanelViews,
        'panelview:update': setPanelViews,
        'badge:update': this.setBadges.bind(this),
        'group:update': this.setGroups.bind(this)
      };
      Object.keys(this._listeners).forEach(key => store.event.on(key, this._listeners[key]));
    },
    removeListeners() {
      this._awaitingMask = false;
      clearTimeout(this._jsonActivationTimer);
      if (this._onMaskShow) {
        store.event.off('debug:mask:show-modal', this._onMaskShow);
        this._onMaskShow = null;
      }
      if (this._onMaskHide) {
        store.event.off('debug:mask:hide-modal', this._onMaskHide);
        this._onMaskHide = null;
      }
      if (this._onDotUpdate) {
        store.event.off(Debug.LAUNCHER_DOT_UPDATE, this._onDotUpdate);
        this._onDotUpdate = null;
      }
      if (!this._listeners) return;
      Object.keys(this._listeners).forEach(key => store.event.off(key, this._listeners[key]));
      this._listeners = null;
    }
  },
  lifetimes: {
    attached() {
      this.setSys();
      this.setGroups();
      this.setPanelViews();
      this.setBadges();
      this.setGroupDots();
      this.addListeners();
    },
    detached() {
      this.removeListeners();
    }
  },
  pageLifetimes: {
    // 其他页面可能切换过分组或读掉了红点，回到本页时同步
    show() {
      const actived = currentGroupCache.get() || DEFAULT_GROUP.ALL;
      if (actived !== this.data.group.actived) {
        this.setPanelData({ 'group.actived': actived, ...this.getPanelViews() });
      }
      this.setGroupDots();
    },
    resize() {
      // 等新尺寸下的布局完成后再量
      setTimeout(() => this.updateGroupFade(), 50);
    }
  }
});

import Debug from '@we-debug/core';

const store = Debug.store;
const { isFunc } = Debug.util;

const prefix = 'debug:jsonview-';
const ROW_BATCH_SIZE = 200;

Component({
  properties: {
    config: {
      type: Object,
      value: {}
    },
    activation: {
      type: Number,
      value: 1
    }
  },
  observers: {
    'config.id'(v) {
      const id = isFunc(v) ? v() : v;
      this.setData({ prefix: prefix + id });
    },
    'config.id, config.data, config.expandLevel, config.handler.getData, activation'(
      id,
      data,
      level,
      getData,
      activation
    ) {
      this.loadConfigData(id, data, level, getData, activation);
    },
    'config.editable'(v) {
      const editable = isFunc(v) ? v() : v;
      this.setData({ editable });
    }
  },
  data: {
    prefix,
    editable: false,
    expandLevel: -1,
    renderedActivation: -1,
    formattedData: [],
    hasMore: false,
    editingIndex: -1,
    editValue: '',
    editKey: '',
    editType: 0,
    typeOptions: ['string', 'number', 'boolean', 'null'],
    scrollLeft: 0,
    touchStartX: 0,
    lastScrollLeft: 0,
    isDragging: false
  },

  methods: {
    addListeners() {
      this._emitEvent = this.data.prefix + ':emit';
      this._onEmit = this.emit.bind(this);
      store.event.on(this._emitEvent, this._onEmit);
    },
    removeListeners() {
      store.event.off(this._emitEvent, this._onEmit);
      clearTimeout(this._highlightTimer);
      clearTimeout(this._loadTimer);
      this._readNextRow = null;
      this._nextRow = null;
    },
    emit(opt) {
      if (opt.data) {
        this.onDataChange(opt.data);
      }
    },
    loadConfigData(id, data, level, getData, activation) {
      clearTimeout(this._loadTimer);
      if (!activation) {
        this._loadedActivation = 0;
        return;
      }
      const hasProvider = isFunc(getData);
      const viewId = isFunc(id) ? id() : id;
      const configuredLevel = isFunc(level) ? level() : level;
      const expandLevel = configuredLevel >= 0 ? configuredLevel : -1;
      const keepState =
        viewId !== undefined && viewId !== null && viewId === this._viewId && expandLevel === this.data.expandLevel;
      // 其他面板变化也会传入 config，避免在同一次开板中重复取数。
      const alreadyLoaded =
        hasProvider && keepState && this._loadedProvider === getData && this._loadedActivation === activation;
      if (alreadyLoaded) return;
      const load = () => {
        this._viewId = viewId;
        // 保留 handler 作为数据提供方的调用上下文。
        const jsonData = hasProvider ? getData.call(this.properties.config.handler) : isFunc(data) ? data() : data;
        this._loadedProvider = hasProvider ? getData : null;
        this._loadedActivation = activation;
        this.onDataChange(jsonData, expandLevel, keepState);
      };
      // AppData 切组也先提交界面，再在后续任务读取 Page.data。
      if (hasProvider) this._loadTimer = setTimeout(load, 0);
      else load();
    },
    onDataChange(jsonData, expandLevel = this.data.expandLevel, keepState = false) {
      if (!jsonData) {
        this.setData({ expandLevel, renderedActivation: this.data.activation });
        return;
      }

      if (!keepState || !this._collapseState) {
        this._collapseState = new Map();
        this._highlightPath = null;
        clearTimeout(this._highlightTimer);
      }
      this._jsonData = jsonData;
      this.renderRows({ expandLevel, renderedActivation: this.data.activation, editingIndex: -1 }, ROW_BATCH_SIZE + 1);
    },
    renderRows(update = {}, count = Math.max(ROW_BATCH_SIZE + 1, this.data.formattedData.length)) {
      const expandLevel = update.expandLevel === undefined ? this.data.expandLevel : update.expandLevel;
      this._readNextRow = this.createRowReader(this._jsonData, expandLevel);
      this._nextRow = this._readNextRow();
      const rows = this.takeRows(count);
      const firstBatchSize = ROW_BATCH_SIZE + 1; // 根容器只用于空态，不占可见行预算。
      this.setData({ ...update, formattedData: rows.slice(0, firstBatchSize), hasMore: !!this._nextRow });
      for (let start = firstBatchSize; start < rows.length; start += ROW_BATCH_SIZE) {
        this.appendRows(rows.slice(start, start + ROW_BATCH_SIZE), start);
      }
    },
    takeRows(count) {
      const rows = [];
      while (this._nextRow && rows.length < count) {
        const row = this._nextRow;
        row.highlight = !row.isContainer && row.rowKey === this._highlightPath;
        rows.push(row);
        this._nextRow = this._readNextRow();
      }
      return rows;
    },
    appendRows(rows, start, update = {}) {
      rows.forEach((row, i) => {
        update[`formattedData[${start + i}]`] = row;
      });
      this.setData(update);
    },
    showMore() {
      if (!this._nextRow) return;
      const rows = this.takeRows(ROW_BATCH_SIZE);
      this.appendRows(rows, this.data.formattedData.length, { hasMore: !!this._nextRow });
    },

    handleTouchStart(e) {
      this.setData({
        touchStartX: e.touches[0].clientX,
        lastScrollLeft: this.data.scrollLeft,
        isDragging: true
      });
    },

    handleTouchMove(e) {
      if (!this.data.isDragging) return;

      const deltaX = this.data.touchStartX - e.touches[0].clientX;
      const newScrollLeft = this.data.lastScrollLeft + deltaX;

      this.setData({
        scrollLeft: Math.max(0, newScrollLeft)
      });
    },

    handleTouchEnd() {
      this.setData({
        isDragging: false
      });
    },

    // 保留展开树的遍历位置，追加时不重新读取之前的行或折叠分支。
    createRowReader(data, expandLevel) {
      const stack = [];
      let rootPending = typeof data === 'object' && data !== null;

      return () => {
        let value = data;
        let path = [];
        let label = null;
        let inArray = false;
        if (rootPending) {
          rootPending = false;
        } else {
          let found = false;
          while (stack.length) {
            const parent = stack[stack.length - 1];
            if (parent.index >= parent.length) {
              stack.pop();
              continue;
            }
            const index = parent.index++;
            const key = parent.isArray ? index : parent.keys[index];
            if (parent.isArray && !(key in parent.value)) continue;
            value = parent.value[key];
            path = [...parent.path, key];
            label = key;
            inArray = parent.isArray;
            found = true;
            break;
          }
          if (!found) return null;
        }

        const level = path.length;
        const isContainer = typeof value === 'object' && value !== null;
        const isArray = Array.isArray(value);
        const rowKey = JSON.stringify(path);
        const collapsed =
          isContainer &&
          level > 0 &&
          (this._collapseState.has(rowKey)
            ? this._collapseState.get(rowKey)
            : expandLevel >= 0 && level >= expandLevel);
        const keys = isContainer && !collapsed && !isArray ? Object.keys(value) : [];
        const length = isArray ? value.length : keys.length;
        if (!collapsed && length) stack.push({ value, path, keys, length, isArray, index: 0 });

        const type = isArray ? 'array' : value === null ? 'null' : typeof value;
        return {
          rowKey,
          key: inArray ? null : label,
          label,
          value: isContainer ? null : type === 'string' ? '"' + value + '"' : String(value),
          type,
          level,
          isArray,
          isContainer,
          isEmpty: isContainer && !collapsed && length === 0,
          path,
          collapsed
        };
      };
    },

    toggleCollapse(e) {
      if (e.target && e.target.dataset && e.target.dataset.stop) return;

      const { index } = e.currentTarget.dataset;
      const { formattedData } = this.data;
      const currentItem = formattedData[index];

      if (!currentItem || currentItem.level === 0 || !currentItem.isContainer) return;

      this._collapseState.set(JSON.stringify(currentItem.path), !currentItem.collapsed);
      this.renderRows({ editingIndex: -1 });
    },

    startEdit(e) {
      if (e.target && e.target.dataset && e.target.dataset.stop) return;

      if (!this.data.editable) return;

      const { index } = e.currentTarget.dataset;
      const item = this.data.formattedData[index];

      // 容器项不可编辑，仅叶子项可编辑
      if (!item || item.isContainer) return;
      const rawValue = item.path.reduce((value, key) => value[key], this._jsonData);

      let editType = 0; // 默认为字符串类型
      if (item.type === 'number') editType = 1;
      else if (item.type === 'boolean') editType = 2;
      else if (item.type === 'null') editType = 3;

      this.setData({
        editingIndex: index,
        editValue: rawValue !== undefined ? String(rawValue) : item.value,
        editKey: item.key || '',
        editType
      });
    },

    handleTypeChange(e) {
      const type = parseInt(e.detail.value);
      let value = this.data.editValue;

      switch (type) {
        case 0: // string
          if (this.data.editType === 2) {
            value = value.toLowerCase();
          } else {
            value = String(value);
          }
          break;
        case 1: // number
          value = isNaN(Number(value)) ? '0' : String(Number(value));
          break;
        case 2: // boolean
          value = value === 'true' || value === '1' || value === 'yes' ? 'true' : 'false';
          break;
        case 3: // null
          value = 'null';
          break;
      }

      this.setData({
        editType: type,
        editValue: value
      });
    },

    handleKeyEdit(e) {
      this.setData({
        editKey: e.detail.value
      });
    },

    handleValueEdit(e) {
      this.setData({
        editValue: e.detail.value
      });
    },

    getFirstLevelPath(path) {
      return path[0];
    },

    collectChangedData(data, changedPaths) {
      const changes = {};
      const firstLevelChanges = new Set();

      changedPaths.forEach(path => {
        const firstLevel = this.getFirstLevelPath(path);
        if (firstLevel !== undefined) {
          firstLevelChanges.add(firstLevel);
        }
      });

      firstLevelChanges.forEach(field => {
        changes[field] = data[field];
      });

      return Object.entries(changes).map(([key, value]) => ({
        field: key,
        value: value
      }));
    },

    saveEdit() {
      const { editingIndex, editValue, editKey, editType, formattedData } = this.data;
      if (editingIndex === -1) return;

      const item = formattedData[editingIndex];
      let newValue = editValue;

      switch (editType) {
        case 1: // number
          newValue = Number(editValue);
          break;
        case 2: // boolean
          newValue = editValue.toLowerCase() === 'true';
          break;
        case 3: // null
          newValue = null;
          break;
        default: // string
          newValue = editValue;
      }

      // 更新数据
      const updatedData = this.updateJsonByPath(this._jsonData, item.path, newValue, editKey);

      // 收集变更数据
      const changedData = this.collectChangedData(updatedData, [item.path]);

      this._jsonData = updatedData;
      this.renderRows({ editingIndex: -1 });

      // 通知父组件数据已更新
      this.triggerEvent('change', {
        value: updatedData,
        changes: changedData
      });
      this.bindChangeHandler({
        value: updatedData,
        changes: changedData
      });
    },

    cancelEdit() {
      this.setData({
        editingIndex: -1
      });
    },

    updateJsonByPath(data, path, value, newKey) {
      const result = JSON.parse(JSON.stringify(data));
      let current = result;

      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]];
      }

      const lastKey = path[path.length - 1];
      if (newKey && newKey !== lastKey) {
        // 如果键名改变了
        delete current[lastKey];
        current[newKey] = value;
      } else {
        current[lastKey] = value;
      }

      return result;
    },

    addItem(e) {
      const { index } = e.currentTarget.dataset;
      const item = this.data.formattedData[index];

      if (!item || !item.isContainer) return;

      const newData = JSON.parse(JSON.stringify(this._jsonData));
      let current = newData;

      // 定位到当前对象
      for (const key of item.path) {
        current = current[key];
      }

      // 添加新项
      const newKey = item.isArray ? current.length : 'newKey';
      if (item.isArray) {
        current.push(null);
      } else {
        current['newKey'] = null;
      }

      const newItemPath = [...item.path, newKey];
      const changedData = this.collectChangedData(newData, [newItemPath]);

      this._jsonData = newData;
      this._collapseState.set(JSON.stringify(item.path), false);
      this._highlightPath = JSON.stringify(newItemPath);
      clearTimeout(this._highlightTimer);
      this._highlightTimer = setTimeout(() => {
        this._highlightPath = null;
        this.renderRows();
      }, 1200);
      this.renderRows({ editingIndex: -1 });

      // 通知更新
      this.triggerEvent('change', {
        value: newData,
        changes: changedData
      });
      this.bindChangeHandler({
        value: newData,
        changes: changedData
      });
    },

    deleteItem(e) {
      const { index } = e.currentTarget.dataset;
      const item = this.data.formattedData[index];

      if (!item || item.isContainer) return;

      const newData = JSON.parse(JSON.stringify(this._jsonData));
      let current = newData;

      // 定位到父对象
      for (let i = 0; i < item.path.length - 1; i++) {
        current = current[item.path[i]];
      }

      const lastKey = item.path[item.path.length - 1];
      if (Array.isArray(current)) {
        current.splice(lastKey, 1);
      } else {
        delete current[lastKey];
      }

      // 收集变更数据
      const changedData = this.collectChangedData(newData, [item.path]);

      this._jsonData = newData;
      this.renderRows({ editingIndex: -1 });

      // 通知更新
      this.triggerEvent('change', {
        value: newData,
        changes: changedData
      });
      this.bindChangeHandler({
        value: newData,
        changes: changedData
      });
    },
    bindChangeHandler(data) {
      const handler = this.properties.config.handler;

      if (handler && handler.bindChange && isFunc(handler.bindChange)) {
        handler.bindChange.call(this, data);
      }
    }
  },
  attached() {
    this.addListeners();
  },
  detached() {
    this.removeListeners();
  }
});

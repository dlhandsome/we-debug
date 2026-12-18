import Debug from '@we-debug/core';

const store = Debug.store;
const { isFunc } = Debug.util;

const prefix = 'debug:jsonview-';

Component({
  properties: {
    config: {
      type: Object,
      value: {}
    }
  },
  observers: {
    'config.id'(v) {
      const id = isFunc(v) ? v() : v;
      this.setData({ prefix: prefix + id });
    },
    'config.id, config.data, config.expandLevel'(id, v, level) {
      const jsonData = isFunc(v) ? v() : v;
      const viewId = isFunc(id) ? id() : id;
      const configuredLevel = isFunc(level) ? level() : level;
      const expandLevel = configuredLevel >= 0 ? configuredLevel : -1;
      // AppData 的页面回写会重新传入 config，此时应保留同一视图的展开状态。
      const sameView = viewId !== undefined && viewId !== null && viewId === this._viewId;
      const collapseState =
        sameView && expandLevel === this.data.expandLevel ? this.saveCollapseState(this.data.formattedData) : null;
      this._viewId = viewId;
      this.onDataChange(jsonData, expandLevel, collapseState);
    },
    'config.editable'(v) {
      const editable = isFunc(v) ? v() : v;
      this.setData({ editable });
    }
  },
  data: {
    prefix,
    jsonData: null,
    editable: false,
    expandLevel: -1,
    formattedData: [],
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
      const prefix = this.data.prefix;
      store.event.on(prefix + ':emit', this.emit.bind(this));
    },
    removeListeners() {
      const prefix = this.data.prefix;
      store.event.off(prefix + ':emit', this.emit.bind(this));
    },
    emit(opt) {
      if (opt.data) {
        this.onDataChange(opt.data);
      }
    },
    onDataChange(jsonData, expandLevel = this.data.expandLevel, collapseState = null) {
      if (!jsonData) {
        this.setData({ expandLevel });
        return;
      }

      const formattedData = this.formatJson(jsonData);
      formattedData.forEach(item => {
        if (item.level > 0 && item.isContainer) {
          item.collapsed = expandLevel >= 0 && item.level >= expandLevel;
        }
      });
      if (collapseState) this.restoreCollapseState(formattedData, collapseState);
      this.recomputeHidden(formattedData);
      this.setData({ jsonData, expandLevel, formattedData });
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

    /**
     * 把 JSON 拍平为 DevTools「树形缩进」结构：
     * 每个对象/数组容器占一行（箭头 + 键名或下标 + 折叠摘要），
     * 每个叶子属性/数组元素占一行（键名或下标 + 值）。
     * 不再有独立的开括号/闭括号行。
     */
    formatJson(data, level = 0, path = []) {
      const result = [];

      if (typeof data !== 'object' || data === null) {
        return result;
      }

      const isArray = Array.isArray(data);
      const entries = isArray ? data.map((val, idx) => [idx, val]) : Object.entries(data);

      // 键名和展示标签由父级填写；数组下标只用于展示，不参与键名编辑。
      result.push({
        key: null,
        label: null,
        value: null,
        rawValue: null,
        type: isArray ? 'array' : 'object',
        level,
        isArray,
        isContainer: true,
        hasChildren: true,
        isEmpty: entries.length === 0,
        path: [...path],
        collapsed: false,
        hidden: false,
        isLast: false
      });

      entries.forEach(([key, value], index) => {
        const valueType = typeof value;
        const valueIsObject = valueType === 'object' && value !== null;
        const currentPath = [...path, key];

        if (valueIsObject) {
          const children = this.formatJson(value, level + 1, currentPath);
          if (children.length > 0) {
            children[0].label = key;
            if (!isArray) {
              children[0].key = key;
            }
            result.push(...children);
          }
        } else {
          let type = valueType;
          let displayValue = String(value);

          if (value === null) {
            type = 'null';
            displayValue = 'null';
          } else if (type === 'string') {
            displayValue = '"' + value + '"';
          }

          result.push({
            key: isArray ? null : key,
            label: key,
            value: displayValue,
            rawValue: value,
            type,
            level: level + 1,
            isArray: false,
            isContainer: false,
            hasChildren: false,
            isLast: index === entries.length - 1,
            path: currentPath,
            hidden: false,
            collapsed: false
          });
        }
      });

      return result;
    },

    /**
     * 根据各容器的 collapsed 状态重新计算 hidden。
     * 深度优先遍历，维护一个「处于折叠中的容器层级」栈：
     * 层级深于栈顶折叠容器的项都会被隐藏。
     */
    recomputeHidden(formattedData) {
      const data = formattedData || this.data.formattedData;
      const collapsedLevels = [];

      for (let i = 0; i < data.length; i++) {
        const item = data[i];

        // 离开折叠容器子树（层级回落）时弹出
        while (collapsedLevels.length > 0 && item.level <= collapsedLevels[collapsedLevels.length - 1]) {
          collapsedLevels.pop();
        }

        item.hidden = collapsedLevels.length > 0;

        if (item.isContainer && item.collapsed) {
          collapsedLevels.push(item.level);
        }
      }
    },

    toggleCollapse(e) {
      if (e.target && e.target.dataset && e.target.dataset.stop) return;

      const { index } = e.currentTarget.dataset;
      const { formattedData } = this.data;
      const currentItem = formattedData[index];

      if (!currentItem || currentItem.level === 0 || !currentItem.hasChildren) return;

      currentItem.collapsed = !currentItem.collapsed;
      this.recomputeHidden(formattedData);
      this.setData({ formattedData });
    },

    startEdit(e) {
      if (e.target && e.target.dataset && e.target.dataset.stop) return;

      if (!this.data.editable) return;

      const { index } = e.currentTarget.dataset;
      const item = this.data.formattedData[index];

      // 容器项不可编辑，仅叶子项可编辑
      if (item.isContainer) return;

      let editType = 0; // 默认为字符串类型
      if (item.type === 'number') editType = 1;
      else if (item.type === 'boolean') editType = 2;
      else if (item.type === 'null') editType = 3;

      this.setData({
        editingIndex: index,
        editValue: item.rawValue !== undefined ? String(item.rawValue) : item.value,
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

    // 保存折叠状态：以 path 序列化字符串为 key，仅对容器记录 collapsed
    saveCollapseState(formattedData) {
      const collapseState = new Map();

      formattedData.forEach(item => {
        if (item.isContainer) {
          collapseState.set(JSON.stringify(item.path), item.collapsed);
        }
      });

      return collapseState;
    },

    // 恢复折叠状态：按 path 匹配容器并恢复 collapsed，之后由 recomputeHidden 统一计算 hidden
    restoreCollapseState(formattedData, collapseState) {
      formattedData.forEach(item => {
        if (item.isContainer) {
          const key = JSON.stringify(item.path);
          if (collapseState.has(key)) {
            item.collapsed = collapseState.get(key);
          }
        }
      });

      return formattedData;
    },

    saveEdit() {
      const { editingIndex, editValue, editKey, editType, formattedData } = this.data;
      if (editingIndex === -1) return;

      const item = formattedData[editingIndex];
      let newValue = editValue;

      // 保存当前的折叠状态
      const collapseState = this.saveCollapseState(formattedData);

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
      const updatedData = this.updateJsonByPath(this.data.jsonData, item.path, newValue, editKey);

      // 收集变更数据
      const changedData = this.collectChangedData(updatedData, [item.path]);

      // 格式化新数据并恢复折叠状态
      const newFormattedData = this.formatJson(updatedData);
      const restoredData = this.restoreCollapseState(newFormattedData, collapseState);
      this.recomputeHidden(restoredData);

      // 通知父组件数据已更新
      this.triggerEvent('change', {
        value: updatedData,
        changes: changedData
      });
      this.bindChangeHandler({
        value: updatedData,
        changes: changedData
      });

      // 更新显示
      this.setData({
        editingIndex: -1,
        formattedData: restoredData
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

      if (!item.isContainer) return;

      // 保存折叠状态
      const collapseState = this.saveCollapseState(this.data.formattedData);

      const newData = JSON.parse(JSON.stringify(this.data.jsonData));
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

      // 格式化新数据
      const newFormattedData = this.formatJson(newData);

      // 恢复折叠状态，并确保新增项的父容器展开、新项可见
      this.restoreCollapseState(newFormattedData, collapseState);
      const parentPathKey = JSON.stringify(item.path);
      newFormattedData.forEach(newItem => {
        if (newItem.isContainer && JSON.stringify(newItem.path) === parentPathKey) {
          newItem.collapsed = false;
        }
      });

      // 找到新添加的项并添加高亮
      const newItemPathKey = JSON.stringify(newItemPath);
      newFormattedData.forEach(newItem => {
        if (!newItem.isContainer && JSON.stringify(newItem.path) === newItemPathKey) {
          newItem.highlight = true;
          // 3秒后取消高亮
          setTimeout(() => {
            newItem.highlight = false;
            this.setData({ formattedData: this.data.formattedData });
          }, 3000);
        }
      });

      this.recomputeHidden(newFormattedData);

      this.setData({
        jsonData: newData,
        formattedData: newFormattedData
      });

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

      if (item.isContainer) return;

      // 保存当前的折叠状态
      const collapseState = this.saveCollapseState(this.data.formattedData);

      const newData = JSON.parse(JSON.stringify(this.data.jsonData));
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

      // 格式化新数据并恢复折叠状态
      const newFormattedData = this.formatJson(newData);
      const restoredData = this.restoreCollapseState(newFormattedData, collapseState);
      this.recomputeHidden(restoredData);

      // 通知更新
      this.triggerEvent('change', {
        value: newData,
        changes: changedData
      });
      this.bindChangeHandler({
        value: newData,
        changes: changedData
      });

      this.setData({
        formattedData: restoredData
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

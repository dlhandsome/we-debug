export interface IStubOption {
  /** 入口文件路径，相对 app.js */
  entry: string;
  /** UI 插件清单路径，相对 app.js */
  manifest?: string;
  bufferSize: number;
}

const singleQuoted = (value: string) =>
  `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')}'`;

const load = (option: IStubOption) =>
  option.manifest
    ? `require.async(${singleQuoted(option.manifest)}).then(function () { return require.async(${singleQuoted(
        option.entry
      )}); })`
    : `require.async(${singleQuoted(option.entry)})`;

/**
 * 主包启动桩：分包加载完成前先接管网络请求、错误与页面生命周期并缓存，core 加载后通过 takeover 接手。
 * 运行在业务 app.js 之前，只能使用 ES5 语法且不依赖任何 npm 包。
 */
export function generateStub(option: IStubOption) {
  return `(function () {
  if (typeof wx === 'undefined' || wx.__weDebugBoot__) return;
  var limit = ${option.bufferSize};
  var LIFECYCLES = ['onAppShow', 'onAppRoute', 'onAfterPageLoad'];
  var LIFECYCLE_LIMIT = 50;
  var boot = {
    events: [],
    dropped: 0,
    lastId: 0,
    seq: 0,
    originals: {},
    emit: null,
    lifecycle: [],
    listeners: [],
    tookOver: false,
    released: false,
    takeover: takeover,
    capture: capture,
    dispatch: dispatch,
    release: release
  };
  wx.__weDebugBoot__ = boot;

  function record(type, payload) {
    if (boot.emit) return boot.emit(type, payload);
    if (boot.events.length >= limit) {
      boot.events.shift();
      boot.dropped++;
    }
    boot.events.push({ seq: ++boot.seq, type: type, payload: payload });
  }

  ['request', 'downloadFile', 'uploadFile'].forEach(function (method) {
    var original = wx[method];
    if (typeof original !== 'function') return;
    boot.originals[method] = original;
    var wrapped = function (opt) {
      opt = opt || {};
      var out = Object.assign({}, opt);
      var id = ++boot.lastId;
      var startTime = Date.now();
      out.header = out.header || {};
      out.data = out.data || {};
      record('network:request-start', { id: id, method: method, option: out, startTime: startTime });
      function finish(key, res) {
        var payload = { id: id, method: method, option: out, startTime: startTime, endTime: Date.now() };
        payload[key] = res;
        record('network:request-finished', payload);
      }
      out.success = function (res) {
        finish('response', res);
        if (typeof opt.success === 'function') opt.success.apply(this, arguments);
      };
      out.fail = function (err) {
        finish('error', err);
        if (typeof opt.fail === 'function') opt.fail.apply(this, arguments);
      };
      return original.call(wx, out);
    };
    Object.defineProperty(wx, method, { configurable: true, get: function () { return wrapped; } });
  });

  function onError(err) {
    record('error', err);
  }
  if (typeof wx.onError === 'function') wx.onError(onError);

  var registers = {};
  LIFECYCLES.forEach(function (name) {
    var original = wx[name];
    if (typeof original !== 'function') return;
    registers[name] = original;
    original.call(wx, function () {
      if (boot.released) return;
      if (boot.lifecycle.length >= LIFECYCLE_LIMIT) boot.lifecycle.shift();
      boot.lifecycle.push({ seq: ++boot.seq, name: name, args: Array.prototype.slice.call(arguments) });
    });
  });

  function invoke(fn, event) {
    try {
      fn.apply(null, event.args);
    } catch (e) {
      console.error('[we-debug] replay ' + event.name + ' failed', e);
    }
  }

  var captured = {};
  function capture() {
    if (boot.released) return;
    Object.keys(registers).forEach(function (name) {
      if (captured[name]) return;
      var original = registers[name];
      captured[name] = original;
      var wrapped = function (fn) {
        var result = original.apply(wx, arguments);
        if (typeof fn !== 'function') return result;
        var listener = { name: name, fn: fn, seq: boot.seq, delivered: 0 };
        if (boot.tookOver) {
          var history = boot.lifecycle.filter(function (e) {
            return e.name === name && e.seq <= listener.seq;
          });
          setTimeout(function () {
            history.forEach(function (e) {
              invoke(fn, e);
            });
          }, 0);
        } else {
          boot.listeners.push(listener);
        }
        return result;
      };
      Object.defineProperty(wx, name, { configurable: true, get: function () { return wrapped; } });
    });
  }

  function dispatch(event) {
    boot.listeners.forEach(function (listener) {
      if (listener.name === event.name && event.seq <= listener.seq && event.seq > listener.delivered) {
        listener.delivered = event.seq;
        invoke(listener.fn, event);
      }
    });
  }

  function takeover(emit) {
    var events = boot.events.concat(
      boot.lifecycle.map(function (e) {
        return { seq: e.seq, type: 'lifecycle', payload: e };
      })
    );
    events.sort(function (a, b) {
      return a.seq - b.seq;
    });
    boot.events = [];
    boot.emit = emit;
    boot.tookOver = true;
    if (typeof wx.offError === 'function') wx.offError(onError);
    return events;
  }

  function release() {
    if (boot.released) return;
    boot.released = true;
    Object.keys(captured).forEach(function (name) {
      Object.defineProperty(wx, name, { configurable: true, writable: true, value: captured[name] });
    });
    boot.listeners = [];
    boot.lifecycle = [];
  }

  function fail(e) {
    console.error('[we-debug] load subpackage failed', e);
  }
  if (typeof require.async !== 'function') {
    release();
    return fail(new Error('require.async is not supported'));
  }
  ${load(option)}.then(
    function () {
      setTimeout(release, 0);
    },
    function (e) {
      release();
      fail(e);
    }
  );
})();
`;
}

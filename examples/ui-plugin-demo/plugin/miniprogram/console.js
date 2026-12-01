const LEVELS = ['log', 'info', 'warn', 'error', 'debug'];
const MAX_LOGS = 200;
const MAX_TEXT = 5000;
const FLUSH_DELAY = 100;

let ui = null;
let panel = null;
let logs = [];
let seq = 0;
let timer = null;
let recording = false;

function pad(n, len = 2) {
  return `000${n}`.slice(-len);
}

function formatTime(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(
    date.getMilliseconds(),
    3
  )}`;
}

function describeFunction(fn) {
  return `ƒ ${fn.name || 'anonymous'}()`;
}

function describeError(err) {
  return err.stack || `${err.name}: ${err.message}`;
}

function stringify(value, space) {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return describeFunction(value);
  if (typeof value === 'symbol') return value.toString();
  if (value instanceof Error) return describeError(value);
  if (value === null || typeof value !== 'object') return String(value);

  const seen = [];
  try {
    return JSON.stringify(
      value,
      (key, v) => {
        if (v === undefined) return 'undefined';
        if (typeof v === 'function') return describeFunction(v);
        if (typeof v === 'symbol') return v.toString();
        if (typeof v === 'bigint') return `${v}n`;
        if (v instanceof Error) return describeError(v);
        if (v && typeof v === 'object') {
          if (seen.indexOf(v) !== -1) return '[Circular]';
          seen.push(v);
        }
        return v;
      },
      space
    );
  } catch (err) {
    return Object.prototype.toString.call(value);
  }
}

function truncate(text) {
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…(${text.length - MAX_TEXT} more)` : text;
}

function flush() {
  timer = null;
  ui.updatePanel(panel, { props: { logs: logs.slice() } });
}

function scheduleFlush() {
  if (!timer) timer = setTimeout(flush, FLUSH_DELAY);
}

function record(level, args) {
  const text = truncate(args.map(a => stringify(a)).join(' '));
  const detail = truncate(args.map(a => stringify(a, 2)).join('\n'));
  logs.push({
    id: ++seq,
    level,
    time: formatTime(new Date()),
    text,
    detail: detail === text ? '' : detail
  });
  if (logs.length > MAX_LOGS) logs = logs.slice(logs.length - MAX_LOGS);
  scheduleFlush();
}

function hookConsole() {
  LEVELS.forEach(level => {
    const original = console[level];
    if (typeof original !== 'function') return;
    console[level] = function (...args) {
      original.apply(console, args);
      if (recording) return;
      recording = true;
      try {
        record(level, args);
      } finally {
        recording = false;
      }
    };
  });
}

function install(scopedUI) {
  ui = scopedUI;
  panel = ui.createPanel({ component: 'console', title: 'Console', props: { logs: [] } });
  ui.addPanel(panel);
  hookConsole();
}

function clear() {
  logs = [];
  if (timer) clearTimeout(timer);
  flush();
}

module.exports = { install, clear };

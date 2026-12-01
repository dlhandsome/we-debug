export const PLUGIN_NAME = '@we-debug/cli';

export const DEFAULT_CONFIG_FILE = 'wedebug.config.js';

/** 默认不遍历的目录名 */
export const DEFAULT_EXCLUDE_DIRS = ['node_modules', '.git'];

/** 需要读入内容并经过注入流程的文件类型 */
export const TRANSFORM_EXTNAMES = ['.wxml', '.json', '.js'];

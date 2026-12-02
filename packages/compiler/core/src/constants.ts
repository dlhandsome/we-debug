export const PLUGIN_NAME = '@we-debug/compiler-core';

/** 需要读入内容并经过注入流程的文件类型 */
export const TRANSFORM_EXTNAMES = ['.wxml', '.json', '.js', '.ts'];

export const HOST_COMPONENT_NAME = 'we-debug-host';

export const HOST_DIR = 'we-debug-host';

export const GENERIC_NAME = 'plugin-host';

export const DEFAULT_NPM_DIRNAME = 'miniprogram_npm';

export const DEFAULT_SUBPACKAGE_ROOT = 'we-debug-pkg';

export const DEFAULT_BOOT_BUFFER_SIZE = 200;

export const STUB_FILE = 'we-debug-stub.js';

export const SUBPACKAGE_NPM_DIRNAME = 'miniprogram_npm';

export const SUBPACKAGE_ENTRY_DIR = 'entry';

export const PLACEHOLDER_PAGE = 'placeholder/index';

export const WE_DEBUG_SCOPE = '@we-debug/';

/** 只在 node 端使用、不需要拷进分包的包 */
export const COMPILER_PACKAGES = ['@we-debug/cli', '@we-debug/gulp-tool', '@we-debug/compiler-core'];

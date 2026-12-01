const builds = {
  'gulp-tool': {
    name: 'gulp-tool',
    option: {
      base: 'packages/compiler/gulp-tool/src',
      allowEmpty: true
    },
    tsSrc: 'packages/compiler/gulp-tool/src/**/*.ts',
    scriptsSrc: 'packages/compiler/gulp-tool/src/**/*.js',
    dest: 'packages/compiler/gulp-tool/dist/',
    pkg: 'packages/compiler/gulp-tool/package.json'
  },
  'compiler-core': {
    name: 'compiler-core',
    first: true,
    option: {
      base: 'packages/compiler/core/src',
      allowEmpty: true
    },
    tsSrc: 'packages/compiler/core/src/**/*.ts',
    dest: 'packages/compiler/core/dist/',
    pkg: 'packages/compiler/core/package.json'
  },
  cli: {
    name: 'cli',
    option: {
      base: 'packages/compiler/cli/src',
      allowEmpty: true
    },
    tsSrc: 'packages/compiler/cli/src/**/*.ts',
    dest: 'packages/compiler/cli/dist/',
    pkg: 'packages/compiler/cli/package.json'
  },
  core: {
    name: 'core',
    first: true,
    option: {
      base: 'packages/runtime/core/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/core/src/**/*.ts',
    lessSrc: ['packages/runtime/core/src/**/*.less', '!packages/runtime/core/src/less/*.*'],
    copySrc: ['packages/runtime/core/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/core/dist/',
    pkg: 'packages/runtime/core/package.json'
  },
  miniprogram: {
    name: 'miniprogram',
    option: {
      base: 'packages/runtime/miniprogram/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/miniprogram/src/**/*.ts',
    scriptsSrc: 'packages/runtime/miniprogram/src/**/*.js',
    lessSrc: ['packages/runtime/miniprogram/src/**/*.less', '!packages/runtime/miniprogram/src/less/*.*'],
    copySrc: [
      'packages/runtime/miniprogram/src/**',
      '!packages/runtime/miniprogram/src/**.ts',
      '!packages/runtime/miniprogram/src/**.js',
      '!packages/runtime/miniprogram/src/**.ts'
    ],
    dest: 'packages/runtime/miniprogram/dist/',
    pkg: 'packages/runtime/miniprogram/package.json'
  },
  'plugin-launcher': {
    name: 'plugin-launcher',
    option: {
      base: 'packages/runtime/plugin-launcher/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/plugin-launcher/src/**/*.ts',
    lessSrc: 'packages/runtime/plugin-launcher/src/**/*.less',
    copySrc: ['packages/runtime/plugin-launcher/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-launcher/dist/',
    pkg: 'packages/runtime/plugin-launcher/package.json'
  },
  'plugin-network': {
    name: 'plugin-network',
    option: {
      base: 'packages/runtime/plugin-network/src',
      allowEmpty: true
    },
    scriptsSrc: 'packages/runtime/plugin-network/src/**/*.js',
    lessSrc: 'packages/runtime/plugin-network/src/**/*.less',
    copySrc: ['packages/runtime/plugin-network/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-network/dist/',
    pkg: 'packages/runtime/plugin-network/package.json'
  },
  'plugin-api': {
    name: 'plugin-api',
    option: {
      base: 'packages/runtime/plugin-api/src',
      allowEmpty: true
    },
    scriptsSrc: 'packages/runtime/plugin-api/src/**/*.js',
    dest: 'packages/runtime/plugin-api/dist/',
    pkg: 'packages/runtime/plugin-api/package.json'
  },
  'plugin-error': {
    name: 'plugin-error',
    option: {
      base: 'packages/runtime/plugin-error/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/plugin-error/src/**/*.ts',
    lessSrc: 'packages/runtime/plugin-error/src/**/*.less',
    copySrc: ['packages/runtime/plugin-error/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-error/dist/',
    pkg: 'packages/runtime/plugin-error/package.json'
  },
  'plugin-router': {
    name: 'plugin-router',
    option: {
      base: 'packages/runtime/plugin-router/src',
      allowEmpty: true
    },
    scriptsSrc: 'packages/runtime/plugin-router/src/**/*.js',
    lessSrc: 'packages/runtime/plugin-router/src/**/*.less',
    copySrc: ['packages/runtime/plugin-router/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-router/dist/',
    pkg: 'packages/runtime/plugin-router/package.json'
  },
  'plugin-vconsole': {
    name: 'plugin-vconsole',
    option: {
      base: 'packages/runtime/plugin-vconsole/src',
      allowEmpty: true
    },
    scriptsSrc: 'packages/runtime/plugin-vconsole/src/**/*.js',
    lessSrc: 'packages/runtime/plugin-vconsole/src/**/*.less',
    copySrc: ['packages/runtime/plugin-vconsole/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-vconsole/dist/',
    pkg: 'packages/runtime/plugin-vconsole/package.json'
  },
  'plugin-navigate': {
    name: 'plugin-navigate',
    option: {
      base: 'packages/runtime/plugin-navigate/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/plugin-navigate/src/**/*.ts',
    lessSrc: 'packages/runtime/plugin-navigate/src/**/*.less',
    copySrc: ['packages/runtime/plugin-navigate/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-navigate/dist/',
    pkg: 'packages/runtime/plugin-navigate/package.json'
  },
  'plugin-appdata': {
    name: 'plugin-appdata',
    option: {
      base: 'packages/runtime/plugin-appdata/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/plugin-appdata/src/**/*.ts',
    lessSrc: 'packages/runtime/plugin-appdata/src/**/*.less',
    copySrc: ['packages/runtime/plugin-appdata/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-appdata/dist/',
    pkg: 'packages/runtime/plugin-appdata/package.json'
  },
  'plugin-storage': {
    name: 'plugin-storage',
    option: {
      base: 'packages/runtime/plugin-storage/src',
      allowEmpty: true
    },
    tsSrc: 'packages/runtime/plugin-storage/src/**/*.ts',
    lessSrc: 'packages/runtime/plugin-storage/src/**/*.less',
    copySrc: ['packages/runtime/plugin-storage/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-storage/dist/',
    pkg: 'packages/runtime/plugin-storage/package.json'
  },
  'plugin-ui-check': {
    name: 'plugin-ui-check',
    option: {
      base: 'packages/runtime/plugin-ui-check/src',
      allowEmpty: true
    },
    scriptsSrc: 'packages/runtime/plugin-ui-check/src/**/*.js',
    lessSrc: 'packages/runtime/plugin-ui-check/src/**/*.less',
    copySrc: ['packages/runtime/plugin-ui-check/src/**/*.{wxml,json}'],
    dest: 'packages/runtime/plugin-ui-check/dist/',
    pkg: 'packages/runtime/plugin-ui-check/package.json'
  }
};

if (process.env.TARGET) {
  module.exports = [].concat(builds[process.env.TARGET]);
} else {
  module.exports = Object.keys(builds).map(k => builds[k]);
}

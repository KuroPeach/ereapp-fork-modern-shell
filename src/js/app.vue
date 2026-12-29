<script setup>
import { DArrowRight, HomeFilled } from '@element-plus/icons-vue';
import {
  CategoryScale,
  Chart as ChartJS,
  Colors,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';
import { ElNotification } from 'element-plus';
import semver from 'semver';
import {
  computed,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  useTemplateRef,
  watch,
} from 'vue';
import { Line } from 'vue-chartjs';

import { loggerLevelEnum } from '@/era/const';
import ConfigDialog from '@/js/components/config-dialog.vue';
import CopyrightDialog from '@/js/components/copyright-dialog.vue';
import PrintBlock from '@/js/components/print-block.vue';
import { createInputController } from '@/js/composables/input-controller';
import connector from '@/js/utils/connector';
import { lineType } from '@/js/utils/embedded';
import { createLineBuilders } from '@/js/utils/line-builders';
import { contentMargin, getCommonStyle, setImage } from '@/js/utils/overlay';
import { getGameVersion, safelyGetObjectEntry } from '@/js/utils/value-utils';
import ModernShell from '@/js/shell/ModernShell.vue';
import {
  dispatchUiIntent,
  shellState,
  notifyShellClear,
  pushBacklogPassage,
  finalizePendingTrainSoftClear,
  getShellSnapshot,
} from '@/js/shell/shell-store';

// -----------------------
// Chart registration & feature probes
// -----------------------
ChartJS.register(
  AnnotationPlugin,
  CategoryScale,
  Colors,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
);

// Theme probe: attempt to detect dark mode fallback
let darkDisabled;
try {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = window.getComputedStyle(document.documentElement, null).color;
  darkDisabled = ctx.fillStyle !== '#ffffff';
} catch (_) {
  darkDisabled = true;
}

if (darkDisabled) {
  document.documentElement.style.color = 'white';
  document.documentElement.style.backgroundColor = '#121212';
  document.documentElement.style.setProperty(
    '--el-border-color-lighter',
    '#363637',
  );
  document.documentElement.style.setProperty(
    '--el-fill-color-blank',
    'transparent',
  );
  document.documentElement.style.setProperty('--el-bg-color', '#141414');
  document.documentElement.style.setProperty(
    '--el-text-color-primary',
    '#e5eaf3',
  );
}

// -----------------------
// Reactive state
// -----------------------
const appVersion = ref('');
const buttonValCount = ref(0);
const copyrightVisible = ref(false);
const configVisible = ref(false);
const defaultSetting = ref({});
const inputParam = ref({});
const lines = ref([]);
const gameBase = ref({});
const gameConfig = ref({});
const backSetting = ref({
  url: undefined,
  opacity: 1,
  posX: '',
  posY: '',
  size: '',
});
const overSetting = ref({
  url: undefined,
  opacity: 1,
  posX: '',
  posY: '',
  size: '',
});
const mainScrollbar = useTemplateRef('mainScrollbar');
const mainInput = useTemplateRef('mainInput');
const _location = location;
const currentFont = ref('');

let clearFlag = false;
let buffer = [];
let loadingFlag = true;
let lineSeq = 0;
let pendingUiIntents = [];
let audioControl = new Audio();
const modernShellRef = useTemplateRef('modernShellRef');

const {
  getButtonObject,
  getDividerObject,
  getImageObject,
  getInColRowObject,
  getMultiColumnObjects,
  getParagraphStyle,
  getProgressObject,
  getTextObject,
  getValidOffset,
  getValidWidth,
  getWholeImageObject,
} = createLineBuilders({ buttonValCount, defaultSetting, inputParam });

const {
  continueReturning,
  resetInput,
  returnFromButton,
  returnFromInput,
  showInput,
} = createInputController({
  buttonValCount,
  defaultSetting,
  inputParam,
  showLines,
});

function tagLine(obj) {
  if (obj.id === undefined) {
    obj.id = ++lineSeq;
  }
  return obj;
}

const stableLineKeys = computed(() =>
  Boolean(safelyGetObjectEntry(gameConfig.value, 'config.system.disableClear')),
);

const shellMode = computed(() =>
  safelyGetObjectEntry(gameConfig.value, 'config.window.shell') === 'modern'
    ? 'modern'
    : 'classic',
);

watch(
  shellMode,
  (mode) => {
    if (typeof document === 'undefined') return;
    const isModern = mode === 'modern';
    document.documentElement.classList.toggle('era-shell-modern', isModern);
    if (document.body) {
      document.body.classList.toggle('era-shell-modern', isModern);
    }
  },
  { immediate: true },
);

function getMainStyleFn() {
  return getMainStyle.value;
}

window.ere = window.ere || {};
window.ere.showShellState = () => getShellSnapshot(shellMode.value);

function getLineKeyRoot(line, index) {
  return stableLineKeys.value ? line.id : index;
}

// keep #app's --app-font in sync: set when currentFont has a value, remove when empty
watch(
  currentFont,
  (v) => {
    const host = document.getElementById('app');
    if (!host) return;
    if (v) {
      host.style.setProperty('--app-font', v);
    } else {
      host.style.removeProperty('--app-font');
    }
  },
  { immediate: true },
);

// -----------------------
// Computed styles
// -----------------------
const getMainStyle = computed(() => ({
  '--el-font-size-base': `${safelyGetObjectEntry(gameConfig.value, 'config.window.fontSize') || 16}px`,
}));
// window.innerHeight 不是响应式的：旋转屏幕后 computed 不会重算，
// 主区域高度会停留在旋转前的值。用一个 ref 跟着视口变化。
const viewportHeight = ref(
  typeof window === 'undefined' ? 0 : window.innerHeight,
);
const viewportWidth = ref(
  typeof window === 'undefined' ? 0 : window.innerWidth,
);

function syncViewportSize() {
  if (typeof window === 'undefined') return;
  viewportHeight.value = window.innerHeight;
  viewportWidth.value = window.innerWidth;
}

if (typeof window !== 'undefined') {
  window.addEventListener('resize', syncViewportSize);
  window.addEventListener('orientationchange', syncViewportSize);
  // 折叠屏展开/收起不一定会触发 resize，补一个 visualViewport 监听
  window.visualViewport?.addEventListener?.('resize', syncViewportSize);
}

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return;
  window.removeEventListener('resize', syncViewportSize);
  window.removeEventListener('orientationchange', syncViewportSize);
  window.visualViewport?.removeEventListener?.('resize', syncViewportSize);
});

const mainHeight = computed(() => viewportHeight.value - contentMargin);

// -----------------------
// Basic UI helpers
// -----------------------
const isScroll = computed(() => {
  const forceScroll = safelyGetObjectEntry(
    gameConfig.value,
    'config.system.disableClear',
  );
  const scroll = safelyGetObjectEntry(gameConfig.value, 'config.system.scroll');
  return forceScroll || scroll !== false;
});

function scrollToInput() {
  // 双栏模式下正文滚动在 ModernShell 内部的 scrollbar 里，宿主的
  // mainScrollbar 位于 v-else 分支，取不到；两处都要兜。
  const shellApi = modernShellRef.value;
  const scrollbar =
    shellMode.value === 'modern' && shellApi
      ? shellApi.getScrollbar()
      : mainScrollbar.value;
  const hostInput = mainInput.value;
  let input =
    shellMode.value === 'modern' && shellApi
      ? shellApi.getInput()
      : hostInput;
  input = input?.input ?? input?.ref ?? input ?? hostInput?.input ?? hostInput?.ref ?? hostInput;

  if (isScroll.value) {
    if (scrollbar) {
      // 直接滚到底：Element Plus 的 setScrollTop 会自行裁剪到合法范围，
      // 比手算 scrollHeight - 视口高度更稳（折叠屏/横竖屏切换时视口高度会变）
      const wrap = scrollbar.wrapRef;
      const target = wrap ? wrap.scrollHeight : scrollbar.$el?.scrollHeight;
      if (typeof target === 'number' && target > 0) {
        scrollbar.setScrollTop(target);
      }
    }
    // 手机上不要主动 focus 输入框：Android WebView 里 focus 会直接弹出软键盘，
    // 滚动到底部时每段都 focus 一次，就会「莫名其妙被选中并调出输入法」。
    // 只在确实是文本输入场景（非 any 键）且用户已经点过输入框时才聚焦。
    if (input && inputParam.value.show && !isAndroidWebView()) {
      input.focus();
    }
  } else {
    if (!isAndroidWebView()) {
      input?.focus({ preventScroll: true });
    }
  }
}

/** 安卓 WebView 下 focus 会弹软键盘，需特殊处理 */
function isAndroidWebView() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

/** @param {{[lineCount]:number,clearKey:string}} [param] */
function clear(param) {
  const lineCount = Number(param?.lineCount);
  let ret = lines.value.length + buffer.length;
  if (isNaN(lineCount) || lineCount > lines.value.length) {
    const wasTrainMode =
      shellState.scene?.mode === 'train' ||
      shellState.trainLineWatermark > 0;
    clearFlag = true;
    buffer = [];
    pendingUiIntents = [];
    buttonValCount.value = 0;
    notifyShellClear({ preserveTrainShell: wasTrainMode });
    ret = 0;
  } else if (lineCount > 0) {
    if (buffer.length > lineCount) {
      buffer.splice(buffer.length - lineCount, lineCount);
      pendingUiIntents = pendingUiIntents.filter(
        (item) => item.bufferIndex < buffer.length,
      );
    } else {
      lines.value.splice(
        lines.value.length + buffer.length - lineCount,
        lineCount - buffer.length,
      );
      buffer = [];
      pendingUiIntents = [];
    }
    ret = lines.value.length + buffer.length;
  }
  if (param?.clearKey) {
    connector.returnInput(param.clearKey, ret);
  }
}

// -----------------------
// State mutation & rendering helpers
// -----------------------
function handleChange(obj) {
  showLines();
  obj.id = lines.value.at(-1)?.id ?? tagLine(obj).id;
  lines.value.splice(lines.value.length - 1, 1, obj);
  nextTick(scrollToInput);
}

function handlePush(obj, flush) {
  if (
    safelyGetObjectEntry(gameConfig.value, 'config.system.collapseBlankLines')
  ) {
    const total = lines.value.length + buffer.length;
    if (total > 0) {
      const at = (offset) =>
        offset < buffer.length
          ? buffer[buffer.length - 1 - offset]
          : lines.value[lines.value.length - 1 - (offset - buffer.length)];
      const lastLine = at(0);
      if (obj.type === lineType.lineUp) {
        obj['show'] =
          lastLine.type !== lineType.lineUp &&
          lastLine.type !== lineType.divider;
      } else if (obj.type === lineType.divider) {
        if (lastLine.type === lineType.divider) {
          obj['show'] = !!obj.content;
        } else {
          let offset = 0;
          while (offset < total && at(offset).type === lineType.lineUp) {
            at(offset)['show'] = false;
            ++offset;
          }
          obj['show'] = offset >= total || at(offset).type !== lineType.divider;
        }
      }
    } else {
      obj['show'] = obj.type !== lineType.lineUp;
    }
  }
  buffer.push(tagLine(obj));
  if (loadingFlag || flush) {
    showLines();
  }
}

const logCbArr = [];
logCbArr[loggerLevelEnum.info] = console.log;
logCbArr[loggerLevelEnum.warn] = console.warn;
logCbArr[loggerLevelEnum.debug] = console.log;
logCbArr[loggerLevelEnum.error] = console.error;

function log(data) {
  const level =
    '[' + (loggerLevelEnum.keys[data.level] ?? 'info').toUpperCase() + ']';
  const date = new Date();
  const timestamp = `${date.toLocaleString('zh-CN')}.${date.getMilliseconds().toString().padStart(3, '0')}`;
  const logCb = logCbArr[data.level ?? loggerLevelEnum.info];
  if (data.stack) {
    if (typeof data.message === 'string') {
      logCb(timestamp, level, data.message, '\n ', data.stack);
    } else {
      logCb(timestamp, level, data.message, data.stack);
    }
  } else {
    logCb(timestamp, level, data.message);
  }
}

function resetData() {
  buttonValCount.value = 0;
  defaultSetting.value = {
    colOffset: 0,
    colWidth: 24,
    gutter: 0,
    textAlign: 'left',
    trigger: 'keydown',
    verticalAlign: 'top',
    horizontalAlign: 'start',
  };
  resetInput();
  clear();
}

function setHorizontalAlign(align) {
  if (
    align === 'start' ||
    align === 'end' ||
    align === 'center' ||
    align === 'space-around' ||
    align === 'space-between' ||
    align === 'space-evenly'
  ) {
    defaultSetting.value.horizontalAlign = align;
  }
}

function setVerticalAlign(align) {
  if (align === 'top' || align === 'bottom' || align === 'middle') {
    defaultSetting.value.verticalAlign = align;
  }
}

function setToBottom() {
  handlePush({ type: lineType.empty }, true);
}

function setTrigger(trigger) {
  if (trigger === 'keydown' || trigger === 'keyup') {
    defaultSetting.value.trigger = trigger;
  }
}

function showLines() {
  const baseLen = clearFlag ? 0 : lines.value.length;
  const intentsToDispatch = pendingUiIntents;
  pendingUiIntents = [];
  if (clearFlag) {
    clearFlag = false;
    lines.value.splice(0, lines.value.length, ...buffer);
  } else {
    lines.value.push(...buffer);
  }
  // 回看记录：把这一批新提交的正文行存成一幕（清屏前的整批也算一幕）。
  // pushBacklogPassage 自己会剔除纯 UI 行、空行与无正文的批，返回 false
  // 表示这一批没东西可记，不会在回看里堆空条目。
  try {
    pushBacklogPassage(buffer);
  } catch (_) {
    // 回看是附加功能，记录失败绝不能影响正文渲染
  }
  for (const item of intentsToDispatch) {
    dispatchUiIntent(item.intent, {
      channel: item.channel,
      totalLines: baseLen + item.bufferIndex,
      valCount: buttonValCount.value,
    });
  }
  if (shellState.trainSoftClear) {
    finalizePendingTrainSoftClear();
  }
  if (safelyGetObjectEntry(gameConfig.value, 'config.system.disableClear')) {
    const limit =
      safelyGetObjectEntry(gameConfig.value, 'config.window.limit') ?? 512;
    if (lines.value.length > limit) {
      lines.value.splice(0, lines.value.length - limit);
    }
  }
  buffer = [];
  nextTick(scrollToInput);
}

function throwError(data) {
  log(data);
  ElNotification({
    duration: 0,
    message: JSON.stringify(data.message),
    title: '脚本错误 (Script Error)',
    type: 'error',
  });
}

const overStyle = computed(() => ({
  ...getCommonStyle(overSetting.value, mainHeight.value),
  zIndex: 99,
}));

const backStyle = computed(() => ({
  ...getCommonStyle(backSetting.value, mainHeight.value),
  zIndex: -1,
}));

// -----------------------
// Connector registrations
// -----------------------
resetData();
connector.register('_config', () => (configVisible.value = true));
connector.register('_copyright', () => (copyrightVisible.value = true));
connector.register('_version', (version) => {
  if (version === true) {
    fetch(
      // 指向本仓库：用 GitHub raw 的 VERSION 文件做版本检查
      `https://raw.githubusercontent.com/KuroPeach/ereapp-fork-modern-shell/main/VERSION?${new Date().getTime()}`,
    )
      .then((response) =>
        response.text().then((chunk) => {
          const latest = chunk.replace(/\s/g, '');
          if (semver.satisfies(latest, `>${appVersion.value}`)) {
            ElNotification({
              dangerouslyUseHTMLString: true,
              duration: 5000,
              message: h('span', null, [
                `发现新引擎版本 v${latest}（现在为 v${appVersion.value}）！请前往 `,
                h(
                  'a',
                  {
                    href: 'https://github.com/KuroPeach/ereapp-fork-modern-shell/releases/latest',
                    target: '_blank',
                  },
                  '发布页',
                ),
                ' 下载最新版本！',
                h('br'),
                `A new engine version v${latest} is available (current v${appVersion.value}). Please download the latest version from the release page.`,
              ]),
              title: '发现新版本 (Update Available)',
              type: 'success',
            });
          }
        }),
      )
      .catch(() =>
        ElNotification({
          duration: 1500,
          message: '网络异常 (Network Error)',
          title: '引擎更新检查失败 (Update Check Failed)',
          type: 'warning',
        }),
      );
  } else {
    appVersion.value = version;
  }
});

connector.register('clear', clear);
connector.register('drawLine', (data) =>
  handlePush(getDividerObject(data), data.config?.flush),
);
connector.register('error', throwError);
connector.register('findNewVersion', (data) => {
  let message = `发现新游戏版本 v${getGameVersion(data.new)}（现在为 v${getGameVersion(data.now)}）！请前往 ${data.update ? `<a href="${data.update}" target="_blank">发布页</a>` : '发布页'} 下载最新版本！`;
  if (data['baseZip']) {
    message += `或者 <a href="era://${data['baseZip'].replace('${VERSION}', getGameVersion(data.new))}" target="_blank">点击此处</a> 仅下载最新版本游戏程序（不包括资源）！`;
  }
  message += `<br />A new game version v${getGameVersion(data.new)} is available (current v${getGameVersion(data.now)}). Please download the latest version from the release page.${data['baseZip'] ? ' Or download only the latest game program (resources not included).' : ''}`;
  ElNotification({
    dangerouslyUseHTMLString: true,
    duration: 15000,
    message,
    title: '发现新版本 (Update Available)',
    type: 'success',
  });
});
connector.register('input', showInput);
connector.register('log', log);
/**
 * @typedef {Object} NotifyObject
 * @property {string|({[color]:string,content:string,[fontSize]:string,[fontWeight]:string}|{isBr:number}|{isBr:number}|string)[]} content content of the notification
 * @property {string} [title] title of the notification
 * @property {'primary'|'success'|'warning'|'danger'|'info'} [type] type of the notification, see the enum
 * @property {number} [duration] duration of the notification, microsecond
 */
connector.register(
  'notify',
  /*** @param {NotifyObject} data */
  (data) => {
    const children = [];
    if (Array.isArray(data.content)) {
      data.content.forEach((e) => {
        if (typeof e === 'object') {
          if (e.content !== undefined) {
            children.push(
              h(
                'span',
                {
                  style: `color:${e.color};font-size:${e.fontSize};font-weight:${e.fontWeight}`,
                },
                e.content.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
              ),
            );
          } else if (e.isBr > 0) {
            for (let i = 0; i < e.isBr; ++i) {
              children.push(h('br'));
            }
          } else if (e.isBlank > 0) {
            for (let i = 0; i < e.isBlank; ++i) {
              children.push(h('span', null, '&nbsp;'));
            }
          }
        } else {
          children.push(
            h('span', null, e.replace(/</g, '&lt;').replace(/>/g, '&gt;')),
          );
        }
      });
    } else {
      data.content
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .split('\n')
        .forEach((e, i) => {
          if (i > 0) {
            children.push(h('br'));
          }
          children.push(e);
        });
    }
    ElNotification({
      dangerouslyUseHTMLString: true,
      duration: data.duration >= 0 ? data.duration : 5000,
      message: h('span', null, children),
      title: data.title || '',
      type: data.type || '',
    });
  },
);
connector.register('prepare', () => (loadingFlag = false));

let intervalId = undefined;
connector.register('playMusic', ({ path, config }) => {
  if (config.fade === true) {
    if (typeof config.fadeInternal === 'number') {
      config.fadeInternal = Math.min(Math.max(config.fadeInternal, 100), 500);
    } else {
      config.fadeInternal = 100;
    }
    if (intervalId !== undefined) {
      clearInterval(intervalId);
    }
    const volume = audioControl.volume,
      delta = Math.max(0.05, audioControl.volume / 5);
    let isFadeOut = true;
    intervalId = setInterval(() => {
      if (isFadeOut) {
        if (
          (audioControl.volume = Math.max(audioControl.volume - delta, 0)) === 0
        ) {
          audioControl.loop = !!config.loop;
          audioControl.src = path;
          audioControl.load();
          audioControl.play();
          isFadeOut = false;
        }
      } else if (
        (audioControl.volume = Math.min(
          audioControl.volume + delta,
          volume,
        )) === volume
      ) {
        audioControl.volume = volume;
        clearInterval(intervalId);
        intervalId = undefined;
      }
    }, config.fadeInternal);
  } else {
    audioControl.loop = !!config.loop;
    audioControl.src = path;
    audioControl.load();
    audioControl.play();
  }
});

function enqueueUiPayload(data, channel, bufferIndex) {
  const uiIntent = data?.config?.__ui;
  if (uiIntent && typeof uiIntent === 'object') {
    pendingUiIntents.push({
      intent: uiIntent,
      channel,
      bufferIndex,
    });
    return uiIntent;
  }
  return undefined;
}

function isPureUiControl(data) {
  const content = data?.content;
  return (
    Boolean(data?.config?.__ui) &&
    (content === '' ||
      content === undefined ||
      content === null ||
      (Array.isArray(content) && content.length === 0))
  );
}

function getHiddenUiPlaceholder(data) {
  return {
    _s: data?._s,
    contents: [],
    isList: false,
    show: false,
    type: lineType.text,
    __uiOnly: true,
  };
}

function pushWithUi(channel, data, buildObj) {
  enqueueUiPayload(data, channel, buffer.length);
  if (channel === 'print' && isPureUiControl(data)) {
    handlePush(getHiddenUiPlaceholder(data), data?.config?.flush);
    return;
  }
  const obj = buildObj(data);
  if (data?.config?.__ui) {
    obj.__ui = data.config.__ui;
  }
  handlePush(obj, data?.config?.flush);
}

connector.register('print', (data) => pushWithUi('print', data, getTextObject));
connector.register('printButton', (data) =>
  pushWithUi('printButton', data, getButtonObject),
);
connector.register('printImage', (data) =>
  handlePush(getImageObject(data), data.config?.flush),
);
connector.register('printLineChart', (data) => {
  data.type = lineType.lineChart;
  try {
    if (Array.isArray(data.options.scales?.x?.ticks?.callback)) {
      data.options.scales.x.ticks.callback = new Function(
        ...data.options.scales.x.ticks.callback,
      );
    }
  } catch (_) {
    // empty
  }
  try {
    if (Array.isArray(data.options.scales?.y?.ticks?.callback)) {
      data.options.scales.y.ticks.callback = new Function(
        ...data.options.scales.y.ticks.callback,
      );
    }
  } catch (_) {
    // empty
  }
  handlePush(data);
});
connector.register('println', (data) =>
  handlePush({ _s: data._s, type: lineType.lineUp }),
);
connector.register('printMultiCols', (data) =>
  handlePush(getMultiColumnObjects(data), data.config?.flush),
);
connector.register('printInColRows', (data) =>
  handlePush(getInColRowObject(data)),
);
connector.register('printProgress', (data) =>
  handlePush(getProgressObject(data), data.config?.flush),
);
connector.register('printWholeImage', (data) =>
  handlePush(getWholeImageObject(data), data.config?.flush),
);
connector.register('replaceInColRows', (data) =>
  handleChange(getInColRowObject(data)),
);
connector.register('replaceText', (data) => handleChange(getTextObject(data)));
connector.register('resumeMusic', () => {
  if (audioControl.readyState > 0) audioControl.play();
});
connector.register(
  'setAlign',
  (align) => (defaultSetting.value.textAlign = align),
);
connector.register('setBack', (_set) => setImage(backSetting, _set));
connector.register('setColor', (color) => (defaultSetting.value.color = color));
connector.register('setConfig', (_config) => {
  gameConfig.value = _config;
  document.documentElement.style.fontSize = `${safelyGetObjectEntry(gameConfig.value, 'config.window.fontSize') || 16}px`;
  audioControl.volume =
    (safelyGetObjectEntry(gameConfig.value, 'config.window.audio') ?? 100) /
    100;
  currentFont.value =
    safelyGetObjectEntry(gameConfig.value, 'config.window.fontFamily') ||
    'EraMono SC';
});
connector.register(
  'setGameBase',
  /** @param {EraGameBase} _gameBase */
  (_gameBase) => {
    gameBase.value = _gameBase;
    if (_gameBase.author) {
      document.title = `${_gameBase.title} v${_gameBase.versionName ?? getGameVersion(_gameBase.version)} @ ${_gameBase.gameCode}`;
    }
    if (_gameBase.versionCheck !== undefined) {
      fetch(`${_gameBase.versionCheck}?${new Date().getTime()}`)
        .then((response) =>
          response.text().then((chunk) => {
            const versionArr = chunk.toString().split('\n'),
              newVersion = Number(versionArr[0]);
            if (newVersion > _gameBase.version) {
              ElNotification({
                dangerouslyUseHTMLString: 1,
                duration: 15000,
                message: h('span', null, [
                  `发现新游戏版本 v${getGameVersion(
                    newVersion,
                  )}（现在为 v${getGameVersion(_gameBase.version)}）！请前往 `,
                  _gameBase.site
                    ? h(
                        'a',
                        { href: _gameBase.site, target: '_blank' },
                        '发布页',
                      )
                    : '发布页',
                  ' 下载最新版本！',
                  h('br'),
                  `A new game version v${getGameVersion(newVersion)} is available (current v${getGameVersion(_gameBase.version)}). Please download the latest version from the release page.`,
                ]),
                title: '发现新版本 (Update Available)',
                type: 'success',
              });
            }
          }),
        )
        .catch(() =>
          ElNotification({
            duration: 1500,
            message: '网络异常 (Network Error)',
            title: '游戏更新检查失败 (Update Check Failed)',
            type: 'warning',
          }),
        );
    }
  },
);
connector.register('setHorizontalAlign', setHorizontalAlign);
connector.register(
  'setOffset',
  (offset) => (defaultSetting.value.colOffset = getValidOffset(offset)),
);
connector.register('setOverlay', (_set) => setImage(overSetting, _set));
connector.register(
  'setWidth',
  (width) => (defaultSetting.value.colWidth = getValidWidth(width)),
);
connector.register('setTitle', (title) => (document.title = title));
connector.register('setToBottom', setToBottom);
connector.register('setTrigger', setTrigger);
connector.register('setVerticalAlign', setVerticalAlign);
connector.register('stopMusic', () => audioControl.pause());
connector.register('warn', (data) => {
  log(data);
  ElNotification({
    duration: 0,
    message: data.message.toString(),
    title: '脚本警告 (Script Warning)',
    type: 'warning',
  });
});
</script>

<template>
  <ModernShell
    v-if="shellMode === 'modern'"
    ref="modernShellRef"
    :back-style="backSetting"
    :button-val-count="buttonValCount"
    :default-setting="defaultSetting"
    :game-base="gameBase"
    :game-config="gameConfig"
    :get-line-key-root="getLineKeyRoot"
    :get-main-style="getMainStyleFn()"
    :get-paragraph-style="getParagraphStyle"
    :input-param="inputParam"
    :lines="lines"
    :over-style="overSetting"
    :shell-state="shellState"
    @value-return="returnFromButton"
    @input-submit="returnFromInput"
    @input-any="inputParam.any && returnFromInput()"
    @update:input-val="inputParam.val = $event"
    @open-config="configVisible = true"
    @open-copyright="copyrightVisible = true"
    @fast-forward="inputParam.any && continueReturning()"
    @go-home="_location.reload()"
  />
  <el-container v-else data-shell="classic">
    <div :style="overStyle" />
    <div :style="backStyle" />
    <el-main :style="getMainStyle">
      <el-scrollbar
        ref="mainScrollbar"
        :height="`${mainHeight}px`"
        @click.left="returnFromInput"
        @click.right="continueReturning"
      >
        <div class="era-main-content">
          <el-row
            v-for="(line, i) in lines"
            v-show="line.show !== false"
            :key="`row-${getLineKeyRoot(line, i)}`"
            :align="line.align"
            :gutter="line.gutter || defaultSetting.gutter"
            :justify="line.justify"
            :style="getParagraphStyle(line)"
          >
            <template v-if="line.type === lineType.inColRows">
              <el-col
                v-for="(col, j) in line.columns"
                :key="`col-${getLineKeyRoot(line, i)}-${j}`"
                :offset="col.offset"
                :span="col.width"
              >
                <el-row
                  :align="col.align"
                  :gutter="col.gutter || defaultSetting.gutter"
                  :justify="col.justify"
                >
                  <print-block
                    v-for="(suc, k) in col.columns"
                    :key="`col-${getLineKeyRoot(line, i)}-${j}-${k}`"
                    :button-val-count="buttonValCount"
                    :default-setting="defaultSetting"
                    :key-prefix="`col-${getLineKeyRoot(line, i)}-${j}-${k}`"
                    :line="suc"
                    :style="getParagraphStyle(suc)"
                    @value-return="returnFromButton"
                  />
                </el-row>
              </el-col>
            </template>
            <template v-else-if="line.type === lineType.multiCol">
              <el-col :offset="line.offset" :span="line.width">
                <el-row
                  :align="line.align"
                  :gutter="line.gutter"
                  :justify="line.justify"
                >
                  <print-block
                    v-for="(col, j) in line.columns"
                    :key="`col-${getLineKeyRoot(line, i)}-${j}`"
                    :button-val-count="buttonValCount"
                    :default-setting="defaultSetting"
                    :key-prefix="`col-${getLineKeyRoot(line, i)}-${j}`"
                    :line="col"
                    :style="getParagraphStyle(col)"
                    @value-return="returnFromButton"
                  />
                </el-row>
              </el-col>
            </template>
            <div
              v-if="line.type === lineType.empty"
              :style="{ height: `${mainHeight}px` }"
            />
            <br v-else-if="line.type === lineType.lineUp" />
            <Line
              v-else-if="line.type === lineType.lineChart"
              :data="line.data"
              :options="line.options"
            />
            <print-block
              v-else
              :button-val-count="buttonValCount"
              :default-setting="defaultSetting"
              :key-prefix="`col-${getLineKeyRoot(line, i)}`"
              :line="line"
              @value-return="returnFromButton"
            />
          </el-row>
          <el-row>
            <el-col>
              <p>
                <el-input
                  ref="mainInput"
                  v-model="inputParam.val"
                  v-show="inputParam.show"
                  :disabled="!inputParam.key"
                  :placeholder="`${inputParam.any ? '按任意键继续……(Press any key to continue...)' : ''}`"
                  :autofocus="inputParam.show && isScroll"
                  style="height: calc(var(--el-font-size-base) * 2)"
                />
              </p>
            </el-col>
          </el-row>
        </div>
      </el-scrollbar>
      <div
        style="
          background-color: #404040;
          border-radius: 56%;
          line-height: 20px;
          padding-bottom: 2px;
          padding-top: 7px;
          position: fixed;
          opacity: 0.5;
          right: 36px;
          top: 20px;
        "
      >
        <a
          href="javascript:void(0)"
          style="text-decoration: none"
          @click="_location.reload()"
        >
          &nbsp;<el-icon :size="20"><HomeFilled /></el-icon>&nbsp;
        </a>
      </div>
      <div
        style="
          background-color: #404040;
          border-radius: 56%;
          line-height: 20px;
          padding-bottom: 2px;
          padding-top: 7px;
          position: fixed;
          opacity: 0.5;
          right: 36px;
          top: 60px;
        "
      >
        <a
          href="javascript:void(0)"
          style="text-decoration: none"
          @click="continueReturning"
        >
          &nbsp;<el-icon :size="20"><DArrowRight /></el-icon>&nbsp;
        </a>
      </div>
    </el-main>
  </el-container>

  <!-- 弹窗放在两个布局分支之外，否则双栏模式下不会挂载 -->
  <copyright-dialog
    :app-version="appVersion"
    :game-base="gameBase"
    :visible="copyrightVisible"
    @copyright-close="
      connector.copyright();
      copyrightVisible = false;
    "
  />
  <config-dialog
    :game-config="gameConfig"
    :visible="configVisible"
    @config-close="
      connector.saveConfig();
      configVisible = false;
    "
    @save-and-close="
      connector.saveConfig($event);
      configVisible = false;
    "
    @save-and-reload="
      connector.saveConfig($event).then(() => _location.reload())
    "
  />
</template>

<style lang="scss">
#app,
#app .el-button,
#app input,
.era-tooltip {
  font-family:
    var(--app-font, 'EraMono SC'), 'MS Mincho', Arial, 'Helvetica Neue',
    Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑',
    sans-serif;
}

div.el-divider__text {
  font-size: 0.875rem;
}

.era-main-content > .el-row {
  margin-left: 0 !important;
  margin-right: 0 !important;
}

.el-progress-bar__inner {
  transition: var(--era-progress-transition, width 0.6s ease);
}
</style>

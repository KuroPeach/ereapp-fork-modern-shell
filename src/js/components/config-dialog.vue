<script setup>
import { ref, toRaw } from 'vue';

import {
  getEmptyConfigForm,
  safelyGetObjectEntry,
} from '@/js/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  gameConfig: Object,
  visible: Boolean,
});

const activeTab = ref('system');

// eslint-disable-next-line no-undef
const emit = defineEmits(['config-close', 'save-and-close', 'save-and-reload']);

const configForm = ref(getEmptyConfigForm());

const fonts = {
  'EraMono SC': '等距时代黑体',
  'SYYuanti SC': '思源圆体',
  EraPixel: 'ERA Pixel',
};

function checkFixedEntry(_entry) {
  return (
    safelyGetObjectEntry(props.gameConfig, `fixed.${_entry}`) !== undefined
  );
}

function fixedTooltip(_entry) {
  if (checkFixedEntry(_entry)) {
    return '（开发者已锁定此项 / Locked by the developer）';
  }
  return '';
}

function initConfigForm() {
  configForm.value = getEmptyConfigForm();
  Object.keys(configForm.value['system']).forEach((e) => {
    const entry = safelyGetObjectEntry(props.gameConfig, `config.system.${e}`);
    if (Array.isArray(entry)) {
      entry.forEach((t) =>
        configForm.value['system']['extendedCharaTables'].push(t),
      );
    } else {
      configForm.value['system'][e] = entry ?? configForm.value['system'][e];
    }
  });
  Object.keys(configForm.value['window']).forEach(
    (e) =>
      (configForm.value['window'][e] =
        safelyGetObjectEntry(props.gameConfig, `config.window.${e}`) ??
        configForm.value['window'][e]),
  );
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    style="--el-font-size-base: 14px"
    width="60%"
    @close="emit('config-close')"
    @open="initConfigForm"
  >
    <template #header>
      <div style="text-align: center; font-weight: bold">
        游戏设置<br /><small>Game Settings</small>
      </div>
    </template>
    <el-scrollbar max-height="480px">
      <el-tabs v-model="activeTab">
        <el-tab-pane name="system">
          <template #label>系统 System</template>
          <el-form label-position="left" label-width="160px">
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Enable _Replace.csv<br />
                    跳过游戏加载日志输出并输出 _Replace.csv 中的内容{{
                      fixedTooltip('system._replace')
                    }}<br />
                    Skip the game loading log and output the contents of
                    _Replace.csv
                  </template>
                  <span>启用_Replace.csv</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system._replace"
                :active-value="true"
                :disabled="checkFixedEntry('system._replace')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Save File Format<br />
                    将存档保存为普通 JSON
                    文件或压缩保存，不影响全局存档；安卓版只能保存为普通 JSON
                    文件，可供客户端版引擎使用！{{
                      fixedTooltip('system.saveCompressedData')
                    }}<br />
                    Save save files as plain JSON or compressed; this does not
                    affect global saves. The Android build can only save plain
                    JSON, which can be used by the desktop engine.
                  </template>
                  <span>
                    存档文件格式
                    <span style="color: red; font-weight: bold">！</span>
                  </span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.saveCompressedData"
                :active-value="true"
                :disabled="checkFixedEntry('system.saveCompressedData')"
                :inactive-value="false"
                active-text="压缩文件"
                inactive-text="普通JSON文件"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Enable Resources<br />
                    启用图片显示和音频播放{{ fixedTooltip('system.resource')
                    }}<br />
                    Enable image display and audio playback
                  </template>
                  <span>启用资源</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.resource"
                :active-value="true"
                :disabled="checkFixedEntry('system.resource')"
                :inactive-value="false"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Save Slots<br />
                    游戏中支持的存档数量，不影响游戏存读档界面显示{{
                      fixedTooltip('system.saveFiles')
                    }}<br />
                    Number of save slots supported by the game; does not affect
                    the game's save/load screen
                  </template>
                  <span>存档数量</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.system.saveFiles"
                :disabled="checkFixedEntry('system.saveFiles')"
                :max="99"
                :min="10"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Hide User Input<br />
                    是否在用户输入后隐藏输入值{{
                      fixedTooltip('system.hideUserInput')
                    }}<br />
                    Whether to hide the input value after the user submits it
                  </template>
                  <span>隐藏用户输入</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.hideUserInput"
                :active-value="true"
                :disabled="checkFixedEntry('system.hideUserInput')"
                :inactive-value="false"
                active-text="隐藏"
                inactive-text="仍然输出"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Auto Scroll to Bottom<br />
                    每次输出后自动滚动到底部{{ fixedTooltip('system.scroll')
                    }}<br />
                    Automatically scroll to the bottom after each output
                  </template>
                  <span>自动滚动到底部</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.scroll"
                :active-value="true"
                :disabled="checkFixedEntry('system.scroll')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane name="window">
          <template #label>窗口 Window</template>
          <el-form label-position="left" label-width="160px">
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Font<br />
                    游戏字体{{ fixedTooltip('window.fontFamily') }}<br />
                    Font used by the game
                  </template>
                  <span>字体</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="configForm.window.fontFamily"
                :disabled="checkFixedEntry('window.fontFamily')"
              >
                <el-radio
                  v-for="(n, v) in fonts"
                  :key="`font-${n}`"
                  :value="v"
                  :style="`font-family: '${v}', serif`"
                >
                  <el-tooltip>
                    <template #content>
                      <span :style="`font-family: '${v}', serif`">
                        欢迎使用 EraElectron<br />Welcome to use EraElectron
                      </span>
                    </template>
                    {{ n }}
                  </el-tooltip>
                </el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Font Size (px)<br />
                    游戏字体大小，以像素为单位{{
                      fixedTooltip('window.fontSize')
                    }}<br />
                    Font size of the game, in pixels
                  </template>
                  <span>字号（像素）</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.fontSize"
                :disabled="checkFixedEntry('window.fontSize')"
                :max="36"
                :min="6"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Volume<br />
                    游戏音量大小{{ fixedTooltip('window.audio') }}<br />
                    Game volume
                  </template>
                  <span>音量</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.audio"
                :disabled="checkFixedEntry('window.audio')"
                :max="100"
                :min="0"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Orientation (Android)<br />
                    屏幕的方向（在 ere.app 中有效）{{
                      fixedTooltip('window.orientation')
                    }}<br />
                    Screen orientation (works in ere.app)
                  </template>
                  <span>屏幕方向（安卓）</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="configForm.window.orientation"
                :disabled="checkFixedEntry('window.orientation')"
              >
                <el-radio :value="0">强制竖屏 <small>Portrait</small></el-radio>
                <el-radio :value="1">自动 <small>Auto</small></el-radio>
                <el-radio :value="2"
                  >强制横屏 <small>Landscape</small></el-radio
                >
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip popper-class="era-tooltip">
                  <template #content>
                    Line Limit<br />
                    屏幕最大显示行数（禁用清屏指令时可用）{{
                      fixedTooltip('window.limit')
                    }}<br />
                    Maximum number of lines on screen (available when
                    clear-screen is disabled)
                  </template>
                  <span>屏幕行数限制</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.limit"
                :disabled="
                  checkFixedEntry('window.limit') ||
                  !configForm.system.disableClear
                "
                :max="1024"
                :min="64"
                show-input
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-scrollbar>
    <template #footer>
      <el-button
        type="success"
        @click="emit('save-and-close', toRaw(configForm))"
      >
        保存并关闭
      </el-button>
      <el-button
        type="danger"
        @click="emit('save-and-reload', toRaw(configForm))"
      >
        保存并重载游戏
      </el-button>
      <el-button @click="emit('config-close')">关闭</el-button>
    </template>
  </el-dialog>
</template>

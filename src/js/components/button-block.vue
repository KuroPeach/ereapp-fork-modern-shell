<script setup>
import { toRefs } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  buttonValCount: Number,
  defaultSetting: Object,
  line: Object,
});
const { buttonValCount, line } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

/**
 * @param {Object} line
 * @param {string} [line.color]
 * @param {boolean} [line.isButton]
 * @param {boolean} [line.isFulfilled]
 */
function getButtonStyle({ color, isButton, isFulfilled }) {
  const style = {};
  if (isButton) {
    style.marginTop = '1px';
    style.marginBottom = '1px';
  } else if (color) {
    style['--el-button-disabled-text-color'] = `${color}7f`;
    style['--el-button-hover-link-text-color'] = `${color}7f`;
    style['--el-button-text-color'] = color;
  }
  if (isFulfilled) {
    style.width = '100%';
  }
  return style;
}
</script>

<template>
  <el-badge
    :hidden="!line.isButton || !line.badge"
    :is-dot="line.badge === 'dot'"
    :value="line.badge"
    type="success"
    style="width: 100%"
  >
    <el-button
      :color="line.color"
      :disabled="!!line.disabled || line.valCount < buttonValCount"
      :link="!line.isButton"
      :style="getButtonStyle(line)"
      :type="line.buttonType"
      :size="line.isButton ? line.buttonSize : undefined"
      @click.stop="emit('value-return', line.accelerator)"
    >
      <span
        :style="{
          fontSize: line.fontSize,
          textAlign: line.inTextAlign,
          lineHeight: 'calc(150% - 6px)',
        }"
      >
        <template
          v-for="(content, index) in line.contents"
          :key="`button-${index}`"
          ><br v-if="index" />{{ content }}</template
        >
      </span>
    </el-button>
  </el-badge>
</template>

<style scoped lang="scss"></style>

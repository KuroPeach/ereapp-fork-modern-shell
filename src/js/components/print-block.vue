<script setup>
import { toRefs } from 'vue';

import ButtonBlock from '@/js/components/button-block.vue';
import TextBlock from '@/js/components/text-block.vue';
import { lineType } from '@/js/utils/embedded';
import { safeUndefinedCheck } from '@/js/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  buttonValCount: Number,
  defaultSetting: Object,
  keyPrefix: String,
  line: Object,
});
const { buttonValCount, defaultSetting, line } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

/**
 * @param {Record<string,*>} img
 * @param {number} index
 */
function getImageStyle(img, index) {
  return {
    background: img.background,
    borderRadius: img.borderRadius ? `${img.borderRadius}px` : 0,
    filter: img.filter,
    height: `${img.height}px`,
    left: `${img.posX}px`,
    objectFit: 'none',
    objectPosition: `-${img.x}px -${img.y}px`,
    position: 'absolute',
    top: `${img.posY}px`,
    width: `${img.width}px`,
    zIndex: index + 1,
  };
}

const unitlessStyleKeys = new Set([
  'animationIterationCount',
  'columnCount',
  'fillOpacity',
  'flex',
  'flexGrow',
  'flexShrink',
  'fontWeight',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnStart',
  'gridRow',
  'gridRowEnd',
  'gridRowStart',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
]);

function normalizeHotspotStyle(style) {
  if (!style || typeof style !== 'object') {
    return {};
  }
  return Object.fromEntries(
    Object.entries(style).map(([key, value]) => [
      key,
      typeof value === 'number' &&
      !key.startsWith('--') &&
      !unitlessStyleKeys.has(key)
        ? `${value}px`
        : value,
    ]),
  );
}

/**
 * @param {Record<string,*>} hotspot
 * @param {number} zIndex
 */
function getHotspotStyle(hotspot, zIndex) {
  return {
    cursor: hotspot.disabled ? 'default' : 'pointer',
    position: 'absolute',
    zIndex,
    ...normalizeHotspotStyle(hotspot.style),
  };
}

function handleHotspotClick(hotspot) {
  if (!hotspot.disabled) {
    emit('value-return', hotspot.accelerator);
  }
}

/**
 * @param {Record<string,*>} img
 * @param {number} index
 * @param {string} fit
 */
function getWholeImageStyle(img, index, fit) {
  return {
    background: img.background,
    borderRadius: img.borderRadius ? `${img.borderRadius}px` : 0,
    filter: img.filter,
    objectFit: fit,
    objectPosition: '50%',
    position: 'absolute',
    width: '100%',
    zIndex: index + 1,
  };
}
</script>

<template>
  <el-col
    :offset="safeUndefinedCheck(line.offset, defaultSetting.colOffset)"
    :span="safeUndefinedCheck(line.width, defaultSetting.colWidth)"
    :style="{
      textAlign: safeUndefinedCheck(line.textAlign, defaultSetting.textAlign),
    }"
  >
    <template v-if="line.type === lineType.button">
      <el-tooltip
        v-if="line.title !== undefined"
        :enterable="false"
        :hide-after="0"
        popper-class="era-tooltip"
      >
        <template #content>
          <template
            v-for="(tLine, i) in line.title.split('\n')"
            :key="`${keyPrefix}-${i}`"
            ><br v-if="i > 0" />{{ tLine }}</template
          >
        </template>
        <button-block
          :button-val-count="buttonValCount"
          :default-setting="defaultSetting"
          :line="line"
          @value-return="emit('value-return', $event)"
        />
      </el-tooltip>
      <button-block
        v-else
        :button-val-count="buttonValCount"
        :default-setting="defaultSetting"
        :line="line"
        @value-return="emit('value-return', $event)"
      />
    </template>
    <el-divider
      v-if="line.type === lineType.divider"
      :border-style="line.border"
      :content-position="line.position"
    >
      {{ line.content }}
    </el-divider>
    <section
      v-if="line.type === lineType.image"
      :style="{
        height: `${line.iHeight}px`,
        position: 'sticky',
        textAlign: 'left',
        width: `${line.iWidth}px`,
      }"
    >
      <img
        v-for="(img, i) in line.images"
        :key="`img-${i}`"
        :alt="`Image-${i + 1}`"
        :src="img.src"
        :style="getImageStyle(img, i)"
      />
      <div
        v-for="(hotspot, i) in line.hotspots || []"
        :key="`hotspot-${i}`"
        class="era-image-hotspot"
        :class="{ 'is-disabled': hotspot.disabled }"
        :style="getHotspotStyle(hotspot, line.images.length + i + 1)"
        :title="hotspot.title"
        @click.stop="handleHotspotClick(hotspot)"
      />
    </section>
    <section
      v-if="line.type === lineType['image.whole']"
      :style="{
        paddingBottom: `${Math.ceil(line.ratio)}%`,
        position: 'sticky',
        textAlign: 'left',
      }"
    >
      <img
        v-for="(img, i) in line.images"
        :key="`img-${i}`"
        :alt="`Image-${i + 1}`"
        :src="img.src"
        :style="getWholeImageStyle(img, i, line.fit)"
      />
    </section>
    <el-row
      v-if="line.type === lineType.progress"
      align="middle"
      justify="center"
    >
      <el-col
        :span="line.barWidth"
        :style="{ paddingRight: line.outContent ? '5px' : '' }"
      >
        <el-progress
          :color="line.barColor"
          :percentage="line.percentage"
          :stroke-width="line.height"
          :style="{
            '--era-progress-transition': line.transition || 'none',
          }"
          :text-inside="true"
        >
          <span :style="{ color: line.fontColor }">
            {{ line.inContent }}
          </span>
        </el-progress>
      </el-col>
      <el-col
        v-if="line.outContent"
        :span="24 - line.barWidth"
        :style="{
          color: line.fontColor,
          paddingLeft: line.outContent ? '5px' : '',
          textAlign: line.textAlign,
        }"
      >
        <span>{{ line.outContent }}</span>
      </el-col>
    </el-row>
    <div
      v-if="line.type === lineType.text"
      :style="{
        color: line.color,
        fontSize: line.fontSize,
        fontStyle: line.fontStyle,
        fontWeight: line.fontWeight,
      }"
    >
      <text-block
        :key-prefix="keyPrefix"
        :contents="line.contents"
        :is-list="line.isList"
      />
    </div>
  </el-col>
</template>

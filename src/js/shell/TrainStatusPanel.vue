<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';

import GaugeBar from '@/js/shell/GaugeBar.vue';
import {
  getJuelIcon,
  resolveGameAssetUrl,
} from '@/js/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  status: { type: Object, required: true },
});

const header = computed(() => props.status?.header || {});
const specialGauges = computed(() => props.status?.specialGauges || []);
const exCounters = computed(() => props.status?.exCounters || []);
const sceneTags = computed(() => props.status?.sceneTags || []);
const equipTags = computed(() => props.status?.equipTags || []);
const physicalPalam = computed(() => props.status?.physicalPalam || []);
const mentalPalam = computed(() => props.status?.mentalPalam || []);
const denialPalam = computed(() => props.status?.denialPalam || null);
const clothVisual = computed(() => props.status?.clothVisual || null);

const clothSlots = computed(() =>
  Array.isArray(clothVisual.value?.slots) ? clothVisual.value.slots : [],
);

const clothCardUrl = computed(() =>
  resolveGameAssetUrl(clothVisual.value?.cardImage || ''),
);

const brokenClothCards = ref(new Set());
const clothCardOk = computed(
  () => Boolean(clothCardUrl.value) && !brokenClothCards.value.has(clothCardUrl.value),
);

function onClothCardError() {
  if (!clothCardUrl.value) return;
  const next = new Set(brokenClothCards.value);
  next.add(clothCardUrl.value);
  brokenClothCards.value = next;
}

const clothHoverOpen = ref(false);
const clothPopoverStyle = ref({});

function openClothPopover(event) {
  if (!clothVisual.value && !header.value.clothText) return;
  clothHoverOpen.value = true;
  const el = event?.currentTarget;
  if (el && typeof el.getBoundingClientRect === 'function') {
    const rect = el.getBoundingClientRect();
    const popWidth = 246;
    const popMaxHeight = 420;
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 900;
    let left = rect.left - popWidth - 14;
    if (left < 12) {
      left = Math.min(winW - popWidth - 12, rect.right + 12);
    }
    let top = rect.top - 8;
    if (top + popMaxHeight > winH - 12) {
      top = Math.max(12, winH - popMaxHeight - 12);
    }
    clothPopoverStyle.value = {
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
    };
  }
}

function closeClothPopover() {
  clothHoverOpen.value = false;
}

const compactClothLabel = computed(() => {
  if (clothVisual.value?.isNaked) return '全裸';
  const main = String(clothVisual.value?.mainName || '').trim();
  const raw = String(header.value.clothText || clothVisual.value?.summaryText || '').trim();
  if (raw && raw.length <= 16) return raw;
  return main || raw || '常服';
});

function slotBadgeClass(slot) {
  if (!slot) return '';
  if (slot.tags && slot.tags.some((t) => t === '掀起' || t === '半脱' || t === '褪下')) {
    return 'is-disheveled';
  }
  if (slot.tags && slot.tags.some((t) => t === '湿的' || t === '污的')) {
    return 'is-wet';
  }
  return slot.wearing ? 'is-worn' : 'is-off';
}

const prevComLabel = computed(() =>
  String(header.value.prevComName || '').trim(),
);

// Layer 2: Non-blocking numeric delta & fresh-tag feedback
const palamSurges = reactive({});
const freshTagKeys = reactive({});
const timers = new Map();
let prevPalamSnapshot = null;
let prevTagSnapshot = null;
let surgeSeq = 0;

function scheduleClear(key, fn, delayMs) {
  if (timers.has(key)) {
    clearTimeout(timers.get(key));
  }
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      fn();
    }, delayMs),
  );
}

function collectPalamSnapshot() {
  const map = new Map();
  for (const ax of [...physicalPalam.value, ...mentalPalam.value]) {
    map.set(ax.id, { cur: Number(ax.cur || 0), lv: Number(ax.lv || 0) });
  }
  if (denialPalam.value) {
    map.set(100, { cur: Number(denialPalam.value.cur || 0), lv: 0 });
  }
  return map;
}

function collectTagSnapshot() {
  const map = new Map();
  for (const tag of sceneTags.value) {
    map.set(`scene:${tag}`, 1);
  }
  for (const tag of equipTags.value) {
    map.set(`equip:${tag}`, 1);
  }
  for (const ex of exCounters.value) {
    map.set(`ex:${ex.id}`, Number(ex.count || 0));
  }
  return map;
}

watch(
  () => props.status,
  () => {
    const nextPalam = collectPalamSnapshot();
    if (prevPalamSnapshot) {
      for (const [id, curInfo] of nextPalam.entries()) {
        const oldInfo = prevPalamSnapshot.get(id);
        if (!oldInfo) continue;
        const delta = curInfo.cur - oldInfo.cur;
        const lvUp = curInfo.lv > oldInfo.lv;
        if (delta > 0 || lvUp) {
          surgeSeq += 1;
          palamSurges[id] = {
            delta: delta > 0 ? delta : 0,
            big: delta >= 200 || lvUp,
            seq: surgeSeq,
          };
          scheduleClear(
            `palam:${id}`,
            () => {
              delete palamSurges[id];
            },
            760,
          );
        }
      }
    }
    prevPalamSnapshot = nextPalam;

    const nextTags = collectTagSnapshot();
    if (prevTagSnapshot) {
      for (const [k, val] of nextTags.entries()) {
        const oldVal = prevTagSnapshot.get(k);
        if (oldVal === undefined || val > oldVal) {
          freshTagKeys[k] = true;
          scheduleClear(
            `tag:${k}`,
            () => {
              delete freshTagKeys[k];
            },
            680,
          );
        }
      }
    }
    prevTagSnapshot = nextTags;
  },
  { immediate: true, deep: true },
);

onBeforeUnmount(() => {
  for (const timer of timers.values()) {
    clearTimeout(timer);
  }
  timers.clear();
});
</script>

<template>
  <div data-train-status-panel class="train-status-panel">
    <section class="ts-card ts-header-card">
      <div class="ts-target-row">
        <span class="ts-target-name">
          {{ header.targetCallname || header.targetName || '目标' }}
        </span>
      </div>
      <div
        v-if="header.clothText || clothVisual"
        class="ts-cloth-capsule-row"
        data-cloth-capsule
        tabindex="0"
        @mouseenter="openClothPopover($event)"
        @mouseleave="closeClothPopover"
        @focus="openClothPopover($event)"
        @blur="closeClothPopover"
      >
        <span class="ts-cloth-capsule-name">
          【{{ compactClothLabel }}】
        </span>
        <span v-if="clothSlots.length > 0" class="ts-cloth-mini-slots">
          <span
            v-for="sl in clothSlots"
            :key="`ms-${sl.key}`"
            class="ts-slot-dot"
            :class="slotBadgeClass(sl)"
            :title="`${sl.label}：${sl.itemName || '无'}（${sl.statusTag}）`"
          >
            {{ sl.short }}
          </span>
        </span>
        <span v-if="clothCardOk" class="ts-cloth-hint">详</span>
      </div>
      <div class="ts-meta-row">
        <span class="ts-trainer" :class="{ 'is-assi': header.isAssiPlay }">
          执行：{{ header.isAssiPlay ? '助手 ' : '魔王 '
          }}{{ header.playerName || '魔王' }}
        </span>
        <span v-if="prevComLabel" class="ts-prev-com">
          上次：{{ prevComLabel }}
        </span>
      </div>
    </section>

    <section
      v-if="
        sceneTags.length > 0 || equipTags.length > 0 || exCounters.length > 0
      "
      class="ts-card ts-tags-card"
    >
      <div v-if="sceneTags.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">场景</span>
        <div class="ts-chip-list">
          <span
            v-for="tag in sceneTags"
            :key="`scene-${tag}`"
            class="ts-chip is-scene" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`scene:${tag}`]) }"
          >
            {{ tag }}
          </span>
        </div>
      </div>
      <div v-if="equipTags.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">使用中</span>
        <div class="ts-chip-list">
          <span
            v-for="tag in equipTags"
            :key="`equip-${tag}`"
            class="ts-chip is-equip" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`equip:${tag}`]) }"
          >
            {{ tag }}
          </span>
        </div>
      </div>
      <div v-if="exCounters.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">绝顶计数</span>
        <div class="ts-chip-list">
          <span
            v-for="ex in exCounters"
            :key="`ex-${ex.id}`"
            class="ts-chip is-ex" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`ex:${ex.id}`]) }"
          >
            {{ ex.label }}：{{ ex.count }}次
          </span>
        </div>
      </div>
    </section>

    <section v-if="specialGauges.length > 0" class="ts-card ts-gauges-card">
      <div class="ts-sec-head">特殊计量槽</div>
      <GaugeBar
        v-for="gauge in specialGauges"
        :key="gauge.id || gauge.label"
        :label="gauge.label"
        :current="gauge.cur"
        :max="gauge.max"
        :variant="gauge.variant || 'ejac'"
        :suffix="gauge.suffix || ''"
        :threshold-pct="gauge.thresholdPct ?? null"
        compact
      />
    </section>

    <section class="ts-card ts-palam-card">
      <div class="ts-palam-sec-title is-physical">
        ◆ 身体反应 ({{ physicalPalam.length }} 轴)
      </div>
      <div class="ts-palam-list">
        <div
          v-for="axis in physicalPalam"
          :key="`phys-${axis.id}`"
          class="ts-palam-row is-physical"
          :class="{
            'is-surging': Boolean(palamSurges[axis.id]),
            'is-big-surge': Boolean(palamSurges[axis.id]?.big),
          }"
          :data-palam-id="axis.id"
          data-tooltip-only="true"
          :title="`${axis.label} ${axis.displayText}`"
        >
          <div class="ts-palam-track">
            <div class="ts-palam-bar-clip">
              <div
                class="ts-palam-fill is-physical"
                :class="{ 'is-empty': !(axis.pct > 0) }"
                :style="{ width: `${axis.pct}%` }"
              />
            </div>
            <span class="ts-palam-name">{{ axis.label }}</span>
            <span class="ts-palam-lv">Lv.{{ axis.lv }}</span>
            <span
              v-if="palamSurges[axis.id]?.delta > 0"
              :key="`fd-${palamSurges[axis.id].seq}`"
              data-palam-float-delta
              class="ts-float-delta is-physical"
            >
              +{{ palamSurges[axis.id].delta }}
            </span>
          </div>
          <span class="ts-palam-val">
            {{ axis.cur }}/{{ axis.next === null ? 'MAX' : axis.next }}
          </span>
        </div>
      </div>

      <div class="ts-palam-sec-title is-mental">
        ◇ 心理状态 ({{ mentalPalam.length }} 轴)
      </div>
      <div class="ts-palam-list">
        <div
          v-for="axis in mentalPalam"
          :key="`ment-${axis.id}`"
          class="ts-palam-row is-mental"
          :class="{
            'is-surging': Boolean(palamSurges[axis.id]),
            'is-big-surge': Boolean(palamSurges[axis.id]?.big),
          }"
          :data-palam-id="axis.id"
          data-tooltip-only="true"
          :title="`${axis.label} ${axis.displayText}`"
        >
          <div class="ts-palam-track">
            <div class="ts-palam-bar-clip">
              <div
                class="ts-palam-fill is-mental"
                :class="{ 'is-empty': !(axis.pct > 0) }"
                :style="{ width: `${axis.pct}%` }"
              />
            </div>
            <span class="ts-palam-name">{{ axis.label }}</span>
            <span class="ts-palam-lv">Lv.{{ axis.lv }}</span>
            <span
              v-if="palamSurges[axis.id]?.delta > 0"
              :key="`fd-${palamSurges[axis.id].seq}`"
              data-palam-float-delta
              class="ts-float-delta is-mental"
            >
              +{{ palamSurges[axis.id].delta }}
            </span>
          </div>
          <span class="ts-palam-val">
            {{ axis.cur }}/{{ axis.next === null ? 'MAX' : axis.next }}
          </span>
        </div>
      </div>

      <div
        v-if="denialPalam"
        class="ts-denial-alert"
        :class="{ 'is-surging': Boolean(palamSurges[100]) }"
        data-palam-id="100"
      >
        <span class="ts-denial-label"><img v-if="getJuelIcon(100)" :src="getJuelIcon(100)" alt="" class="ts-denial-orb" />{{ denialPalam.label }}</span>
        <span class="ts-denial-val">
          {{ denialPalam.cur }}
          <span
            v-if="palamSurges[100]?.delta > 0"
            :key="`fd-${palamSurges[100].seq}`"
            data-palam-float-delta
            class="ts-float-delta is-denial"
          >
            +{{ palamSurges[100].delta }}
          </span>
        </span>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="clothHoverOpen && (clothVisual || header.clothText)"
        data-cloth-hover-popover
        class="ts-cloth-popover"
        :style="clothPopoverStyle"
        role="tooltip"
      >
        <div v-if="clothCardOk" class="ts-cloth-pop-art">
          <img
            :src="clothCardUrl"
            :alt="clothVisual?.mainName || '服装静物卡'"
            class="ts-cloth-pop-img"
            @error="onClothCardError"
          />
        </div>
        <div class="ts-cloth-pop-body">
          <div class="ts-cloth-pop-title">
            {{ header.clothText || clothVisual?.summaryText || '全裸' }}
          </div>
          <div v-if="clothSlots.length > 0" class="ts-cloth-pop-slots">
            <div
              v-for="sl in clothSlots"
              :key="`pop-${sl.key}`"
              class="ts-pop-slot-row"
            >
              <span class="ts-pop-slot-key">{{ sl.label }}</span>
              <span class="ts-pop-slot-name">
                {{ sl.wearing ? sl.itemName || sl.label : '未穿' }}
              </span>
              <span class="ts-pop-slot-tag" :class="slotBadgeClass(sl)">
                {{ sl.statusTag }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.train-status-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #e6ddd6;
}

.ts-card {
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.028);
  border: 1px solid rgba(218, 195, 152, 0.16);
}

.ts-target-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.ts-target-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.ts-cloth-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.14);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #f1d399;
}

.ts-cloth-capsule-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  margin-bottom: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(207, 168, 107, 0.11);
  border: 1px solid rgba(207, 168, 107, 0.32);
  color: #f1d399;
  font-size: calc(11px * var(--era-ui-scale, 1));
  line-height: 1.35;
  cursor: help;
  transition: border-color 0.14s, background-color 0.14s;

  &:hover,
  &:focus-visible {
    background: rgba(207, 168, 107, 0.2);
    border-color: rgba(241, 211, 153, 0.65);
    outline: none;
  }
}

.ts-cloth-capsule-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.ts-cloth-mini-slots {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.ts-slot-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  border-radius: 3px;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;

  &.is-worn {
    background: rgba(114, 184, 240, 0.22);
    border: 1px solid rgba(114, 184, 240, 0.5);
    color: #cde8ff;
  }

  &.is-off {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #7d7470;
  }

  &.is-disheveled {
    background: rgba(255, 160, 122, 0.24);
    border: 1px solid rgba(255, 160, 122, 0.6);
    color: #ffd3bd;
  }

  &.is-wet {
    background: rgba(186, 122, 245, 0.26);
    border: 1px solid rgba(212, 154, 255, 0.62);
    color: #f0d6ff;
  }
}

.ts-cloth-hint {
  flex: none;
  font-size: 9.5px;
  padding: 0 4px;
  border-radius: 3px;
  background: rgba(241, 211, 153, 0.16);
  color: #f6e1b2;
}

.ts-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.ts-trainer {
  color: #87cefa;

  &.is-assi {
    color: #ff79b0;
  }
}

.ts-prev-com {
  color: #c8bdb4;
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ts-tags-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ts-tag-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ts-tag-title,
.ts-sec-head {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  letter-spacing: 0.4px;
}

.ts-sec-head {
  margin-bottom: 5px;
}

.ts-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ts-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  line-height: 1.45;

  &.is-scene {
    background: rgba(255, 20, 147, 0.16);
    border: 1px solid rgba(255, 105, 180, 0.48);
    color: #ffb8dd;
  }

  &.is-equip {
    background: rgba(166, 106, 199, 0.18);
    border: 1px solid rgba(196, 134, 232, 0.44);
    color: #ebd4ff;
  }

  &.is-ex {
    background: rgba(255, 165, 0, 0.16);
    border: 1px solid rgba(255, 180, 70, 0.45);
    color: #ffe0a3;
  }
}

.ts-palam-sec-title {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  margin: 0 0 5px;
  letter-spacing: 0.4px;

  &.is-physical {
    color: #6ab4f0;
  }

  &.is-mental {
    color: #c891e8;
    margin-top: 9px;
  }
}

.ts-palam-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ts-palam-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}

.ts-palam-track {
  position: relative;
  height: 17px;
  border-radius: 1px;
  overflow: visible;
  background-color: #0b0910;
  background-image:
    linear-gradient(180deg, rgba(0, 0, 0, 0.56) 0 2px, transparent 2px),
    repeating-linear-gradient(
      90deg,
      transparent 0 11px,
      rgba(255, 255, 255, 0.055) 11px 12px
    );
  border: 1px solid rgba(207, 168, 107, 0.22);
  box-shadow:
    inset 0 1px 0 rgba(0, 0, 0, 0.88),
    inset 0 -1px 0 rgba(255, 255, 255, 0.055),
    0 1px 0 rgba(0, 0, 0, 0.52);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 5px;
}

.ts-palam-bar-clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 1px;
  pointer-events: none;
}

.ts-palam-fill {
  --palam-start: #225482;
  --palam-end: #4aa3e6;
  --palam-glow: rgba(98, 188, 255, 0.62);
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.4) 0 2px,
      rgba(255, 255, 255, 0.14) 2px 3px,
      transparent 3px
    ),
    linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.44) 0 2px,
      rgba(0, 0, 0, 0.16) 2px 4px,
      transparent 4px
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 10px,
      rgba(0, 0, 0, 0.24) 10px 11px,
      rgba(255, 255, 255, 0.12) 11px 12px
    ),
    linear-gradient(90deg, var(--palam-start), var(--palam-end));
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.22);

  &::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 2px;
    background: rgba(255, 255, 255, 0.62);
    box-shadow: 0 0 6px 1px var(--palam-glow);
    pointer-events: none;
  }

  &.is-empty::after {
    display: none;
  }

  &.is-physical {
    --palam-start: #21578a;
    --palam-end: #4aa4e8;
    --palam-glow: rgba(102, 190, 255, 0.64);
  }

  &.is-mental {
    --palam-start: #68338a;
    --palam-end: #bd7be3;
    --palam-glow: rgba(206, 146, 245, 0.64);
  }
}

.ts-palam-name,
.ts-palam-lv {
  position: relative;
  z-index: 1;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #ffffff;
  text-shadow:
    1px 1px 0 rgba(0, 0, 0, 0.96),
    -1px 0 0 rgba(0, 0, 0, 0.62),
    0 1px 2px rgba(0, 0, 0, 0.92);
}

.ts-palam-lv {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #f3e8d6;
}

.ts-palam-val {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b4a9a2;
  min-width: 78px;
  text-align: right;
  white-space: nowrap;
}

.ts-denial-alert {
  margin-top: 8px;
  padding: 5px 8px;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(184, 52, 68, 0.22);
  border: 1px solid rgba(235, 92, 108, 0.56);
  color: #ffc8cf;
  font-weight: 700;
}

.ts-chip.is-tag-fresh {
  animation: maou-tag-pulse 620ms cubic-bezier(0.22, 1, 0.36, 1) 1;
}

.ts-palam-row {
  position: relative;

  &.is-physical {
    --maou-surge-color: rgba(106, 180, 240, 0.78);
  }

  &.is-mental {
    --maou-surge-color: rgba(200, 145, 232, 0.8);
  }

  &.is-surging .ts-palam-track {
    border-color: var(--maou-surge-color);
    animation: maou-bar-glow 620ms ease-out 1;
  }

  &.is-big-surge .ts-palam-track {
    box-shadow: 0 0 10px 1px var(--maou-surge-color);
  }
}

.ts-palam-track {
  overflow: visible;
}

.ts-palam-fill {
  border-radius: 1px;
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.ts-float-delta {
  position: absolute;
  right: 4px;
  top: -8px;
  z-index: 4;
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  pointer-events: none;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
  animation: maou-float-delta 720ms cubic-bezier(0.22, 1, 0.36, 1) forwards;

  &.is-physical {
    color: #9ed4ff;
  }

  &.is-mental {
    color: #f0c8ff;
  }

  &.is-denial {
    position: relative;
    top: 0;
    right: 0;
    margin-left: 5px;
    color: #ff9eaa;
  }
}

.ts-denial-alert {
  --maou-surge-color: rgba(235, 92, 108, 0.82);

  &.is-surging {
    animation: maou-bar-glow 650ms ease-out 1;
  }
}

.ts-denial-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ts-denial-orb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>

<style lang="scss">
.ts-cloth-popover {
  position: fixed;
  z-index: 95;
  width: 246px;
  border-radius: 7px;
  overflow: hidden;
  background: rgba(16, 13, 22, 0.96);
  border: 1px solid rgba(207, 168, 107, 0.52);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.78);
  pointer-events: none;
  color: #ece3da;
}

.ts-cloth-pop-art {
  width: 100%;
  aspect-ratio: 3 / 4;
  max-height: 276px;
  background: #0d0a12;
  overflow: hidden;
  border-bottom: 1px solid rgba(207, 168, 107, 0.28);
}

.ts-cloth-pop-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ts-cloth-pop-body {
  padding: 8px 10px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ts-cloth-pop-title {
  font-size: 12px;
  font-weight: 700;
  color: #f5dfb4;
  line-height: 1.35;
}

.ts-cloth-pop-slots {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ts-pop-slot-row {
  display: grid;
  grid-template-columns: 36px 1fr auto;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}

.ts-pop-slot-key {
  color: #a99b91;
}

.ts-pop-slot-name {
  color: #ede4dc;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ts-pop-slot-tag {
  padding: 0 5px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 600;

  &.is-worn {
    background: rgba(114, 184, 240, 0.18);
    color: #bfe0ff;
  }

  &.is-off {
    background: rgba(255, 255, 255, 0.05);
    color: #847a75;
  }

  &.is-disheveled {
    background: rgba(255, 160, 122, 0.22);
    color: #ffd3bd;
  }

  &.is-wet {
    background: rgba(186, 122, 245, 0.24);
    color: #f0d6ff;
  }
}
</style>

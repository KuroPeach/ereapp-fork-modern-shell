<script setup>
import { computed, onBeforeUnmount, reactive, watch } from 'vue';

import { getJuelIcon } from '@/js/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  ablup: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const juels = computed(() => props.ablup?.juels || []);
const abilities = computed(() => props.ablup?.abilities || []);
const tailAbilities = computed(() => props.ablup?.tailAbilities || []);

// Layer 2: Juel orb bounce/ripple & ability upgrade flare
const pulsingJuels = reactive({});
const upgradedAbls = reactive({});
const timers = new Map();
let prevJuelMap = null;
let prevAblMap = null;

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

watch(
  () => props.ablup,
  () => {
    const nextJuels = new Map(
      juels.value.map((j) => [Number(j.id), Number(j.value || 0)]),
    );
    if (prevJuelMap) {
      for (const [id, val] of nextJuels.entries()) {
        const oldVal = prevJuelMap.get(id);
        if (oldVal !== undefined && val !== oldVal) {
          pulsingJuels[id] = (pulsingJuels[id] || 0) + 1;
          scheduleClear(
            `juel:${id}`,
            () => {
              delete pulsingJuels[id];
            },
            620,
          );
        }
      }
    }
    prevJuelMap = nextJuels;

    const nextAbls = new Map(
      [...abilities.value, ...tailAbilities.value].map((a) => [
        Number(a.acc),
        Number(a.level || 0),
      ]),
    );
    if (prevAblMap) {
      for (const [acc, lv] of nextAbls.entries()) {
        const oldLv = prevAblMap.get(acc);
        if (oldLv !== undefined && lv > oldLv) {
          upgradedAbls[acc] = (upgradedAbls[acc] || 0) + 1;
          scheduleClear(
            `abl:${acc}`,
            () => {
              delete upgradedAbls[acc];
            },
            720,
          );
        }
      }
    }
    prevAblMap = nextAbls;
  },
  { immediate: true, deep: true },
);

onBeforeUnmount(() => {
  for (const timer of timers.values()) {
    clearTimeout(timer);
  }
  timers.clear();
});

/**
 * 后端下发的快捷按钮列表。
 * 2026-12-11 起不再写死，改为完全由 payload 驱动，
 * 这样 page-ability-up 侧增删按钮（如 [500]/[600] 切换角色）界面自动跟随。
 */
const quickActions = computed(() => {
  const list = props.ablup?.quickActions;
  return Array.isArray(list) ? list : [];
});

function trigger(acc) {
  if (!props.inputEnabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-ablup-stage
    class="ablup-stage"
    aria-label="能力值提升"
    @click.stop
  >
    <div class="ab-top-bar">
      <div class="ab-title-group">
        <span class="ab-name">{{ ablup.name || '目标' }}</span>
        <span class="ab-lv">Lv.{{ ablup.lv || 0 }}</span>
        <span v-if="ablup.mark3 > 0" class="ab-mark-chip">
          反抗刻印 Lv.{{ ablup.mark3 }}
        </span>
      </div>
      <div class="ab-actions">
        <!-- 2026-12-11：改为遍历后端下发的 quickActions。
             原先这里写死了 888 / 90 / 999 三个按钮，导致后端新增的
             [500] 上一位 / [600] 下一位根本没有渲染出口 ——
             补丁改了 payload、界面却看不见按钮，就是因为这个。
             现在按钮增删只改后端 payload 即可。 -->
        <button
          v-for="act in quickActions"
          :key="`qa-${act.acc}`"
          type="button"
          class="ab-btn maou-sheen-btn"
          :class="{ 'is-primary': act.accent === 'primary', 'is-exit': act.isExit }"
          :data-ablup-acc="act.acc"
          :title="act.title || ''"
          :disabled="!inputEnabled"
          @click="trigger(act.acc)"
        >
          <span class="acc">[{{ act.acc }}]</span>
          {{ act.label }}
        </button>
      </div>
    </div>

    <div v-if="juels.length > 0" class="juel-panel">
      <div class="sec-head">▌持有宝珠</div>
      <div class="juel-grid">
        <div
          v-for="j in juels"
          :key="`juel-${j.id}`"
          class="juel-cell"
          :data-juel-id="j.id"
          :class="{
            'is-nonzero': j.value > 0 && !j.isDenial,
            'is-denial': j.isDenial && j.value > 0,
            'is-pulsing': Boolean(pulsingJuels[j.id]),
          }"
        >
          <span class="juel-left">
            <span class="juel-orb-wrap">
              <img
                v-if="getJuelIcon(j.id)"
                :src="getJuelIcon(j.id)"
                alt=""
                class="juel-orb-icon"
              />
            </span>
            <span class="juel-label">{{ j.label }}</span>
          </span>
          <span class="juel-val">{{ j.value }}</span>
        </div>
      </div>
    </div>

    <div class="abl-panel">
      <div class="sec-head">▌可提升能力</div>
      <div class="abl-grid">
        <button
          v-for="item in abilities"
          :key="`abl-${item.acc}`"
          type="button"
          class="abl-card maou-sheen-btn"
          :data-ablup-acc="item.acc"
          :class="{
            'is-ready': item.canUpgrade,
            'is-lost': item.lost,
            'is-just-upgraded': Boolean(upgradedAbls[item.acc]),
          }"
          :disabled="!inputEnabled"
          @click="trigger(item.acc)"
        >
          <span class="abl-left">
            <span class="acc">[{{ item.acc }}]</span>
            <span class="abl-name">{{ item.label }}</span>
          </span>
          <span class="abl-right">
            <span class="abl-lv">Lv.{{ item.level }}</span>
            <span v-if="item.canUpgrade" class="ok-badge">可升级</span>
          </span>
        </button>
      </div>

      <div v-if="tailAbilities.length > 0" class="abl-tail-grid">
        <button
          v-for="item in tailAbilities"
          :key="`tail-${item.acc}`"
          type="button"
          class="abl-card is-tail maou-sheen-btn"
          :data-ablup-acc="item.acc"
          :class="{
            'is-ready': item.canUpgrade,
            'is-just-upgraded': Boolean(upgradedAbls[item.acc]),
          }"
          :disabled="!inputEnabled"
          @click="trigger(item.acc)"
        >
          <span class="abl-left">
            <span class="acc">[{{ item.acc }}]</span>
            <span class="abl-name">{{ item.label }}</span>
          </span>
          <span class="abl-right">
            <span class="abl-lv">Lv.{{ item.level }}</span>
            <span v-if="item.canUpgrade" class="ok-badge">可升级</span>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.ablup-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 4px;
}

.ab-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.3);
}

.ab-title-group,
.ab-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.ab-name {
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.ab-lv {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.ab-mark-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(226, 92, 108, 0.18);
  border: 1px solid rgba(226, 92, 108, 0.5);
  color: #ffc2ca;
}

.ab-btn {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;

  &.is-primary {
    border-color: rgba(124, 252, 0, 0.58);
    background: rgba(26, 46, 24, 0.86);
    color: #d4ffa8;
    font-weight: 600;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.juel-panel,
.abl-panel {
  padding: 9px 11px;
  border-radius: 5px;
  background: rgba(16, 13, 22, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.sec-head {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
  margin-bottom: 7px;
}

.juel-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.juel-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e938d;

  &.is-nonzero {
    border-color: rgba(166, 106, 199, 0.42);
    background: rgba(166, 106, 199, 0.12);
    color: #ece5df;
  }

  &.is-denial {
    border-color: rgba(235, 92, 108, 0.58);
    background: rgba(184, 52, 68, 0.2);
    color: #ffc8cf;
    font-weight: 700;
  }
}

.juel-val {
  font-family: Consolas, monospace;
}

.abl-grid,
.abl-tail-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.abl-tail-grid {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(207, 168, 107, 0.18);
}

.abl-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 9px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12px * var(--era-ui-scale, 1));
  background: rgba(24, 20, 31, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #e4d8ce;
  cursor: pointer;
  transition: all 0.12s;

  &.is-ready {
    border-color: rgba(124, 252, 0, 0.62);
    border-left: 3px solid #7cfc00;
    background: rgba(24, 40, 24, 0.86);
    color: #e4ffd0;
  }

  &.is-lost {
    color: #808080;
    opacity: 0.72;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(38, 31, 49, 0.96);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.abl-left,
.abl-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.abl-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.abl-lv {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #c8bdb4;
  flex: none;
}

.ok-badge {
  font-size: calc(10px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 0 4px;
  border-radius: 2px;
  background: rgba(124, 252, 0, 0.2);
  color: #b4ff78;
  flex: none;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  flex: none;
}

/*
 * 2026-12-06：原为 2 列。折叠屏展开后 CSS 宽仅 711~770px 恒落此区间，
 * 而能力条只是「名称 + LV」的短行，2 列白费一半横向空间。改 3 列。
 */
@media (max-width: 1120px) {
  .juel-grid,
  .abl-grid,
  .abl-tail-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .juel-grid,
  .abl-grid,
  .abl-tail-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.juel-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.juel-orb-wrap {
  position: relative;
  width: 22px;
  height: 22px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.juel-orb-icon {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  object-fit: cover;
  opacity: 0.45;
  filter: saturate(0.65);
  transition:
    opacity 180ms ease,
    filter 180ms ease,
    transform 180ms ease;
  pointer-events: none;

  .is-nonzero & {
    opacity: 1;
    filter: saturate(1.08) drop-shadow(0 0 4px rgba(207, 168, 107, 0.35));
  }

  .is-denial & {
    opacity: 1;
    filter: saturate(1.15) drop-shadow(0 0 5px rgba(235, 92, 108, 0.55));
  }
}

.juel-cell.is-pulsing .juel-orb-icon {
  animation: maou-orb-bounce 520ms cubic-bezier(0.22, 1, 0.36, 1) 1;
}

.juel-cell.is-pulsing .juel-orb-wrap::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  border: 2px solid rgba(241, 211, 153, 0.85);
  pointer-events: none;
  animation: maou-orb-ripple 540ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.juel-cell.is-denial.is-pulsing .juel-orb-wrap::after {
  border-color: rgba(255, 110, 128, 0.9);
}

.abl-card.is-just-upgraded {
  animation: maou-card-upgrade 680ms cubic-bezier(0.22, 1, 0.36, 1) 1;
}
</style>

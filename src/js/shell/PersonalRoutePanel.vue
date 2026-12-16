<script setup>
import { computed, ref, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  routeData: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = ref(props.routeData?.activeRoute || 'love');

watch(
  () => [props.routeData?.cid, props.routeData?.activeRoute],
  () => {
    activeTab.value = props.routeData?.activeRoute || 'love';
  },
);

const stageList = computed(() => {
  if (activeTab.value === 'lust') return props.routeData?.lustStages || [];
  if (activeTab.value === 'extra') return props.routeData?.extraStages || [];
  return props.routeData?.loveStages || [];
});

const statusClass = computed(() => {
  const tone = props.routeData?.statusTone || 'wait';
  return `is-${tone}`;
});

function ackAlert() {
  if (!props.inputEnabled || !props.routeData?.oneTimeAlert) return;
  emit('trigger-action', Number(props.routeData.oneTimeAlert.ackAcc || 29));
}
</script>

<template>
  <section
    data-personal-route-panel
    class="pr-panel"
    aria-label="专属剧情与结局条件"
    @click.stop
  >
    <article class="pr-banner">
      <div class="pr-banner-top">
        <div class="pr-banner-head">
          <h3 class="pr-title">❖ 专属剧情与结局条件</h3>
          <p v-if="routeData.roleSubtitle" class="pr-subtitle">
            {{ routeData.roleSubtitle }}
          </p>
        </div>
        <span class="pr-status-badge" :class="statusClass">
          {{ routeData.statusText }}
        </span>
      </div>

      <p v-if="routeData.summary" class="pr-summary">
        {{ routeData.summary }}
      </p>

      <div v-if="(routeData.metrics || []).length > 0" class="pr-metrics-grid">
        <div
          v-for="m in routeData.metrics"
          :key="`pr-m-${m.label}`"
          class="pr-metric-card"
        >
          <span class="pr-metric-label">{{ m.label }}</span>
          <span
            class="pr-metric-val"
            :class="m.tone ? `is-${m.tone}` : ''"
          >
            {{ m.value }}
          </span>
          <span v-if="m.hint" class="pr-metric-hint">{{ m.hint }}</span>
        </div>
      </div>

      <div v-if="routeData.oneTimeAlert" class="pr-alert-bar" data-pr-alert>
        <div class="pr-alert-body">
          <span class="pr-alert-icon">⚠</span>
          <span>{{ routeData.oneTimeAlert.text }}</span>
        </div>
        <button
          type="button"
          class="pr-alert-ack"
          data-pr-ack
          :disabled="!inputEnabled"
          @click="ackAlert"
        >
          我知道了（收起）
        </button>
      </div>
    </article>

    <div class="pr-subtabs" role="tablist" aria-label="剧情路线切换">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'love'"
        data-pr-tab="love"
        class="pr-subtab"
        :class="{ 'is-love-active': activeTab === 'love' }"
        @click="activeTab = 'love'"
      >
        ♥ 恋慕篇
        <span class="pr-tab-cnt">
          ({{ routeData.loveCount?.done || 0 }}/{{ routeData.loveCount?.total || 0 }})
        </span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'lust'"
        data-pr-tab="lust"
        class="pr-subtab"
        :class="{ 'is-lust-active': activeTab === 'lust' }"
        @click="activeTab = 'lust'"
      >
        ♦ 淫乱篇
        <span class="pr-tab-cnt">
          ({{ routeData.lustCount?.done || 0 }}/{{ routeData.lustCount?.total || 0 }})
        </span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'extra'"
        data-pr-tab="extra"
        class="pr-subtab"
        :class="{ 'is-extra-active': activeTab === 'extra' }"
        @click="activeTab = 'extra'"
      >
        ✦ 专属觉醒与分支
        <span class="pr-tab-cnt">
          ({{ routeData.extraCount?.done || 0 }}/{{ routeData.extraCount?.total || 0 }})
        </span>
      </button>
    </div>

    <article
      v-if="routeData.nextStage && activeTab === routeData.activeRoute"
      class="pr-next-card"
      data-pr-next-stage
    >
      <div class="pr-next-head">
        <span class="pr-next-badge">▶ 下一幕行动指引</span>
        <span class="pr-next-title">
          [{{ routeData.nextStage.code }}] {{ routeData.nextStage.title }}
        </span>
      </div>
      <div class="pr-cond-list">
        <span
          v-for="(c, idx) in routeData.nextStage.conds || []"
          :key="`nxt-c-${idx}`"
          class="pr-cond-pill"
          :class="c.done ? 'is-done' : 'is-todo'"
        >
          <span>{{ c.done ? '✓' : '○' }} {{ c.label }}</span>
          <span class="pr-cond-val">({{ c.valueText }})</span>
        </span>
      </div>
      <p v-if="routeData.nextStage.note" class="pr-next-note">
        {{ routeData.nextStage.note }}
      </p>
    </article>

    <div class="pr-stage-grid">
      <article
        v-for="(st, idx) in stageList"
        :key="`pr-st-${activeTab}-${idx}`"
        class="pr-stage-card"
        :class="`is-${st.status}`"
      >
        <div class="pr-stage-head">
          <div class="pr-stage-title-wrap">
            <span class="pr-stage-code">[{{ st.code }}]</span>
            <span class="pr-stage-name">{{ st.title }}</span>
          </div>
          <span class="pr-stage-pill" :class="`is-${st.status}`">
            {{
              st.status === 'done'
                ? '✓ 已达成'
                : st.status === 'curr'
                  ? '▶ 当前'
                  : '○ 待推进'
            }}
          </span>
        </div>

        <div class="pr-cond-list">
          <span
            v-for="(c, cIdx) in st.conds || []"
            :key="`st-c-${cIdx}`"
            class="pr-cond-pill"
            :class="c.done ? 'is-done' : 'is-todo'"
          >
            <span>{{ c.done ? '✓' : '○' }} {{ c.label }}</span>
            <span class="pr-cond-val">({{ c.valueText }})</span>
          </span>
        </div>

        <p v-if="st.note" class="pr-stage-note">{{ st.note }}</p>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.pr-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pr-banner {
  padding: 12px 14px;
  border-radius: 6px;
  background:
    linear-gradient(135deg, rgba(207, 168, 107, 0.13), rgba(18, 14, 25, 0.92) 55%),
    rgba(18, 14, 24, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.36);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.pr-banner-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.pr-title {
  margin: 0;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(16px * var(--era-ui-scale, 1));
  color: #ffe299;
  letter-spacing: 0.05em;
}

.pr-subtitle {
  margin: 2px 0 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #c9bbb0;
}

.pr-status-badge {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  white-space: nowrap;

  &.is-love {
    background: rgba(224, 108, 159, 0.18);
    border: 1px solid rgba(224, 108, 159, 0.55);
    color: #ff9fd0;
  }

  &.is-lust {
    background: rgba(168, 85, 247, 0.2);
    border: 1px solid rgba(192, 132, 252, 0.55);
    color: #e4bdff;
  }

  &.is-done {
    background: rgba(48, 145, 96, 0.22);
    border: 1px solid rgba(78, 201, 139, 0.55);
    color: #98f5c4;
  }

  &.is-danger {
    background: rgba(200, 62, 78, 0.22);
    border: 1px solid rgba(224, 96, 112, 0.6);
    color: #ff9aa8;
  }

  &.is-warn,
  &.is-wait {
    background: rgba(207, 168, 107, 0.16);
    border: 1px solid rgba(207, 168, 107, 0.45);
    color: #f1d399;
  }
}

.pr-summary {
  margin: 0;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #d6c8b6;
  line-height: 1.55;
}

.pr-metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 7px;
}

.pr-metric-card {
  padding: 7px 10px;
  border-radius: 5px;
  background: rgba(13, 10, 19, 0.8);
  border: 1px solid rgba(207, 168, 107, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pr-metric-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b8aa9d;
}

.pr-metric-val {
  font-family: Consolas, monospace;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;

  &.is-ok {
    color: #98f5c4;
  }

  &.is-warn {
    color: #f5b95b;
  }

  &.is-danger {
    color: #ff9aa8;
  }
}

.pr-metric-hint {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #8f8278;
}

.pr-alert-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 11px;
  border-radius: 5px;
  background: rgba(145, 36, 52, 0.24);
  border: 1px solid rgba(224, 96, 112, 0.55);
  color: #ffc5cd;
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.pr-alert-body {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex: 1;
  min-width: 220px;
}

.pr-alert-ack {
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid rgba(255, 197, 205, 0.55);
  background: rgba(46, 18, 24, 0.88);
  color: #ffe3e7;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  cursor: pointer;

  &:hover:not(:disabled) {
    background: rgba(224, 96, 112, 0.3);
  }
}

.pr-subtabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.pr-subtab {
  padding: 6px 12px;
  border-radius: 5px;
  border: 1px solid rgba(207, 168, 107, 0.28);
  background: rgba(20, 15, 28, 0.9);
  color: #c9beb3;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover {
    border-color: rgba(207, 168, 107, 0.62);
    color: #fff;
  }

  &.is-love-active {
    background: rgba(224, 108, 159, 0.2);
    border-color: #e06c9f;
    color: #ff9fd0;
    font-weight: 700;
  }

  &.is-lust-active {
    background: rgba(168, 85, 247, 0.2);
    border-color: #c084fc;
    color: #ebd0ff;
    font-weight: 700;
  }

  &.is-extra-active {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #ffe299;
    font-weight: 700;
  }
}

.pr-tab-cnt {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  opacity: 0.9;
}

.pr-next-card {
  padding: 11px 13px;
  border-radius: 6px;
  background: linear-gradient(125deg, rgba(207, 168, 107, 0.14), rgba(18, 14, 26, 0.94) 55%);
  border: 1px solid rgba(241, 211, 153, 0.52);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pr-next-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pr-next-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.22);
  border: 1px solid rgba(207, 168, 107, 0.55);
  color: #ffe299;
  font-weight: 700;
}

.pr-next-title {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #fff0cf;
}

.pr-next-note {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #cdbda8;
}

.pr-stage-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.pr-stage-card {
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(15, 12, 21, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.18);
  display: flex;
  flex-direction: column;
  gap: 7px;

  &.is-done {
    border-color: rgba(78, 201, 139, 0.42);
    background: linear-gradient(135deg, rgba(48, 145, 96, 0.1), rgba(15, 12, 21, 0.9));
  }

  &.is-curr {
    border-color: rgba(241, 211, 153, 0.68);
    background: linear-gradient(135deg, rgba(207, 168, 107, 0.13), rgba(18, 14, 26, 0.92));
  }
}

.pr-stage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pr-stage-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}

.pr-stage-code {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.pr-stage-name {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f5eadc;
}

.pr-stage-pill {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 999px;
  white-space: nowrap;

  &.is-done {
    background: rgba(78, 201, 139, 0.18);
    color: #98f5c4;
    border: 1px solid rgba(78, 201, 139, 0.42);
  }

  &.is-curr {
    background: rgba(207, 168, 107, 0.24);
    color: #ffe299;
    border: 1px solid rgba(207, 168, 107, 0.58);
  }

  &.is-wait {
    background: rgba(255, 255, 255, 0.06);
    color: #93867a;
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
}

.pr-cond-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pr-cond-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  border: 1px solid transparent;

  &.is-done {
    background: rgba(48, 145, 96, 0.16);
    border-color: rgba(78, 201, 139, 0.48);
    color: #98f5c4;
  }

  &.is-todo {
    background: rgba(224, 150, 70, 0.14);
    border-color: rgba(245, 185, 91, 0.45);
    color: #ffd79a;
  }
}

.pr-cond-val {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  opacity: 0.9;
}

.pr-stage-note {
  margin: 0;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a49689;
  white-space: pre-line;
  line-height: 1.5;
}

@media (max-width: 780px) {
  .pr-stage-grid {
    grid-template-columns: 1fr;
  }
}
</style>

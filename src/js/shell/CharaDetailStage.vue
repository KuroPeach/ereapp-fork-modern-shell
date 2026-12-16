<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue';

import PrintBlock from '@/js/components/print-block.vue';
import GaugeBar from '@/js/shell/GaugeBar.vue';
import PersonalChroniclePanel from '@/js/shell/PersonalChroniclePanel.vue';
import PersonalRoutePanel from '@/js/shell/PersonalRoutePanel.vue';
import SovereignTalentStage from '@/js/shell/SovereignTalentStage.vue';
import TimeCostIcon from '@/js/shell/TimeCostIcon.vue';
import { lineType } from '@/js/utils/embedded';

// eslint-disable-next-line no-undef
const props = defineProps({
  detail: { type: Object, required: true },
  lines: { type: Array, default: () => [] },
  bodyEndIndex: { type: Number, default: 0 },
  buttonValCount: { type: Number, default: 0 },
  defaultSetting: { type: Object, default: () => ({}) },
  getLineKeyRoot: { type: Function, required: true },
  getParagraphStyle: { type: Function, required: true },
  passageStyle: { type: Object, default: () => ({}) },
  activeAccelerators: { type: Array, default: null },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

const bodyScrollRef = useTemplateRef('bodyScrollRef');
const NAV_ACCS = new Set([100, 101, 102, 110, 111, 112, 113, 114, 115, 500, 600]);
const HALF_DAY_ACCS = new Set([4, 21, 22, 23]);

const pageLabels = computed(
  () =>
    props.detail?.pageLabels || [
      '概览',
      '状态经验',
      '外观装备',
      '素质条件',
      '个人志',
    ],
);

const hasModernSovereign = computed(
  () =>
    props.detail?.subPage === 3 &&
    Boolean(props.detail?.isMaster) &&
    Boolean(props.detail?.sovereignTalent),
);

const hasModernChronicle = computed(
  () =>
    props.detail?.subPage === 4 && Boolean(props.detail?.chronicle),
);

const hasModernPersonalRoute = computed(
  () =>
    props.detail?.subPage === 5 && Boolean(props.detail?.personalRoute),
);

function extractRawText(line) {
  if (!line || line.show === false || line.__uiOnly) return '';
  if (line.type === lineType.divider) return String(line.content || '');
  if (line.type === lineType.lineUp || line.type === lineType.empty) return '';
  if (Array.isArray(line.contents)) {
    return line.contents
      .map((c) => (typeof c === 'string' ? c : (c?.content ?? '')))
      .join('');
  }
  return String(line.content || '');
}

function isBlankLine(line) {
  if (!line || line.show === false || line.__uiOnly) return true;
  if (line.type === lineType.lineUp || line.type === lineType.empty)
    return true;
  if (line.type === lineType.text) {
    return extractRawText(line).trim() === '';
  }
  return false;
}

function isDuplicateGaugeLine(line) {
  if (!line) return false;
  if (line.type === lineType.progress) {
    const label = String(line.inContent || '').trim();
    return label === '体力' || label === '气力';
  }
  if (
    line.type === lineType.multiCol &&
    Array.isArray(line.columns) &&
    line.columns.length === 1 &&
    line.columns[0]?.type === lineType.progress
  ) {
    const label = String(line.columns[0].inContent || '').trim();
    return label === '体力' || label === '气力';
  }
  return false;
}

const bodyLines = computed(() => {
  const endIdx =
    props.bodyEndIndex > 0 ? props.bodyEndIndex : props.lines.length;
  const slice = (props.lines || [])
    .slice(0, endIdx)
    .filter((l) => l && l.show !== false && !l.__uiOnly);

  let start = 0;
  if (
    slice.length >= 2 &&
    slice[0].type === lineType.divider &&
    extractRawText(slice[1]).trim().startsWith('NO.')
  ) {
    start = 2;
    if (slice[start]?.type === lineType.divider) {
      start += 1;
    }
  }

  let end = slice.length;
  while (end > start && isBlankLine(slice[end - 1])) {
    end -= 1;
  }
  if (end > start && slice[end - 1]?.type === lineType.divider) {
    end -= 1;
  }
  return slice.slice(start, end).filter((l) => !isDuplicateGaugeLine(l));
});

const dockActions = computed(() => {
  const startIdx =
    props.bodyEndIndex > 0 ? props.bodyEndIndex : props.lines.length;
  const tail = (props.lines || []).slice(startIdx);
  const activeSet = Array.isArray(props.activeAccelerators)
    ? new Set(props.activeAccelerators.map((x) => Number(x)))
    : null;
  const items = [];
  const seen = new Set();

  const walk = (list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || item.show === false || item.__uiOnly) continue;
      if (
        item.type === lineType.button &&
        !item.disabled &&
        item.accelerator !== undefined
      ) {
        const acc = Number(item.accelerator);
        if (NAV_ACCS.has(acc) || seen.has(acc)) continue;
        if (hasModernChronicle.value && acc === 19) continue;
        if (hasModernSovereign.value && acc === 24) continue;
        if (hasModernPersonalRoute.value && acc === 29) continue;
        if (activeSet && !activeSet.has(acc)) continue;
        seen.add(acc);
        const rawLabel = extractRawText(item).trim();
        const costsTime =
          HALF_DAY_ACCS.has(acc) || /[（(]耗半日[）)]/.test(rawLabel);
        const cleanLabel = rawLabel
          .replace(/\s*[（(]耗半日[）)]/g, '')
          .replace(/（分档位）/g, '')
          .trim();
        items.push({
          acc,
          label: cleanLabel || `指令 ${acc}`,
          costsTime,
          tooltip: item.title || rawLabel,
          color: item.color || '',
        });
      } else if (
        (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
        Array.isArray(item.columns)
      ) {
        walk(item.columns);
      }
    }
  };
  walk(tail);
  return items;
});

watch(
  () => [props.detail?.cid, props.detail?.subPage],
  async () => {
    await nextTick();
    if (bodyScrollRef.value) {
      bodyScrollRef.value.scrollTop = 0;
    }
  },
);

function trigger(acc) {
  if (!props.inputEnabled) return;
  emit('value-return', Number(acc));
}

function onWindowKeyDown(event) {
  if (!props.inputEnabled || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return;
  }
  if (event.key === 'ArrowLeft' && props.detail?.canPrevPage) {
    event.preventDefault();
    trigger(101);
  } else if (event.key === 'ArrowRight' && props.detail?.canNextPage) {
    event.preventDefault();
    trigger(102);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown);
});
</script>

<template>
  <section
    data-chara-detail-stage
    class="chara-detail-stage"
    :class="{ 'has-no-dock': dockActions.length === 0 }"
    aria-label="角色档案详情"
    @click.stop
  >
    <header class="cd-header-card">
      <div class="cd-top-row">
        <div class="cd-identity">
          <span class="cd-no">{{ detail.noText }}</span>
          <span
            class="cd-name"
            :style="detail.nameColor ? { color: detail.nameColor } : undefined"
          >
            {{ detail.name }}
          </span>
          <span v-if="detail.loveTag" class="cd-badge is-love">
            {{ detail.loveTag }}
          </span>
          <span v-if="detail.isFavorite" class="cd-badge is-fav">☆ 收藏</span>
          <span
            v-if="detail.stateBadge?.content"
            class="cd-badge is-state"
            :style="
              detail.stateBadge.color
                ? { color: detail.stateBadge.color }
                : undefined
            "
          >
            {{ detail.stateBadge.content }}
          </span>
          <span v-if="detail.titleBadge" class="cd-badge is-title">
            〖{{ detail.titleBadge }}〗
          </span>
        </div>

        <div class="cd-combat-pills">
          <span class="cd-pill">职阶：{{ detail.job }}</span>
          <span class="cd-pill is-lv">Lv.{{ detail.lv }}</span>
          <span class="cd-pill">攻 {{ detail.atk }}</span>
          <span class="cd-pill">防 {{ detail.def }}</span>
          <span class="cd-pill">魔 {{ detail.mag }}</span>
          <span class="cd-pill">敏 {{ detail.spd }}</span>
        </div>
      </div>

      <div class="cd-gauges-row">
        <GaugeBar
          label="体力"
          :current="detail.hp"
          :max="detail.maxHp"
          variant="hp"
          compact
        />
        <GaugeBar
          label="气力"
          :current="detail.mp"
          :max="detail.maxMp"
          :overcharge-cap="
            detail.cid === 0 && detail.maxMp > 0
              ? Math.floor(detail.maxMp * 1.5)
              : null
          "
          :suffix="detail.cid === 0 && detail.mp > detail.maxMp ? '超载' : ''"
          variant="sp"
          compact
        />
      </div>

      <div class="cd-nav-strip">
        <div class="cd-page-indicator" role="tablist" aria-label="档案页签">
          <span class="cd-page-count">
            第 {{ detail.subPage + 1 }}/{{ pageLabels.length }} 页
          </span>
          <button
            v-for="(label, idx) in pageLabels"
            :key="`pg-dot-${idx}`"
            type="button"
            role="tab"
            :aria-selected="idx === detail.subPage"
            :data-page-tab="idx"
            class="cd-page-dot"
            :class="{ 'is-current': idx === detail.subPage }"
            :disabled="!inputEnabled || idx === detail.subPage"
            @click="trigger(110 + idx)"
          >
            <span class="dot-sym">{{
              idx === detail.subPage ? '●' : '○'
            }}</span>
            <span>{{ label }}</span>
          </button>
        </div>

        <div class="cd-nav-btns">
          <button
            type="button"
            class="cd-nav-btn"
            data-chara-nav="500"
            :disabled="!inputEnabled || !detail.canPrevChara"
            @click="trigger(500)"
          >
            <span class="acc">[500]</span>上一位
          </button>
          <button
            type="button"
            class="cd-nav-btn"
            data-chara-nav="600"
            :disabled="!inputEnabled || !detail.canNextChara"
            @click="trigger(600)"
          >
            <span class="acc">[600]</span>下一位
          </button>
          <button
            type="button"
            class="cd-nav-btn is-exit"
            data-chara-nav="100"
            :disabled="!inputEnabled"
            @click="trigger(100)"
          >
            <span class="acc">[100]</span>返回名册
          </button>
        </div>
      </div>
    </header>

    <div class="cd-reading-band">
      <button
        type="button"
        class="edge-page-btn is-prev"
        data-page-prev
        :disabled="!inputEnabled || !detail.canPrevPage"
        title="上一页 [101]"
        @click="trigger(101)"
      >
        <span class="edge-arrow">←</span>
        <span class="edge-acc">101</span>
      </button>

      <div ref="bodyScrollRef" class="cd-body-scroll" :style="passageStyle">
        <div class="cd-body-content">
          <SovereignTalentStage
            v-if="hasModernSovereign"
            :sovereign="detail.sovereignTalent"
            :input-enabled="inputEnabled"
            embedded
            @trigger-action="trigger($event)"
          />
          <PersonalChroniclePanel
            v-else-if="hasModernChronicle"
            :chronicle="detail.chronicle"
            :input-enabled="inputEnabled"
            @trigger-action="trigger($event)"
          />
          <PersonalRoutePanel
            v-else-if="hasModernPersonalRoute"
            :route-data="detail.personalRoute"
            :input-enabled="inputEnabled"
            @trigger-action="trigger($event)"
          />
          <template v-else>
          <el-row
            v-for="(line, i) in bodyLines"
            :key="`cd-row-${getLineKeyRoot(line, i)}`"
            :align="line.align"
            :gutter="line.gutter || defaultSetting.gutter"
            :justify="line.justify"
            :style="getParagraphStyle(line)"
          >
            <template v-if="line.type === lineType.multiCol">
              <el-col :offset="line.offset" :span="line.width">
                <el-row
                  :align="line.align"
                  :gutter="line.gutter"
                  :justify="line.justify"
                >
                  <print-block
                    v-for="(col, j) in line.columns"
                    :key="`cd-col-${getLineKeyRoot(line, i)}-${j}`"
                    :button-val-count="buttonValCount"
                    :default-setting="defaultSetting"
                    :key-prefix="`cd-col-${getLineKeyRoot(line, i)}-${j}`"
                    :line="col"
                    :style="getParagraphStyle(col)"
                    @value-return="trigger($event)"
                  />
                </el-row>
              </el-col>
            </template>
            <br v-else-if="line.type === lineType.lineUp" />
            <print-block
              v-else
              :button-val-count="buttonValCount"
              :default-setting="defaultSetting"
              :key-prefix="`cd-line-${getLineKeyRoot(line, i)}`"
              :line="line"
              @value-return="trigger($event)"
            />
          </el-row>
          </template>
        </div>
      </div>

      <button
        type="button"
        class="edge-page-btn is-next"
        data-page-next
        :disabled="!inputEnabled || !detail.canNextPage"
        title="下一页 [102]"
        @click="trigger(102)"
      >
        <span class="edge-arrow">→</span>
        <span class="edge-acc">102</span>
      </button>
    </div>

    <footer
      v-if="dockActions.length > 0"
      class="cd-action-dock"
      data-chara-action-dock
    >
      <button
        v-for="act in dockActions"
        :key="`cd-act-${act.acc}`"
        type="button"
        class="cd-act-btn"
        :data-chara-act="act.acc"
        :disabled="!inputEnabled"
        :title="act.tooltip || act.label"
        @click="trigger(act.acc)"
      >
        <span class="cd-act-inner">
          <span class="acc">[{{ act.acc }}]</span>
          <span
            class="cd-act-label"
            :style="act.color ? { color: act.color } : undefined"
          >
            {{ act.label }}
          </span>
        </span>
        <TimeCostIcon v-if="act.costsTime" tooltip="消耗半日时段" />
      </button>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.chara-detail-stage {
  flex: 1;
  // 2026-12-09 终版：三段式固定布局（头部固定 / 正文自滚 / 操作栏固定）。
  //
  // 前两版的教训：
  // a) 正文区和根节点都开 overflow-y:auto → 手势被内层吃掉，滑不到底部按钮；
  // b) 只留根节点整页滚动 → 正文变成长文档，折叠屏要滑很远才见到操作栏。
  //
  // 正解是**只让正文区滚**：头部与操作栏都 flex:none 钉住，中间的
  // .cd-reading-band 吃满剩余高度并在内部滚动。这样操作栏永远在屏幕底部，
  // 不用滑动就能点到；正文再长也只滚中间那一块。
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  // 根节点不再滚动（否则又变回二层嵌套）
  overflow: hidden;
  overscroll-behavior: contain;
}

.cd-header-card {
  flex: none;
  // 头部各段都是定高内容（身份行 / 双槽 / 页签条），按内容撑开、不参与压缩
  padding: 10px 13px;
  border-radius: 5px;
  background: rgba(19, 15, 25, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.cd-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.cd-identity,
.cd-combat-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.cd-no {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.cd-name {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(17px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.cd-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);

  &.is-love {
    background: rgba(255, 100, 100, 0.16);
    border-color: rgba(255, 100, 100, 0.45);
    color: #ff9e9e;
  }

  &.is-fav {
    color: #ffd787;
    border-color: rgba(255, 215, 135, 0.45);
  }

  &.is-title {
    background: rgba(255, 135, 215, 0.12);
    border-color: rgba(255, 135, 215, 0.4);
    color: #ffb8e8;
  }
}

.cd-pill {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #dfd6ce;

  &.is-lv {
    color: #f1d399;
    border-color: rgba(207, 168, 107, 0.38);
    font-weight: 600;
  }
}

.cd-gauges-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.cd-nav-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px dashed rgba(255, 255, 255, 0.09);
}

.cd-page-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.cd-page-count {
  font-weight: 700;
  color: #f1d399;
}

.cd-page-dot {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: inherit;
  font-size: calc(12px * var(--era-ui-scale, 1));
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #b4a9a2;
  cursor: pointer;
  transition: all 0.12s;

  &:hover:not(:disabled) {
    border-color: rgba(207, 168, 107, 0.65);
    background: rgba(207, 168, 107, 0.14);
    color: #f6ead6;
  }

  &.is-current {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
    cursor: default;

    .dot-sym {
      color: #f0be67;
    }
  }

  &:disabled:not(.is-current) {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.cd-nav-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cd-nav-btn {
  padding: 3px 9px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled {
    opacity: 0.36;
    cursor: not-allowed;
  }
}

.cd-reading-band {
  // 三段式的中间段：吃满头部与操作栏之间的剩余高度，由内部的
  // .cd-body-scroll 负责滚动。这是本页**唯一**的滚动容器，手势不会被抢。
  //
  // 2026-12-10 深夜修正（玩家圈图：蓝＝展开态正文太小、红＝底部大片留白）
  //
  // 上一版改成 flex: 0 1 auto 是**误判**：以为正文和操作栏在"平分"空间，
  // 实际这个页面是「头固定 / 正文吃满 / 操作栏固定」的三段式，
  // 正文本来就该吃满中间那段。改成按内容撑高后：
  //   · 内容少 → 正文缩成一条，中间留白（玩家圈的红色区域）
  //   · 展开态空间富裕 → 正文却只有内容那么高（蓝色区域）
  //
  // 正确写法：flex: 1 1 auto 吃满剩余，**min-height 60px 只作兜底**
  // （空间极度紧张时保证还能看到 3 行，不会被压成 0）。
  // 这样"兜底"和"填满"同时成立，两个问题一起消失。
  min-height: calc(60px * var(--era-ui-scale, 1));
  flex: 1 1 auto;
  // 不再需要 max-height：它吃满中间段，天然有界（头部和操作栏是 flex:none）
  max-height: none;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  // grid 行也要能收缩，否则子项撑开的行高会顶破这一块
  grid-template-rows: minmax(0, 1fr);
  align-items: stretch;
  gap: 8px;
  // 这一块高度有界（flex 分配 + min-height），内部滚动才成立
  overflow: hidden;
}

.edge-page-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.72);
  border: 1px solid rgba(207, 168, 107, 0.24);
  color: #e4d4b7;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.16);
    border-color: rgba(241, 211, 153, 0.72);
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.24;
    cursor: not-allowed;
  }
}

.edge-arrow {
  font-size: calc(18px * var(--era-ui-scale, 1));
  font-weight: 700;
  line-height: 1;
}

.edge-acc {
  font-family: Consolas, monospace;
  font-size: calc(10px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.cd-body-scroll {
  // 本页唯一的滚动容器（三段式的中间段）：正文长就在这里滑，
  // 头部和操作栏都不动。
  //
  // ⚠️ 2026-12-10 关键修复①：这里是 CSS Grid 的子项（.cd-reading-band 是
  // grid）。**grid/flex 子项的 min-height 默认是 auto**，意思是「不许小于
  // 内容高度」——只写 overflow-y:auto 根本不会出现滚动条，内容会直接把
  // 容器撑高、整段铺开。2.3.4「折叠态正文全部显示」就是这个原因。
  // 必须显式 min-height: 0 才能真正限高并让滚动生效。
  //
  // ⚠️ 2026-12-10 关键修复②（本次）：本项目**没有全局 box-sizing: border-box**。
  // 默认 content-box 下 `height:100%` 只算内容区，padding(24px) 与 border(2px)
  // 会**额外加上去**，实际占高 = 100% + 26px，于是被父级 overflow:hidden 裁掉
  // ——表现为「内栏最后一行显示不全」。加 box-sizing: border-box 让高度含内边距。
  box-sizing: border-box;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 12px 16px;
  border-radius: 5px;
  background: rgba(15, 12, 20, 0.82);
  border: 1px solid rgba(207, 168, 107, 0.22);
}

.cd-body-content {
  color: #ebe4de;
}

// 2026-12-11（玩家要求）：**没有底部按钮时，正文应该占满整个下半屏**。
// 有底栏时正文和它分享空间（底栏 max-height 44%），无底栏时正文是唯一
// 的纵向消费者，不该再留 60px 下限以外的空白、也不该被任何上限约束。
// 判断依据由模板上的 .has-no-dock 类给出（dockActions.length === 0）。
.chara-detail-stage.has-no-dock .cd-reading-band {
  max-height: none;
  flex: 1 1 auto;
}

.cd-action-dock {
  // 三段式的末段：钉在底部，永远可见（不用滑到底就点得到）。
  // 但它自己也可能很高（窄屏 2 列 10 个按钮 = 5 行），所以给它一个
  // 高度上限 + 自己的滚动。注意它与正文区是**兄弟**关系，不是嵌套，
  // 各自滚各自的，不会出现「手势被内层抢走」的问题。
  flex: 0 1 auto;
  min-height: calc(64px * var(--era-ui-scale, 1));
  max-height: 44%;
  overflow-y: auto;
  overscroll-behavior: contain;
  // 2026-12-10（玩家报障）：原来是
  //   grid-template-columns: repeat(auto-fit, minmax(116px, 1fr))
  // 等分网格，注释还写着「标签会省略号截断，够用」—— 实际不够用。
  // 「提升能力」「角色装备」「魔王霸权」这些名字被截成「角色装备…」
  // 「魔王霸权…」，玩家分不清点哪个（已经在调教页误触过）。
  // 改成 flex 按内容取宽：每枚按钮宽度由文字决定，绝不截断。
  // 窄屏（345px）下会自动换行成多行，一行放几枚由实际宽度决定。
  display: flex;
  flex-wrap: wrap;
  align-content: start;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
}

.cd-act-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  // 按内容取宽，不被压窄（配合父级 flex-wrap 自动换行）
  flex: 0 0 auto;
  padding: 6px 9px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(25, 20, 33, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #ebe4de;
  cursor: pointer;
  min-width: 0;

  &:hover:not(:disabled) {
    background: rgba(38, 30, 49, 0.96);
    border-color: rgba(241, 211, 153, 0.65);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.cd-act-inner {
  display: inline-flex;
  align-items: baseline;
}

.cd-act-label {
  // 2026-12-10：去掉 overflow:hidden + text-overflow:ellipsis —— 名称必须完整。
  // 只保留 nowrap，防止中文折成两行把按钮撑高。
  white-space: nowrap;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 4px;
  flex: none;
}

// 2026-12-09：固定 2 列断点已删除。
// 它会在 620~1100px 宽时强行把 10 个按钮排成 5 行，明明 3 列放得下，
// 白白多吃两行高度，把正文和最后一排按钮一起挤没。
// 现在由 auto-fit + minmax(148px, 1fr) 按实际宽度决定列数。

@media (max-width: 720px) {
  .cd-gauges-row {
    grid-template-columns: 1fr;
  }

  .cd-reading-band {
    grid-template-columns: 36px minmax(0, 1fr) 36px;
    gap: 5px;
  }
}

// 矮屏（折叠屏展开竖屏 711×770、折叠态横屏 778×345 这类近方形内屏）：
// 纵向预算本来就紧，头部与页签条改紧凑排版，把高度让给正文。
@media (max-height: 560px) {
  .chara-detail-stage {
    gap: 5px;
    // 三段式布局下根节点不再需要下限：头部与操作栏钉住，正文区自己滚，
    // 剩余高度不足时由正文区内部消化，不会裁内容。
    min-height: 0;
  }

  .cd-header-card {
    padding: 6px 9px;
    gap: 4px;
  }

  .cd-nav-strip {
    padding-top: 4px;
  }

  .cd-action-dock {
    padding: 5px 7px;
    gap: 4px;
    // 矮屏给操作栏更多份额（按钮是刚需），正文相应变矮但仍可滚
    max-height: 52%;
    min-height: calc(56px * var(--era-ui-scale, 1));
  }

  .cd-act-btn {
    padding: 4px 7px;
    font-size: calc(11.5px * var(--era-ui-scale, 1));
  }

  .cd-body-scroll {
    padding: 8px 10px;
  }
}

// 极矮屏（折叠态横屏 778×345，可用高度仅 223px）：
// 2026-12-09 玩家反馈后重定策略——**正文是游戏数据界面，可读性优先**。
// 宁可让操作栏缩短/翻页，也不能把正文压到 42px（两行半，观感很差）。
// 这里正文保住 120px（约 7 行），操作栏让位；整页需要滑动时由根节点兜底滚动。
@media (max-height: 400px) {
  .chara-detail-stage {
    gap: 4px;
    // 极矮屏解除"禁止滚动"：正文 120px + 头部 + 操作栏合计会超出可视区。
    // 此时改由根节点整页滚动（正文区在下面同步改为不滚），避免二层嵌套。
    // 效果：正文保住了 7 行可读，按钮完整展开，向下翻一下就能看到。
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
  }

  .cd-header-card {
    padding: 4px 8px;
    gap: 3px;
    // 头部在极矮屏钉住，滚走会让玩家失去角色信息
    flex: none;
  }

  // 双槽在极矮屏改回两列并排，省一行高度
  .cd-gauges-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .cd-nav-strip {
    padding-top: 3px;
  }

  .cd-pill,
  .cd-badge {
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    padding: 0 5px;
  }

  .cd-name {
    font-size: calc(14px * var(--era-ui-scale, 1));
  }

  .cd-page-dot,
  .cd-nav-btn {
    font-size: calc(11px * var(--era-ui-scale, 1));
    padding: 2px 6px;
  }

  // 2026-12-11 修正（玩家截图：无底部按钮时正文没占满，下方一片空）
  //
  // 这里曾留着一版"按内容撑高 + 40% 封顶"的旧写法（2.3.10 误判时代的产物），
  // 它和主规则 flex:1 冲突 —— 折叠态下会把正文死死压在 40%，
  // 下面空出一大片。已改回与主规则一致：吃满剩余。
  //
  // ⚠️ 不能退回 2.3.4 的 min-height + overflow:visible：那样正文会随内容
  // 长高、把全部数据铺开（历史 bug「折叠状态正文全部显示」）。
  // 现在靠 flex:1 吃满 + min-height 60px 兜底 + overflow:hidden 裁剪，
  // 内容超了由内部 .cd-body-scroll 滚动，不会铺开。
  .cd-reading-band {
    flex: 1 1 auto;
    min-height: calc(60px * var(--era-ui-scale, 1));
    max-height: none;
    overflow: hidden;
  }

  // 正文区保留内部滚动：窗口就这么高，内容多了在框里滑。
  // overscroll-behavior: auto 允许链式滚动——滑到正文底部后手势继续传给
  // 根节点，整页接着往下翻到操作栏。正文高度有界（120px），链式传递安全。
  .cd-body-scroll {
    // 显式重申：极矮屏同样不能让 padding 顶出窗口（否则最后一行被切）
    box-sizing: border-box;
    min-height: 0;
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: auto;
  }

  .cd-action-dock {
    padding: 4px 6px;
    gap: 3px;
    // 操作栏不设上限，完整展开；装不下时由根节点整页滚动翻到
    max-height: none;
    overflow: visible;
  }

  .cd-act-btn {
    padding: 3px 6px;
    font-size: calc(11px * var(--era-ui-scale, 1));
  }

  .edge-page-btn {
    width: 32px;
  }
}
</style>

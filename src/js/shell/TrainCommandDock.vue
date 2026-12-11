<script setup>
import { computed } from 'vue';

import { getTrainTabIcon } from '@/js/shell/shell-assets';
import { setActiveTrainTab, shellState } from '@/js/shell/shell-store';

// eslint-disable-next-line no-undef
const props = defineProps({
  train: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const TRAIN_TABS = [
  { id: 'all', label: '全部', color: '#cfa86b' },
  { id: 'caress', label: '爱抚', color: '#FFB6C1' },
  { id: 'service', label: '侍奉', color: '#F4A460' },
  { id: 'tool', label: '器具', color: '#6495ED' },
  { id: 'v_sex', label: 'V系', color: '#FFA500' },
  { id: 'a_sex', label: 'A系', color: '#DB7093' },
  { id: 'sm', label: 'SM重口', color: '#FF6347' },
  { id: 'special', label: '特殊', color: '#A78BFA' },
  { id: 'aux', label: '场景/药剂', color: '#E8E2DC' },
];

const CATEGORY_ACCENT = {
  caress: '#FFB6C1',
  service: '#F4A460',
  tool: '#6495ED',
  v_sex: '#FFA500',
  a_sex: '#DB7093',
  sm: '#FF6347',
  special: '#A78BFA',
  aux: '#D8CFC8',
};

const activeTab = computed({
  get: () => shellState.activeTrainTab || 'all',
  set: (val) => setActiveTrainTab(val),
});

const commands = computed(() => props.train?.commands || []);
const recentItems = computed(() => props.train?.recentItems || []);
const subMenus = computed(() => props.train?.subMenus || []);
const allFilters = computed(() => props.train?.filters || []);

const showAllFilter = computed(
  () =>
    allFilters.value.find((f) => f.isShowAll || Number(f.acc) === 909) || null,
);

const categoryFilters = computed(() =>
  allFilters.value.filter((f) => !f.isShowAll && Number(f.acc) !== 909),
);

const VALID_TAB_KEYS = new Set([
  'caress',
  'service',
  'tool',
  'v_sex',
  'a_sex',
  'sm',
  'special',
  'aux',
]);

function normalizeCategory(cat) {
  return VALID_TAB_KEYS.has(cat) ? cat : 'aux';
}

const tabCounts = computed(() => {
  const counts = {
    all: commands.value.length,
    caress: 0,
    service: 0,
    tool: 0,
    v_sex: 0,
    a_sex: 0,
    sm: 0,
    special: 0,
    aux: 0,
  };
  for (const cmd of commands.value) {
    const key = normalizeCategory(cmd.category);
    counts[key] += 1;
  }
  return counts;
});

const filteredCommands = computed(() => {
  if (activeTab.value === 'all') {
    return commands.value;
  }
  return commands.value.filter(
    (cmd) => normalizeCategory(cmd.category) === activeTab.value,
  );
});

function commandAccentStyle(cmd) {
  if (cmd.blocked) {
    return {};
  }
  if (cmd.fresh) {
    return { '--cmd-accent': '#7CFC00' };
  }
  if (cmd.active) {
    return { '--cmd-accent': '#C586FF' };
  }
  if (cmd.ascended) {
    return { '--cmd-accent': '#FF69B4' };
  }
  return { '--cmd-accent': CATEGORY_ACCENT[cmd.category] || '#D8CFC8' };
}

function trigger(acc) {
  if (!props.inputEnabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section data-train-command-dock class="train-command-dock" @click.stop>
    <div class="dock-top-bar">
      <div class="dock-tabs" role="tablist" aria-label="调教指令分类">
        <button
          v-for="tab in TRAIN_TABS"
          :key="tab.id"
          type="button"
          role="tab"
          class="dock-tab maou-sheen-btn"
          :data-train-tab="tab.id"
          :aria-selected="activeTab === tab.id"
          :class="{ 'is-active': activeTab === tab.id }"
          :style="{ '--tab-color': tab.color }"
          @click="activeTab = tab.id"
        >
          <img
            v-if="getTrainTabIcon(tab.id)"
            :src="getTrainTabIcon(tab.id)"
            alt=""
            class="tab-icon"
          />
          <span v-else class="tab-dot" />
          <span>{{ tab.label }}</span>
          <span class="tab-count">{{ tabCounts[tab.id] || 0 }}</span>
        </button>
      </div>

      <div class="dock-filter-tools">
        <button
          v-if="showAllFilter"
          type="button"
          class="tool-pill is-show-all"
          :class="{ 'is-on': showAllFilter.enabled }"
          :disabled="!inputEnabled"
          :title="showAllFilter.tooltip || showAllFilter.label"
          @click="trigger(showAllFilter.acc)"
        >
          <span class="acc">[{{ showAllFilter.acc }}]</span>
          显示进阶：{{ showAllFilter.enabled ? '开' : '关' }}
        </button>
        <button
          v-for="flt in categoryFilters"
          :key="`flt-${flt.acc}`"
          type="button"
          class="tool-pill is-cat-filter"
          :class="{ 'is-muted': flt.enabled }"
          :style="
            !flt.enabled && flt.color ? { '--flt-color': flt.color } : undefined
          "
          :disabled="!inputEnabled"
          :title="flt.tooltip || flt.label"
          @click="trigger(flt.acc)"
        >
          <span class="acc">[{{ flt.acc }}]</span>
          {{ flt.label.replace('过滤', '') }}
        </button>
      </div>
    </div>

    <div v-if="recentItems.length > 0" class="dock-recent-bar">
      <span class="recent-label">最近执行</span>
      <div class="recent-pills">
        <button
          v-for="item in recentItems"
          :key="`recent-${item.acc}`"
          type="button"
          class="recent-btn"
          :class="{
            'is-blocked': item.blocked,
            'is-ascended': !item.blocked && item.ascended,
            'is-active': !item.blocked && item.active,
          }"
          :disabled="!inputEnabled"
          :title="item.tooltip || item.label"
          @click="trigger(item.acc)"
        >
          <span class="acc">[{{ item.acc }}]</span>
          <span>{{ item.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="train.emptyNearMissNote" class="dock-empty-note">
      {{ train.emptyNearMissNote }}
    </div>

    <div class="dock-cmd-scroll">
      <div v-if="filteredCommands.length === 0" class="dock-no-cmds">
        当前分类下暂无可用指令。
      </div>
      <div v-else class="dock-cmd-grid">
        <button
          v-for="cmd in filteredCommands"
          :key="`cmd-${cmd.acc}-${cmd.comId}`"
          type="button"
          class="train-cmd-btn maou-sheen-btn"
          :data-cmd-acc="cmd.acc"
          :data-cmd-id="cmd.comId"
          :data-cmd-category="cmd.category"
          :class="{
            'is-blocked': cmd.blocked,
            'is-fresh': !cmd.blocked && cmd.fresh,
            'is-ascended': !cmd.blocked && cmd.ascended,
            'is-active': !cmd.blocked && cmd.active,
          }"
          :style="commandAccentStyle(cmd)"
          :disabled="!inputEnabled"
          :title="cmd.tooltip || cmd.label"
          @click="trigger(cmd.acc)"
        >
          <span class="acc">[{{ cmd.acc }}]</span>
          <span class="cmd-label">{{ cmd.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="subMenus.length > 0" class="dock-submenu-bar">
      <button
        v-for="sub in subMenus"
        :key="`sub-${sub.acc}`"
        type="button"
        class="sub-btn maou-sheen-btn"
        :class="{ 'is-exit': Number(sub.acc) === 999 }"
        :disabled="!inputEnabled"
        :title="sub.tooltip || sub.label"
        @click="trigger(sub.acc)"
      >
        <span class="acc">[{{ sub.acc }}]</span>
        <span>{{ sub.label }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.train-command-dock {
  // 2026-12-10：原来 flex:none（绝不收缩）+ max-height:52vh。折叠屏矮的时候
  // 它按内容撑满，把上面的正文区挤成 0 高度，正文里的次级按钮就看不到了。
  // 现在允许它在空间紧张时收缩（flex: 0 1 auto），并给自己的滚动兜底：
  // 指令按钮多的时候在这一块里滚，而不是去挤占正文。
  //
  // 2026-12-10 第二次修正（玩家截图为证）：玩家把正文收起后，下半屏空了
  // 一大块（约 130px），指令区却没跟着长高——因为 flex: 0 1 auto 只许收缩、
  // **不许长大**，省下来的空间没人接收。改成 flex: 1 1 auto 让它吸收
  // 正文让出的全部空间；同时去掉 max-height:52vh（那是它的第二道上限）。
  // 指挥区原本的「不许无限长」的需求由下面的 .dock-cmd-scroll 自己管。
  // 2026-12-10 深夜修正（玩家圈图红色：指令列表下方大片空白）
  //
  // 又一次误判。flex: 1 会让指令区**吃满**分配到的空间，可指令内容
  // 往往没那么多（比如只有 9 行）—— 多出来的高度就留在列表和底部
  // 次级按钮之间，成了玩家圈的红色空白。
  //
  // 正确做法：指令区 flex: 0 1 auto —— 高度贴合内容，{多余空间全部让给
  // 上方的正文}（正文是 flex:1，会把它吃掉）。这样既没有底部留白，
  // 正文也拿到了它该有的空间。
  // min-height 仍保留 88px 兜底（指令再少也至少两行），
  // 空间紧张时靠 flex-shrink 收缩 + 内部滚动。
  flex: 0 1 auto;
  min-height: calc(88px * var(--era-ui-scale, 1));
  // 2026-12-11：**不要给这里加 max-height**。
  // 本作正文是按需显示的（无内容时整块收起），正文不显示时指令区
  // 本来就该吃满全部空间；限制指令区反而会留出无效空白。
  overflow-y: auto;
  overscroll-behavior: contain;
  margin-top: 8px;
  padding: 9px 11px;
  border-radius: 5px;
  background: rgba(14, 11, 19, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.dock-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.dock-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.dock-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #c8bdb4;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  transition: all 0.12s;

  &:hover {
    border-color: var(--tab-color, #cfa86b);
    color: #fff2dc;
  }

  &.is-active {
    background: rgba(207, 168, 107, 0.16);
    border-color: var(--tab-color, #cfa86b);
    color: #fff6e6;
    font-weight: 600;
  }
}

.tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tab-color, #cfa86b);
}

.tab-icon {
  width: 20px;
  height: 20px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.tab-count {
  font-family: Consolas, monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  opacity: 0.8;
}

.dock-filter-tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.tool-pill {
  padding: 2px 7px;
  border-radius: 3px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--flt-color, #d8cfc8);
  cursor: pointer;
  transition: all 0.12s;

  &.is-show-all.is-on {
    border-color: rgba(255, 215, 0, 0.72);
    background: rgba(255, 215, 0, 0.14);
    color: #ffd700;
    font-weight: 600;
  }

  &.is-muted {
    color: #7f7f7f;
    border-color: rgba(127, 127, 127, 0.36);
    text-decoration: line-through;
    opacity: 0.75;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.dock-recent-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 7px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.07);
  border: 1px solid rgba(207, 168, 107, 0.18);
}

.recent-label {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  flex: none;
}

.recent-pills {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.recent-btn {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(30, 24, 38, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.36);
  color: #f0e6de;
  cursor: pointer;

  &.is-blocked {
    border-style: dashed;
    border-color: rgba(127, 127, 127, 0.55);
    color: #999;
  }

  &.is-ascended {
    border-color: rgba(255, 105, 180, 0.65);
    color: #ffb8dc;
  }

  &.is-active {
    border-color: rgba(197, 134, 255, 0.7);
    color: #e6c6ff;
  }

  &:hover:not(:disabled) {
    background: rgba(46, 36, 58, 0.96);
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.dock-empty-note {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffd75e;
  padding: 2px 4px;
}

.dock-cmd-scroll {
  overflow-y: auto;
  // 2026-12-10：原来 min-height:64px 是硬下限，折叠态下指令区总高被压到
  // 88px 时，它独自吃掉 64px，把下面的 .dock-submenu-bar（次级按钮栏，
  // 如点「穿脱衣服」后的 [1]/[4]/[100]）挤出容器外并被裁掉。
  // 改成 min-height: 0 —— 允许它收缩到 0，把空间让给次级按钮栏。
  min-height: 0;
  // 用 flex 分配而不是固定 max-height：父级空间够就长，不够就缩
  //
  // 2026-12-10 第二次修正：原来这里是 max-height: clamp(210px, 28vh, 340px)。
  // 折叠态 28vh 只有约 96px，于是外层虽然长高了、里面这道上限却把列表
  // 卡死在 96px —— 玩家看到的"多出来的空间没人用"正是这个。
  // 父级已经是 flex:1 且自己有 min-height，这里不需要再设上限，
  // 让它老实按父级剩余空间分配（flex:1 1 auto 已足够）。
  flex: 1 1 auto;
  padding-right: 2px;
}

.dock-no-cmds {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e938d;
  padding: 8px 4px;
}

.dock-cmd-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.train-cmd-btn {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 6px 6px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(24, 20, 31, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-left: 3px solid var(--cmd-accent, #d8cfc8);
  color: #ece5df;
  cursor: pointer;
  transition: all 0.12s;
  min-width: 0;

  &:hover:not(:disabled) {
    background: rgba(38, 31, 49, 0.96);
    border-color: var(--cmd-accent, #cfa86b);
  }

  &.is-fresh {
    border-color: rgba(124, 252, 0, 0.62);
    border-left-color: #7cfc00;
    color: #c8ff94;
    background: rgba(24, 38, 22, 0.86);
  }

  &.is-ascended {
    border-color: rgba(255, 105, 180, 0.52);
    border-left-color: #ff69b4;
    color: #ffc2e0;
  }

  &.is-active {
    border-color: rgba(197, 134, 255, 0.65);
    border-left-color: #c586ff;
    background: rgba(42, 26, 56, 0.88);
    color: #ebd4ff;
  }

  &.is-blocked {
    border-style: dashed;
    border-color: rgba(127, 127, 127, 0.55);
    border-left: 3px dashed #7f7f7f;
    background: rgba(20, 18, 24, 0.62);
    color: #8f8b88;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.cmd-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acc {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  flex: none;
}

.dock-submenu-bar {
  /* 2026-12-10 第三次修正（玩家报障）：原来是
       grid-template-columns: repeat(auto-fit, minmax(96px, 1fr))
     等分网格。它的副作用是**把所有列强行拉成同宽**——「查看调教菜单」
     「助手的工作指示」这类长名字只能在 96px 的格子里挤，被省略号截成
     「查看调教…」，玩家根本分不清点哪个（已误触）。
     名称能不能看全 > 边缘整不整齐，改回按内容取宽：
     用 flex-wrap，每枚按钮自然宽度、不换行、不截断。
     代价是右侧可能参差，但每一枚都读得全。 */
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 5px;
  padding-top: 6px;
  border-top: 1px solid rgba(207, 168, 107, 0.2);

  /* ⚠️ 2026-12-10 修复「折叠态点穿脱衣服不显示次级按钮」：
     次级按钮栏（[1]/[4]/[100] 这类出口）必须始终可见。仅用 flex:none
     不够——指令区高度不足时它会被挤出可视区，需要滑动才看得到。
     用 sticky 把它钉在指令区可视底部：指令列表可以滚，这一栏永远在。 */
  position: sticky;
  bottom: 0;
  z-index: 3;
  flex: none;
  // sticky 元素必须有实底背景，否则会透出下方正在滚动的指令按钮
  background: rgba(14, 11, 19, 0.97);
  max-height: 40%;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.sub-btn {
  /* 按内容取宽：flex: 0 0 auto 让按钮不被压窄，名字永远完整 */
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  flex: 0 0 auto;
  width: auto;
  padding: 4px 9px;
  border-radius: 3px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(22, 18, 28, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.3);
  color: #e4d8ce;
  cursor: pointer;
  transition: all 0.12s;
  /* 单行不折行（防止标签折两行把按钮撑成两倍高）。
     但不截断——文字必须完整可读，宁可让按钮宽一点、右侧参差。 */
  white-space: nowrap;

  > span:last-child {
    white-space: nowrap;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
    color: #fff2d6;
  }

  &.is-exit {
    /* 网格布局下不能用 margin-left:auto 推到最右（会把它单独挤出一格），
       改为让它自动落到最后一行的末列；同时保持醒目配色 */
    margin-left: 0;
    border-color: rgba(226, 92, 108, 0.52);
    background: rgba(68, 24, 32, 0.82);
    color: #ffd0d7;

    &:hover:not(:disabled) {
      border-color: #ff6e84;
      background: rgba(112, 34, 46, 0.9);
      color: #ffffff;
    }
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

/* 实测本机（Density 3.25，8 英寸折叠屏）：
     展开竖屏 711.4、展开横屏 770.5、折叠横屏 777.8
   扣掉两侧内边距后可用宽 679~746px。指令按钮只有 [编号] + 六字左右名称，
   单个约需 132px，故三种状态都能放下 4 列（每格 165~182px），比原来一行
   两个省掉一半滚动。指令总数 160+，列数越多越省事。 */

/* 1200px 以下不再降列：指令按钮窄，4 列放得下（见上方注释） */

/* 折叠竖屏（CSS 344.6）：可用宽约 313px，4 列每格仅 74px、
   3 列约 100px 都会把名称挤成竖排，这里降到 2 列 */
/* 展开竖屏（711.4）每格 131px，已接近极限；再往下就难看了 */
@media (max-width: 559px) {
  .dock-cmd-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 折叠竖屏以外不会再更窄，此处无需再加档 */

/* ─────────────────────────────────────────────────────────────
   极矮屏（折叠态横屏 778×345，可用高度约 223px）的空间优先级：

   指令区总共只能分到约 95px（见 ModernShell 的正文 120px 下限）。
   这里装不下「顶栏 + 最近执行 + 指令列表 + 次级按钮栏」四层，
   必须按玩家的使用优先级取舍：

   1. **次级按钮栏**（如点「穿脱衣服」后的 [1]/[4]/[100]）—— 刚需，
      点完指令必须能看到出口，否则流程卡死。**优先保留。**
   2. 指令列表 —— 逐条选命令，需要时在区内滚动。
   3. 分类页签 / 过滤工具 —— 可以收起，滚动或滑动时再看。
   4. 最近执行 —— 纯便利功能，矮屏直接隐藏。

   这是 2026-12-10「折叠态点穿脱衣服不显示次级按钮」的修法。
   ───────────────────────────────────────────────────────────── */
@media (max-height: 460px) {
  .train-command-dock {
    // 内边距收窄，把空间让给内容
    padding: 6px 8px;
    gap: 4px;
    margin-top: 5px;
  }

  // 最近执行：矮屏隐藏（便利功能）
  .dock-recent-bar {
    display: none;
  }

  // 顶栏（分类页签 + 过滤）：矮屏下压成**单行横向滚动**的紧凑条。
  // 不能直接 display:none——那样玩家就没法切分类了；压成一行只占 ~22px。
  .dock-top-bar {
    display: flex;
    flex-wrap: nowrap;
    gap: 3px;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior: contain;
    flex: none;
    max-height: 22px;
    align-items: center;
  }

  .dock-tabs {
    flex-wrap: nowrap;
    gap: 3px;
  }

  .dock-filter-tools {
    flex-wrap: nowrap;
    gap: 3px;
    flex: none;
  }

  .dock-tab,
  .tool-pill {
    padding: 1px 5px;
    font-size: calc(10px * var(--era-ui-scale, 1));
    white-space: nowrap;
    flex: none;
  }

  .tab-icon {
    width: 11px;
    height: 11px;
  }

  .tab-count {
    font-size: calc(9.5px * var(--era-ui-scale, 1));
  }

  // 指令列表：矮屏下可收缩到很小，靠自身滚动
  .dock-cmd-scroll {
    min-height: 0;
    flex: 1 1 auto;
    max-height: none;
  }

  // 次级按钮栏（[900] 查看能力 / [999] 调教结束 等）：
  // ⚠️ 2026-12-10 玩家定调：折叠态**不常驻**，跟随内容往下滑即可。
  // 原因：折叠态纵向只有 223px，把它钉在底部会吃掉本就不够的空间；
  // 而这些按钮不是每回合都点，滑一下就能看到，成本低于牺牲正文。
  // 因此这里取消 sticky，恢复普通流式布局。
  .dock-submenu-bar {
    position: static;
    flex: none;
    max-height: none;
    gap: 4px;
    padding-top: 4px;
    // 取消 sticky 后不需要实底背景
    background: transparent;
  }

  .sub-btn {
    padding: 4px 8px;
    font-size: calc(11px * var(--era-ui-scale, 1));
  }

  .train-cmd-btn {
    padding: 4px 7px;
    font-size: calc(11px * var(--era-ui-scale, 1));
  }
}
</style>

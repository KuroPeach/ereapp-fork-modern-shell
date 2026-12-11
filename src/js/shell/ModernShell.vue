<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';
import { Line } from 'vue-chartjs';

import PrintBlock from '@/js/components/print-block.vue';
import AblupStage from '@/js/shell/AblupStage.vue';
import AtelierStage from '@/js/shell/AtelierStage.vue';
import LaboStage from '@/js/shell/LaboStage.vue';
import BacklogDrawer from '@/js/shell/BacklogDrawer.vue';
import BankStage from '@/js/shell/BankStage.vue';
import BattleHudBanner from '@/js/shell/BattleHudBanner.vue';
import CharaDetailStage from '@/js/shell/CharaDetailStage.vue';
import CharaRosterStage from '@/js/shell/CharaRosterStage.vue';
import SubpageHeaderBar from '@/js/shell/SubpageHeaderBar.vue';
import HubStage from '@/js/shell/HubStage.vue';
import PtjStage from '@/js/shell/PtjStage.vue';
import QuestStage from '@/js/shell/QuestStage.vue';
import SaveLoadStage from '@/js/shell/SaveLoadStage.vue';
import ShopStage from '@/js/shell/ShopStage.vue';
import DungeonStage from '@/js/shell/DungeonStage.vue';
import InnerSanctumStage from '@/js/shell/InnerSanctumStage.vue';
import InfrastructureStage from '@/js/shell/InfrastructureStage.vue';
import LedgerStage from '@/js/shell/LedgerStage.vue';
import SovereignTalentStage from '@/js/shell/SovereignTalentStage.vue';
import TitleStage from '@/js/shell/TitleStage.vue';
import AchievementStage from '@/js/shell/AchievementStage.vue';
import TreasuryStage from '@/js/shell/TreasuryStage.vue';
import InspectModal from '@/js/shell/InspectModal.vue';
import StorySidebar from '@/js/shell/StorySidebar.vue';
import TrainCommandDock from '@/js/shell/TrainCommandDock.vue';
import TrainStatusPanel from '@/js/shell/TrainStatusPanel.vue';
import WardrobeStage from '@/js/shell/WardrobeStage.vue';
import {
  closeDrawers,
  openModal,
  toggleBacklog,
  toggleLeftDrawer,
  toggleRightDrawer,
  cycleMotionLevel,
  updateShellPrefs,
} from '@/js/shell/shell-store';
import BannerParticles from '@/js/shell/BannerParticles.vue';
import {
  getCampaignGameBannerUrl,
  getExpeditionBanner,
  resolveGameAssetUrl,
  stripShellEmojiPreserveLayout,
} from '@/js/shell/shell-assets';
import '@/js/shell/shell-motion.scss';
import {
  detectPassagePaging,
  stripInlinePagingLines,
  stripPromotedHeaderActions,
} from '@/js/shell/paging-utils';
import { lineType } from '@/js/utils/embedded';

// eslint-disable-next-line no-undef
const props = defineProps({
  backStyle: { type: Object, default: () => ({}) },
  buttonValCount: { type: Number, default: 0 },
  defaultSetting: { type: Object, default: () => ({}) },
  dialogOpen: { type: Boolean, default: false },
  gameBase: { type: Object, default: () => ({}) },
  gameConfig: { type: Object, default: () => ({}) },
  getLineKeyRoot: { type: Function, required: true },
  getMainStyle: { type: Object, default: () => ({}) },
  getParagraphStyle: { type: Function, required: true },
  inputParam: { type: Object, default: () => ({}) },
  lines: { type: Array, default: () => [] },
  overStyle: { type: Object, default: () => ({}) },
  shellState: { type: Object, default: () => ({}) },
});

// eslint-disable-next-line no-undef
const emit = defineEmits([
  'value-return',
  'input-submit',
  'input-any',
  'update:input-val',
  'open-config',
  'open-copyright',
]);

const modernScrollbar = useTemplateRef('modernScrollbar');
const modernInput = useTemplateRef('modernInput');

// eslint-disable-next-line no-undef
defineExpose({
  getScrollbar: () => modernScrollbar.value,
  getInput: () => modernInput.value,
});

function collectActiveAccelerators(items, minValCount, out) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    if (!item || item.show === false || item.__uiOnly) continue;
    if (
      item.type === lineType.button &&
      !item.disabled &&
      item.valCount >= minValCount &&
      item.accelerator !== undefined
    ) {
      out.push(item.accelerator);
    } else if (
      (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
      Array.isArray(item.columns)
    ) {
      collectActiveAccelerators(item.columns, minValCount, out);
    }
  }
}

const activeAccelerators = computed(() => {
  const out = [];
  collectActiveAccelerators(props.lines, props.buttonValCount, out);
  return out;
});

const MODAL_PANEL_IDS = new Set([
  'dungeon-dossier',
  'treasury-preview',
  'battle-hud',
  'subpage-header',
]);

const battleHudData = computed(() =>
  props.shellState?.scene?.mode === 'battle'
    ? props.shellState?.panels?.['battle-hud']?.data || null
    : null,
);

const subpageHeaderData = computed(() =>
  props.shellState?.scene?.mode === 'subpage'
    ? props.shellState?.panels?.['subpage-header']?.data || null
    : null,
);

const trainStatusData = computed(() =>
  props.shellState?.scene?.mode === 'train'
    ? props.shellState?.panels?.['train-status']?.data || null
    : null,
);

const activeTrainPlays = computed(() => {
  const list = trainStatusData.value?.activePlays;
  return Array.isArray(list) ? list : [];
});

const activeTrainPlayKeys = computed(
  () => new Set(activeTrainPlays.value.map((p) => String(p?.key || ''))),
);

const activeTrainEquips = computed(() => {
  const list = trainStatusData.value?.activeEquips;
  return Array.isArray(list) ? list : [];
});

const hasTentacleFx = computed(() => activeTrainPlayKeys.value.has('tentacle'));
const hasMirrorFx = computed(() => activeTrainPlayKeys.value.has('mirror'));
const hasCrystalFx = computed(() => activeTrainPlayKeys.value.has('crystal'));
const hasApronFx = computed(() => activeTrainPlayKeys.value.has('apron'));

const tentacleOverlaySrc = computed(() => {
  const play = activeTrainPlays.value.find((p) => p?.key === 'tentacle');
  return resolveGameAssetUrl(
    play?.overlay || 'game/res/overlay/overlay_tentacle.png',
  );
});

const mirrorReflectionStyle = computed(() => {
  const bg = normalizedBackStyle.value?.backgroundImage;
  if (!bg) return null;
  return { backgroundImage: bg };
});

const brokenAssetUrls = ref(new Set());
function markAssetBroken(url) {
  if (!url) return;
  const next = new Set(brokenAssetUrls.value);
  next.add(url);
  brokenAssetUrls.value = next;
}
function isAssetVisible(url) {
  return Boolean(url) && !brokenAssetUrls.value.has(url);
}

const expeditionBannerSrc = computed(() => {
  const explicit = resolveGameAssetUrl(props.shellState?.expeditionBanner);
  if (isAssetVisible(explicit)) return explicit;
  const stageUrl = getCampaignGameBannerUrl(props.shellState?.expeditionStage);
  if (isAssetVisible(stageUrl)) return stageUrl;
  return getExpeditionBanner(props.shellState?.expeditionStage);
});

const panelList = computed(() =>
  Object.values(props.shellState?.panels || {}).filter(
    (panel) =>
      panel && !MODAL_PANEL_IDS.has(panel.id) && panel.id !== 'train-status',
  ),
);

const hasRightPanel = computed(
  () => props.shellState?.scene?.mode === 'train' || panelList.value.length > 0,
);

function hasMeaningfulLinesFrom(lines, startIndex = 0) {
  if (!Array.isArray(lines) || startIndex < 0) return false;
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i];
    if (
      line &&
      !line.__uiOnly &&
      line.show !== false &&
      line.type !== lineType.empty &&
      line.type !== lineType.lineUp
    ) {
      return true;
    }
  }
  return false;
}

const hasPostHubLines = computed(() =>
  hasMeaningfulLinesFrom(props.lines, props.shellState?.hubLineWatermark || 0),
);

const hasPostSubpageLines = computed(() =>
  hasMeaningfulLinesFrom(
    props.lines,
    props.shellState?.subpageLineWatermark || 0,
  ),
);

const heldAnyWait = ref(Boolean(props.inputParam?.key && props.inputParam?.any));

watch(
  () => [Boolean(props.inputParam?.key), Boolean(props.inputParam?.any)],
  ([hasKey, isAny]) => {
    if (hasKey) {
      heldAnyWait.value = isAny;
    }
  },
  { immediate: true, flush: 'sync' },
);

const CLEAR_TRANSITION_HOLD_MS = 64;
const clearTransitionHold = ref(false);
let clearHoldTimer = null;
let pendingHoldFromClear = false;
const heldSceneTitle = ref('魔王 Redux');
const heldSceneSub = ref('');

function stopClearTransitionHold() {
  pendingHoldFromClear = false;
  if (clearHoldTimer !== null) {
    clearTimeout(clearHoldTimer);
    clearHoldTimer = null;
  }
  clearTransitionHold.value = false;
}

function startClearTransitionHold() {
  stopClearTransitionHold();
  clearTransitionHold.value = true;
  clearHoldTimer = setTimeout(() => {
    clearHoldTimer = null;
    clearTransitionHold.value = false;
  }, CLEAR_TRANSITION_HOLD_MS);
}

watch(
  () => props.shellState?.clearCount,
  () => {
    if (isCustomStageActive.value) {
      heldSceneTitle.value =
        props.shellState?.scene?.title || props.gameBase?.title || '魔王 Redux';
      if (props.shellState?.scene?.subtitle) {
        heldSceneSub.value = props.shellState.scene.subtitle;
      } else {
        const n = (props.shellState?.backlog?.length || 0) + 1;
        heldSceneSub.value = `第 ${n} 幕`;
      }
      pendingHoldFromClear = true;
    }
    if (!props.inputParam?.key) {
      heldAnyWait.value = false;
    }
  },
  { flush: 'sync' },
);

const effectiveAny = computed(() =>
  props.inputParam?.key ? Boolean(props.inputParam?.any) : heldAnyWait.value,
);

function isSubpageChoiceActive(choiceKey) {
  return (
    props.shellState?.scene?.mode === 'subpage' &&
    Boolean(props.shellState?.choices?.[choiceKey]) &&
    !effectiveAny.value &&
    !hasPostSubpageLines.value
  );
}

const isHubActive = computed(
  () =>
    props.shellState?.scene?.mode === 'hub' &&
    Boolean(props.shellState?.choices?.hub) &&
    !effectiveAny.value &&
    !hasPostHubLines.value,
);

const isTrainActive = computed(
  () =>
    props.shellState?.scene?.mode === 'train' &&
    Boolean(props.shellState?.choices?.train),
);

const isShopActive = computed(() => isSubpageChoiceActive('shop'));

const isSaveLoadActive = computed(() => isSubpageChoiceActive('saveload'));

const isAblupActive = computed(() => isSubpageChoiceActive('ablup'));

const isWardrobeActive = computed(() => isSubpageChoiceActive('wardrobe'));

const isCharaRosterActive = computed(() =>
  isSubpageChoiceActive('charaRoster'),
);

const isCharaDetailActive = computed(() =>
  isSubpageChoiceActive('charaDetail'),
);

const isQuestActive = computed(() => isSubpageChoiceActive('quest'));

const isAtelierActive = computed(() => isSubpageChoiceActive('atelier'));

const isLaboActive = computed(() => isSubpageChoiceActive('labo'));

const isBankActive = computed(() => isSubpageChoiceActive('bank'));

const isPtjActive = computed(() => isSubpageChoiceActive('ptj'));

const isSovereignTalentActive = computed(() =>
  isSubpageChoiceActive('sovereignTalent'),
);

const isAchievementActive = computed(() => isSubpageChoiceActive('achievement'));

const isTreasuryActive = computed(() => isSubpageChoiceActive('treasury'));

const isDungeonActive = computed(() => isSubpageChoiceActive('dungeon'));

const isInnerSanctumActive = computed(() =>
  isSubpageChoiceActive('innerSanctum'),
);

const isInfrastructureActive = computed(() =>
  isSubpageChoiceActive('infrastructure'),
);

const isLedgerActive = computed(() => isSubpageChoiceActive('ledger'));

const isTitleActive = computed(() => isSubpageChoiceActive('title'));

const isCustomStageActive = computed(
  () =>
    isHubActive.value ||
    isShopActive.value ||
    isSaveLoadActive.value ||
    isAblupActive.value ||
    isWardrobeActive.value ||
    isCharaRosterActive.value ||
    isCharaDetailActive.value ||
    isQuestActive.value ||
    isAtelierActive.value ||
    isLaboActive.value ||
    isBankActive.value ||
    isPtjActive.value ||
    isSovereignTalentActive.value ||
    isAchievementActive.value ||
    isTreasuryActive.value ||
    isDungeonActive.value ||
    isInnerSanctumActive.value ||
    isInfrastructureActive.value ||
    isLedgerActive.value ||
    isTitleActive.value,
);

const visibleLines = computed(() => {
  if (props.shellState?.scene?.mode === 'train') {
    const twm = props.shellState?.trainLineWatermark || 0;
    if (twm > 0) {
      const liveLines = props.lines.slice(twm);
      if (hasMeaningfulLinesFrom(liveLines, 0)) {
        return liveLines;
      }
      if (
        Array.isArray(props.shellState?.lastTrainRoundLines) &&
        props.shellState.lastTrainRoundLines.length > 0
      ) {
        return props.shellState.lastTrainRoundLines;
      }
      return liveLines;
    }
    if (
      props.shellState?.trainSoftClear &&
      Array.isArray(props.shellState?.lastTrainRoundLines) &&
      props.shellState.lastTrainRoundLines.length > 0
    ) {
      return props.shellState.lastTrainRoundLines;
    }
  }
  const swm = props.shellState?.subpageLineWatermark || 0;
  if (
    props.shellState?.scene?.mode === 'subpage' &&
    swm > 0 &&
    hasPostSubpageLines.value
  ) {
    return props.lines.slice(swm);
  }
  const wm = props.shellState?.hubLineWatermark || 0;
  if (
    props.shellState?.scene?.mode === 'hub' &&
    wm > 0 &&
    hasPostHubLines.value
  ) {
    return props.lines.slice(wm);
  }
  return props.lines;
});

watch(
  [
    () => props.shellState?.clearCount,
    isCustomStageActive,
    () => Boolean(props.inputParam?.key),
    () => hasMeaningfulLinesFrom(visibleLines.value, 0),
  ],
  ([, customActive, hasInputKey, hasLines]) => {
    if (customActive || hasInputKey || hasLines) {
      stopClearTransitionHold();
      return;
    }
    if (pendingHoldFromClear) {
      startClearTransitionHold();
    }
  },
  { flush: 'pre' },
);

const EMPTY_PASSAGE_PAGING = {
  active: false,
  prevAcc: null,
  nextAcc: null,
  canPrev: false,
  canNext: false,
  prevTitle: '',
  nextTitle: '',
};

const explicitPassagePaging = computed(() => {
  if (props.shellState?.scene?.mode === 'subpage') {
    const headerData = props.shellState?.panels?.['subpage-header']?.data;
    if (
      headerData?.paging &&
      (!headerData.kind || headerData.kind === props.shellState?.scene?.subpage)
    ) {
      return headerData.paging;
    }
  }
  return props.shellState?.scene?.paging || null;
});

const passagePaging = computed(() => {
  if (
    isCustomStageActive.value ||
    isTrainActive.value ||
    effectiveAny.value
  ) {
    return EMPTY_PASSAGE_PAGING;
  }
  return detectPassagePaging(
    visibleLines.value,
    props.buttonValCount,
    explicitPassagePaging.value,
  );
});

const activeHeaderQuickActions = computed(() => {
  if (isCustomStageActive.value || !subpageHeaderData.value) {
    return [];
  }
  const list = subpageHeaderData.value.quickActions || [];
  if (list.length === 0) {
    return [];
  }
  const activeSet = new Set(activeAccelerators.value.map((x) => String(x)));
  return list.filter((act) => activeSet.has(String(act.acc)));
});

function sanitizeModernSpan(span) {
  if (typeof span === 'string') {
    return stripShellEmojiPreserveLayout(span);
  }
  if (span && typeof span === 'object' && typeof span.content === 'string') {
    const cleaned = stripShellEmojiPreserveLayout(span.content);
    return cleaned === span.content ? span : { ...span, content: cleaned };
  }
  return span;
}

function sanitizeModernLine(line) {
  if (!line || typeof line !== 'object') return line;
  let changed = false;
  let nextContent = line.content;
  if (typeof line.content === 'string') {
    const c = stripShellEmojiPreserveLayout(line.content);
    if (c !== line.content) {
      nextContent = c;
      changed = true;
    }
  }
  let nextContents = line.contents;
  if (Array.isArray(line.contents)) {
    const mapped = line.contents.map(sanitizeModernSpan);
    if (mapped.some((v, idx) => v !== line.contents[idx])) {
      nextContents = mapped;
      changed = true;
    }
  }
  let nextColumns = line.columns;
  if (Array.isArray(line.columns)) {
    const mapped = line.columns.map(sanitizeModernLine);
    if (mapped.some((v, idx) => v !== line.columns[idx])) {
      nextColumns = mapped;
      changed = true;
    }
  }
  if (!changed) return line;
  return {
    ...line,
    ...(nextContent !== line.content ? { content: nextContent } : {}),
    ...(nextContents !== line.contents ? { contents: nextContents } : {}),
    ...(nextColumns !== line.columns ? { columns: nextColumns } : {}),
  };
}

const displayPassageLines = computed(() => {
  let list = stripInlinePagingLines(
    visibleLines.value,
    props.buttonValCount,
    passagePaging.value,
  );
  if (activeHeaderQuickActions.value.length > 0) {
    list = stripPromotedHeaderActions(
      list,
      props.buttonValCount,
      activeHeaderQuickActions.value,
    );
  }
  if (battleHudData.value) {
    list = list.filter((line) => !line?.__legacyBattleHud);
  }
  return list.map(sanitizeModernLine);
});

function triggerPassagePage(acc, disabled = false) {
  if (!props.inputParam?.key || disabled || acc === null || acc === undefined) {
    return;
  }
  emit('value-return', Number(acc));
}

const hasDungeonPanel = computed(() =>
  Boolean(props.shellState?.panels?.['dungeon-dossier']),
);

const sceneTitle = computed(() =>
  clearTransitionHold.value
    ? heldSceneTitle.value
    : props.shellState?.scene?.title || props.gameBase?.title || '魔王 Redux',
);

const sceneSub = computed(() => {
  if (clearTransitionHold.value) {
    return heldSceneSub.value;
  }
  if (props.shellState?.scene?.subtitle) {
    return props.shellState.scene.subtitle;
  }
  const n = (props.shellState?.backlog?.length || 0) + 1;
  return `第 ${n} 幕`;
});

const normalizedBackStyle = computed(() => {
  const hasImg = Boolean(props.backStyle?.backgroundImage);
  const rawOpacity = Number(props.backStyle?.opacity);
  return {
    ...props.backStyle,
    backgroundPositionX: hasImg
      ? 'center'
      : props.backStyle?.backgroundPositionX,
    backgroundPositionY: hasImg
      ? 'center'
      : props.backStyle?.backgroundPositionY,
    backgroundSize: hasImg ? 'cover' : props.backStyle?.backgroundSize,
    opacity: hasImg
      ? Math.min(
          0.92,
          Math.max(Number.isFinite(rawOpacity) ? rawOpacity : 0, 0.78),
        )
      : props.backStyle?.opacity,
    height: '100vh',
    width: '100vw',
    marginLeft: '0px',
    marginTop: '0px',
    position: 'fixed',
    inset: 0,
    zIndex: 1,
  };
});

const passageFontSize = computed(() => {
  const n = Number(props.shellState?.prefs?.passageFontSize);
  return Number.isFinite(n) && n >= 14 && n <= 24 ? n : 17;
});

// ══════ 本地移植：折叠屏布局核心逻辑（场景头/输入栏/正文收起/触摸/快进）══════

function hasActionableButtons(lines) {
  if (!Array.isArray(lines)) return false;
  for (const line of lines) {
    if (!line || line.show === false || line.__uiOnly) continue;
    if (
      line.type === lineType.button &&
      !line.disabled &&
      line.accelerator !== undefined
    ) {
      return true;
    }
    if (Array.isArray(line.columns) && hasActionableButtons(line.columns)) {
      return true;
    }
  }
  return false;
}



watch(
  [
    () => props.shellState?.clearCount,
    isCustomStageActive,
    () => Boolean(props.inputParam?.key),
    () => hasMeaningfulLinesFrom(visibleLines.value, 0),
  ],
  ([, customActive, hasInputKey, hasLines]) => {
    if (customActive || hasInputKey || hasLines) {
      stopClearTransitionHold();
      return;
    }
    if (pendingHoldFromClear) {
      startClearTransitionHold();
    }
  },
  { flush: 'pre' },
);

const cmdDockOpen = ref(false);

// 玩家手动关闭的时刻记一个"轮次"：只抑制**当次**的自动弹出，
// 引擎下一次真的进入等输入状态时仍会露出（否则会永久压住、导致卡死）。
// 用 inputParam.key 变化作为"新一轮输入"的标志。

const cmdDockSuppressKey = ref(null);

const shouldShowCmdDock = computed(() => {
  // 玩家开着 → 一直在（纯开关语义，传统 ERA 就是这样）
  if (cmdDockOpen.value) return true;
  // 引擎真的在等手动输入（show=true）时自动露出，避免看不到提示卡死
  if (props.inputParam?.show) {
    // 但如果是玩家刚手动关掉的那一轮，不顶出来（避免"关了又冒"）
    if (cmdDockSuppressKey.value === props.inputParam?.key) return false;
    return true;
  }
  return false;
});

watch(
  () => props.inputParam?.key,
  (key) => {
    // 进入新一轮输入 → 解除上一次手动关闭的抑制
    if (key !== cmdDockSuppressKey.value) {
      cmdDockSuppressKey.value = null;
    }
  },
);

function toggleCmdDock() {
  cmdDockOpen.value = !cmdDockOpen.value;
  // 手动关闭时，抑制"这一轮"的自动弹出
  cmdDockSuppressKey.value = cmdDockOpen.value
    ? null
    : (props.inputParam?.key ?? null);
  if (!cmdDockOpen.value) return;
  nextTick(() => {
    const el = document.querySelector('.modern-cli-input input');
    el?.focus?.();
  });
}

// 2026-12-10（玩家定调）：折叠态下正文**默认收起**，指令区常驻。
// 原始设计就是这么分的——折叠态纵向只有 345px，正文和指令必然争空间，
// 而调教的主动作是点指令，正文是「发生了什么的说明」，需要时才看。
// 展开态/宽屏不受影响，正文照常显示。

const passageCollapsed = ref(false);

// 玩家手动点「正文」要求显示：优先级高于"没内容自动收起"，
// 让他能主动调出来确认自己没漏读。内容消失时自动复位。

const passageManualOpen = ref(false);

// 折叠态判定用高度：内屏接近方形，宽度区分不了横竖（见项目既有约定）

const isShortViewport = ref(false);

function updateViewportFlags() {
  isShortViewport.value =
    typeof window !== 'undefined' && window.innerHeight <= 460;
}

// 折叠（矮屏）时正文可以收起；宽屏永远展开。
//
// 但**正文里出现可点选按钮时必须自动展开**（如「穿脱衣服」弹出的
// [1] 紧身护甲 / [4] 内裤 / [100] 算了）。否则玩家看不到选项、
// 也点不了，会误以为游戏卡住。这是 2026-12-10 玩家提出的需求。
/**
 * 正文区是否有「真正需要给玩家看的内容」。
 *
 * 2026-12-10 玩家指出：调教阶段正文其实**啥都不显示**，却一直占着高度。
 * 所以判定从「屏幕矮不矮」升级为「有没有内容要看」——展开状态下同样适用。
 *
 * 注意：调教空闲提示（"请选择下方调教指令"）**不算**正文内容——
 * 它已经移到指令区上方常驻显示（见模板 .train-idle-cue 的位置），
 * 正文收起时玩家照样能看到它。
 */

const hasPassageContent = computed(() => {
  // ① 有实际渲染行（叙述、选项都算）
  if (displayPassageLines.value.length > 0) return true;
  // ② 有可点选按钮（穿脱衣服弹出的 [1]/[4]/[100]）
  if (hasActionableButtons(visibleLines.value)) return true;
  // ③ 引擎在等"任意键继续"——必须让玩家看到提示
  if (effectiveAny.value) return true;
  return false;
});

const shouldShowPassage = computed(() => {
  // 玩家手动要求显示 → 优先（哪怕判定为"没内容"，也让他看一眼）
  if (passageManualOpen.value) return true;
  // 没有内容 → 一律收起（不分折叠/展开，调教待命时占高度纯属浪费）
  if (!hasPassageContent.value) return false;
  // 有内容：玩家主动收起时尊重（矮屏才允许收起，宽屏给足空间不折腾）
  if (!isShortViewport.value) return true;
  return !passageCollapsed.value;
});

function togglePassage() {
  // 当前正在显示 → 收起；当前是收起（含自动收起）→ 手动强制展开
  if (shouldShowPassage.value) {
    passageManualOpen.value = false;
    passageCollapsed.value = true;
  } else {
    passageManualOpen.value = true;
    passageCollapsed.value = false;
  }
}

// 2026-12-11（玩家报障）：执行调教指令后，正文本该独占刷出文本，
// 折叠态却把正文藏起来了。
//
// 原因：自动收起是按"此刻有没有内容"判断的，而执行指令的那一瞬间
// 新文本还没到（正文短暂为空）→ 判为"无内容"→ 收起。
// 等文本到达时，passageCollapsed 可能已经被上一次判断写成了 true，
// 于是新内容也被这个标记挡住，正文一直是收着的。
//
// 保险：**只要有新行出现，就解除收起状态**（玩家手动收起的情况除外——
// 那是他的主动选择，不该被顶开）。用一个"本轮已手动收起"的标记区分。

const userCollapsedManually = ref(false);

watch(passageCollapsed, (v) => {
  // 记住"是不是玩家自己点收的"
  userCollapsedManually.value = v;
});

// 只要有新文本刷出（行数从 0 变正），就展开正文。
// 玩家主动收起时也不顶开——但"执行了一条新指令"是更强的意图信号，
// 那时他就是要看结果的，所以下面还要单独处理调教轮次变化。
watch(
  () => displayPassageLines.value.length,
  (len, prev) => {
    if (len > 0 && (prev || 0) === 0 && !userCollapsedManually.value) {
      passageCollapsed.value = false;
    }
  },
);

// 2026-12-11（玩家报障，主修）：执行调教指令后正文必须出现。
//
// 调教每执行一条指令，宿主会推进 trainLineWatermark（新一轮的行从这里开始）。
// 这就是"玩家刚点了一条指令、正等着看结果"的明确信号 —— 此时正文**必须显示**，
// 无论之前是不是被自动收起或玩家收起了。否则玩家点了指令、屏幕毫无反应，
// 会以为游戏卡死。
watch(
  () => props.shellState?.trainLineWatermark,
  (v, old) => {
    if (v === old || v === undefined || v === null) return;
    // 新一轮：清掉收起态与手动标记，让正文按内容正常出现
    passageCollapsed.value = false;
    userCollapsedManually.value = false;
    passageManualOpen.value = false;
  },
);

// 离开调教/换场景时复位手动展开位，避免下次进来还硬撑开着。
// 注意不能盯 hasPassageContent —— 那样玩家在空正文上点"正文"会立刻被复位，
// 等于点了没反应。这里只在场景标识变化时清。
watch(
  () => props.shellState?.scene?.mode,
  () => {
    passageManualOpen.value = false;
    passageCollapsed.value = false;
  },
);

let ffDelayTimer;

let ffTickTimer;

const ffContinuous = ref(false);

let suppressNextClick = false;

function stopFastForward() {
  if (ffDelayTimer !== undefined) {
    clearTimeout(ffDelayTimer);
    ffDelayTimer = undefined;
  }
  if (ffTickTimer !== undefined) {
    clearInterval(ffTickTimer);
    ffTickTimer = undefined;
  }
}

function ffTick() {
  if (!props.inputParam?.key || !props.inputParam?.any) {
    stopFastForward();
    ffContinuous.value = false;
    return;
  }
  emit('fast-forward');
}

function runFastForward() {
  if (!props.inputParam?.key || !props.inputParam?.any) {
    return;
  }
  stopFastForward();
  ffTick();
  ffTickTimer = setInterval(ffTick, 60);
}

function startFastForward() {
  stopFastForward();
  ffDelayTimer = setTimeout(() => {
    ffDelayTimer = undefined;
    runFastForward();
  }, 300);
}

function toggleContinuousFastForward() {
  if (ffContinuous.value) {
    ffContinuous.value = false;
    stopFastForward();
    return;
  }
  if (!props.inputParam?.key || !props.inputParam?.any) {
    return;
  }
  ffContinuous.value = true;
  runFastForward();
}

// 正文区触摸手势

const TOUCH_LONGPRESS_MS = 400;

const TOUCH_MOVE_TOLERANCE_PX = 12;

const DOUBLE_TAP_MS = 300;

let touchStartAt = 0;

let touchStartXY = null;

let touchLongPressTimer;

let lastTapAt = 0;

function clearTouchLongPress() {
  if (touchLongPressTimer !== undefined) {
    clearTimeout(touchLongPressTimer);
    touchLongPressTimer = undefined;
  }
}

function onPassageTouchStart(event) {
  if (hasActiveOverlay()) {
    return;
  }
  const t = event.touches?.[0];
  if (!t) {
    return;
  }
  touchStartAt = Date.now();
  touchStartXY = { x: t.clientX, y: t.clientY };
  clearTouchLongPress();
  // 持续连推中：任意触摸即停止
  if (ffContinuous.value) {
    return;
  }
  touchLongPressTimer = setTimeout(() => {
    touchLongPressTimer = undefined;
    if (!props.inputParam?.key || !props.inputParam?.any) {
      return;
    }
    suppressNextClick = true;
    runFastForward();
  }, TOUCH_LONGPRESS_MS);
}

function onPassageTouchMove(event) {
  if (!touchStartXY) {
    return;
  }
  const t = event.touches?.[0];
  if (!t) {
    return;
  }
  const dx = (t.clientX ?? 0) - touchStartXY.x;
  const dy = (t.clientY ?? 0) - touchStartXY.y;
  if (Math.hypot(dx, dy) > TOUCH_MOVE_TOLERANCE_PX) {
    clearTouchLongPress();
  }
}

function onPassageTouchEnd() {
  clearTouchLongPress();
  touchStartXY = null;
  const held = Date.now() - touchStartAt;
  if (ffContinuous.value) {
    // 持续连推中：这次触摸就是「停下」指令
    ffContinuous.value = false;
    stopFastForward();
    suppressNextClick = true;
    return;
  }
  if (ffDelayTimer === undefined && ffTickTimer === undefined) {
    // 不是长按：判断双击
    const now = Date.now();
    if (held < TOUCH_LONGPRESS_MS && now - lastTapAt < DOUBLE_TAP_MS) {
      lastTapAt = 0;
      suppressNextClick = true;
      toggleContinuousFastForward();
      return;
    }
    lastTapAt = now;
  } else {
    // 长按结束：停推进
    stopFastForward();
    suppressNextClick = true;
  }
}

function onPassageTouchCancel() {
  clearTouchLongPress();
  touchStartXY = null;
  stopFastForward();
  ffContinuous.value = false;
}

onBeforeUnmount(() => {
  clearTouchLongPress();
  stopFastForward();
});

/**
 * 安卓上输入框被误聚焦会立刻弹软键盘，干扰点击推进剧情。
 * 非交互状态（没有等待输入）时主动 blur，把焦点还回去。
 */

function onCmdInputFocus(event) {
  const waiting = Boolean(props.inputParam?.key);
  if (waiting) return;
  const el = event?.target;
  if (el && typeof el.blur === 'function') {
    el.blur();
  }
}


/** 触屏提示层：安卓没有鼠标悬停，统一用长按看 title 说明 */


const uiScale = computed(() =>
  Number((passageFontSize.value / 17).toFixed(4)),
);

// 2026-12-11 修「底部超出屏幕」：
// CSS 的 100vh 在移动端包含地址栏/系统栏，100dvh 虽更准但部分
// Android WebView 不支持，回退到 vh 仍然偏高，导致底部输入栏
// 被切掉（圆角画不完）。
// 这里改用 JS 读 visualViewport.height（真实可视高度）写死像素值，
// 不依赖任何 vh 单位。
const shellHeightPx = ref(0);

// ⚠️ 临时诊断（调教页留白排查，定位完删除）
const diagText = ref('');
function collectDiag() {
  if (typeof document === 'undefined') return;
  const q = (s) => document.querySelector(s);
  const box = (el) => {
    if (!el) return '-';
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const pt = cs.paddingTop, pb = cs.paddingBottom;
    const mt = cs.marginTop, mb = cs.marginBottom;
    return `${Math.round(r.height)}/p${pt},${pb}/m${mt},${mb}`;
  };
  const parts = [
    `带:${box(q('.passage-stage-band'))}`,
    `滚:${box(q('.modern-passage-scroll'))}`,
    `卡:${box(q('.modern-passage-card'))}`,
    `内容:${box(q('.era-main-content'))}`,
    `指令:${box(q('.train-command-dock'))}`,
  ];
  diagText.value = parts.join(' ');
}


function syncShellHeight() {
  if (typeof window === 'undefined') return;
  const vv = window.visualViewport;
  const h = (vv && vv.height) || window.innerHeight || 0;
  // 取整避免小数像素导致的 1px 溢出
  shellHeightPx.value = Math.max(0, Math.floor(h));
  setTimeout(collectDiag, 80);
}

const modernShellStyle = computed(() => ({
  '--era-ui-scale': String(uiScale.value),
  '--era-passage-font-size': `${passageFontSize.value}px`,
  // 算不出来时留空，让 CSS 的 100vh 兜底
  height: shellHeightPx.value > 0 ? `${shellHeightPx.value}px` : undefined,
}));

const passageStyle = computed(() => {
  const lh = Number(props.shellState?.prefs?.lineHeight);
  return {
    fontSize: `${passageFontSize.value}px`,
    '--el-font-size-base': `${passageFontSize.value}px`,
    lineHeight:
      Number.isFinite(lh) && lh >= 1.3 && lh <= 2.4 ? String(lh) : '1.75',
  };
});

function adjustPassageFont(delta) {
  const next = Math.max(14, Math.min(24, passageFontSize.value + delta));
  updateShellPrefs({ passageFontSize: next });
}

const MOTION_LABELS = Object.freeze({
  full: '完整',
  reduced: '精简',
  off: '关闭',
});

const motionLevel = computed(() => {
  const lv = props.shellState?.prefs?.motionLevel;
  return lv === 'reduced' || lv === 'off' ? lv : 'full';
});

const motionLevelLabel = computed(
  () => MOTION_LABELS[motionLevel.value] || '完整',
);

function onCycleMotionLevel() {
  cycleMotionLevel();
}

const sceneRibbonKey = ref(0);
const showSceneRibbon = ref(false);
let sceneRibbonTimer = null;

watch(
  () => [props.shellState?.scene?.mode, props.shellState?.scene?.title],
  ([mode, title], [prevMode, prevTitle]) => {
    if (motionLevel.value === 'off') return;
    if (
      (mode === 'battle' || mode === 'story') &&
      (mode !== prevMode || title !== prevTitle)
    ) {
      if (sceneRibbonTimer) clearTimeout(sceneRibbonTimer);
      sceneRibbonKey.value += 1;
      showSceneRibbon.value = true;
      sceneRibbonTimer = setTimeout(() => {
        sceneRibbonTimer = null;
        showSceneRibbon.value = false;
      }, 540);
    }
  },
);

const commandPlaceholder = computed(() => {
  if (effectiveAny.value) {
    return '点击正文 / 滚轮向下 / 按任意键 / 长按右键继续……';
  }
  if (props.inputParam?.key) {
    return '输入指令编号回车执行';
  }
  return '等待响应……';
});

function openInspectModal(id) {
  openModal(id);
}

function onModalJump(acc) {
  closeOverlaysAndRefocus();
  emit('value-return', Number(acc));
}

const WHEEL_ADVANCE_COOLDOWN_MS = 140;
const DRAG_SELECT_THRESHOLD_PX = 5;
let lastWheelAdvanceAt = 0;
let passagePointerDown = null;

function hasActiveOverlay() {
  const hasDomModal =
    typeof document !== 'undefined' &&
    Boolean(
      document.activeElement?.closest?.(
        '.el-dialog,.el-message-box,.el-overlay',
      ) || document.querySelector('.el-message-box'),
    );
  return Boolean(
    props.dialogOpen ||
      hasDomModal ||
      props.shellState?.backlogOpen ||
      props.shellState?.leftDrawerOpen ||
      props.shellState?.rightDrawerOpen ||
      props.shellState?.activeModal,
  );
}

function isPassageAtBottom() {
  const wrap = modernScrollbar.value?.wrapRef;
  if (!wrap) {
    return true;
  }
  return wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 2;
}

function onPassageWheel(event) {
  if (hasActiveOverlay()) {
    return;
  }
  if (
    !props.inputParam?.key ||
    !props.inputParam?.any ||
    props.inputParam?.carouselPaused
  ) {
    return;
  }
  if (!event || !(event.deltaY > 0)) {
    return;
  }
  if (!isPassageAtBottom()) {
    return;
  }
  event.preventDefault();
  const now = Date.now();
  if (now - lastWheelAdvanceAt < WHEEL_ADVANCE_COOLDOWN_MS) {
    return;
  }
  lastWheelAdvanceAt = now;
  if (props.inputParam?.pauseCapable) {
    emit('value-return', '__STEP_NEXT__');
    return;
  }
  emit('input-submit');
}

function onPassageMouseDown(event) {
  if (!event || event.button !== 0 || hasActiveOverlay()) {
    passagePointerDown = null;
    return;
  }
  if (props.inputParam?.any || !props.inputParam?.key) {
    // Prevent Chromium native double/triple-click selection when rapidly clicking to advance
    if (event.detail >= 2) {
      event.preventDefault();
    }
  }
  passagePointerDown = {
    x: event.clientX ?? 0,
    y: event.clientY ?? 0,
  };
}

function onPassageClick(event) {
  if (hasActiveOverlay()) {
    passagePointerDown = null;
    return;
  }
  const down = passagePointerDown;
  passagePointerDown = null;

  if (down && event) {
    const dx = (event.clientX ?? down.x) - down.x;
    const dy = (event.clientY ?? down.y) - down.y;
    if (Math.hypot(dx, dy) >= DRAG_SELECT_THRESHOLD_PX) {
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.getSelection &&
      String(window.getSelection()).length > 0
    ) {
      window.getSelection()?.removeAllRanges?.();
    }
    if (props.inputParam?.key && props.inputParam?.any && props.inputParam?.pauseCapable) {
      emit('value-return', '__STEP_NEXT__');
      return;
    }
    emit('input-submit');
    return;
  }

  if (typeof window !== 'undefined' && window.getSelection) {
    const sel = window.getSelection();
    if (sel && String(sel).length > 0) {
      return;
    }
  }
  if (props.inputParam?.key && props.inputParam?.any && props.inputParam?.pauseCapable) {
    emit('value-return', '__STEP_NEXT__');
    return;
  }
  emit('input-submit');
}

function closeOverlaysAndRefocus() {
  closeDrawers();
  nextTick(() => {
    modernInput.value?.focus();
  });
}

function onWindowKeyDown(event) {
  const hasShellOverlay =
    props.shellState?.backlogOpen ||
    props.shellState?.leftDrawerOpen ||
    props.shellState?.rightDrawerOpen ||
    props.shellState?.activeModal;
  const overlayOpen = hasActiveOverlay();
  if (event.key === 'Escape' && hasShellOverlay) {
    event.preventDefault();
    event.stopImmediatePropagation();
    closeOverlaysAndRefocus();
    return;
  }
  if (overlayOpen) {
    return;
  }
  if (
    props.inputParam?.key &&
    props.inputParam?.any &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  ) {
    if (
      event.target &&
      typeof event.target.closest === 'function' &&
      event.target.closest('.el-dialog,.el-message-box,.el-overlay')
    ) {
      return;
    }
    const k = event.key;
    if (props.inputParam?.pauseCapable) {
      if (k === ' ' || k === 'Spacebar') {
        event.preventDefault();
        if (!event.repeat) {
          emit('value-return', '__PAUSE_TOGGLE__');
        }
        return;
      }
      if (k === 'Enter') {
        event.preventDefault();
        emit('value-return', '__STEP_NEXT__');
        return;
      }
      // 自动播报态下屏蔽其他任意键，避免误触直接触发整段狂暴跳过
      return;
    }
    if (
      k === ' ' ||
      k === 'Spacebar' ||
      k === 'Enter' ||
      (typeof k === 'string' && k.length === 1)
    ) {
      event.preventDefault();
      emit('input-submit');
      return;
    }
  }
  if (
    passagePaging.value.active &&
    props.inputParam?.key &&
    !props.inputParam?.any &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  ) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return;
    }
    if (
      event.key === 'ArrowLeft' &&
      passagePaging.value.canPrev &&
      passagePaging.value.prevAcc !== null
    ) {
      event.preventDefault();
      triggerPassagePage(passagePaging.value.prevAcc, false);
    } else if (
      event.key === 'ArrowRight' &&
      passagePaging.value.canNext &&
      passagePaging.value.nextAcc !== null
    ) {
      event.preventDefault();
      triggerPassagePage(passagePaging.value.nextAcc, false);
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown);
  // 2026-12-11：清理视口高度监听
  window.removeEventListener('resize', syncShellHeight);
  window.removeEventListener('orientationchange', syncShellHeight);
  window.visualViewport?.removeEventListener?.('resize', syncShellHeight);
  stopClearTransitionHold();
  if (sceneRibbonTimer) {
    clearTimeout(sceneRibbonTimer);
    sceneRibbonTimer = null;
  }
});
// ══════ 触屏提示层 ══════
const tipLayerRef = ref(null);

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
  // 装一次就够：全局代理所有 [title] / [data-tip] 元素的长按
  tipLayerRef.value?.installGlobalTip?.();
  // 折叠/展开切换会改变 innerHeight，据此决定正文是否允许收起
  updateViewportFlags();
  window.addEventListener('resize', updateViewportFlags);

  // 2026-12-11：实时同步真实可视高度，修底部被切
  syncShellHeight();
  window.addEventListener('resize', syncShellHeight);
  window.addEventListener('orientationchange', syncShellHeight);
  // 地址栏收起/软键盘弹出都会改变 visualViewport，单独监听
  window.visualViewport?.addEventListener?.('resize', syncShellHeight);
});

</script>

<template>
  <el-container
    data-shell="modern"
    :data-motion-level="motionLevel"
    class="era-modern-shell"
    :style="modernShellStyle"
    :class="{
      'has-right-panel': hasRightPanel,
      'mode-story': shellState.scene?.mode === 'story',
      'left-drawer-open': shellState.leftDrawerOpen,
      'right-drawer-open': shellState.rightDrawerOpen,
    }"
  >
    <div class="era-modern-backdrop-base" />
    <div :style="normalizedBackStyle" />
    <div class="era-modern-scrim" />

    <div
      v-if="shellState.leftDrawerOpen || shellState.rightDrawerOpen"
      class="drawer-backdrop"
      @click="closeOverlaysAndRefocus()"
    />

    <StorySidebar
      :game-base="gameBase"
      :sidebar="shellState.sidebar"
      :backlog-count="shellState.backlog?.length || 0"
      :active-accelerators="activeAccelerators"
      :input-enabled="Boolean(inputParam.key)"
      :drawer-open="Boolean(shellState.leftDrawerOpen)"
      :has-dungeon-panel="hasDungeonPanel"
      @close-drawer="toggleLeftDrawer(false)"
      @open-backlog="toggleBacklog(true)"
      @open-config="emit('open-config')"
      @open-copyright="emit('open-copyright')"
      @open-inspect="openInspectModal($event)"
      @trigger-shortcut="emit('value-return', Number($event))"
    />

    <el-main class="modern-stage" :style="getMainStyle">
      <div class="stage-inner">
        <div
          v-if="showSceneRibbon"
          :key="`ribbon-${sceneRibbonKey}`"
          data-scene-ribbon
          class="maou-scene-ribbon"
          aria-hidden="true"
        />
        <header class="scene-head">
          <!-- 第一行：状态栏（最左）· 标题 · 输入栏 + 参数与槽位（最右）
               2026-12-10 玩家指定布局，窄屏两行、宽屏一行。 -->
          <div class="scene-head-row is-primary">
            <div class="scene-title">
              <button
                type="button"
                class="head-btn left-toggle-btn"
                @click="toggleLeftDrawer()"
              >
                ≡ 状态栏
              </button>
              <h1>{{ sceneTitle }}</h1>
            </div>

            <div class="head-nav is-primary-nav">
              <button
                type="button"
                class="head-btn passage-toggle-btn"
                data-passage-toggle
                :title="
                  shouldShowPassage
                    ? '收起正文（腾出空间给调教指令）'
                    : '展开正文'
                "
                :aria-pressed="shouldShowPassage"
                @click="togglePassage()"
              >
                正文
              </button>
              <button
                type="button"
                class="head-btn cmd-toggle-btn"
                :class="{ 'is-on': shouldShowCmdDock }"
                data-cmd-toggle
                :title="
                  shouldShowCmdDock
                    ? '输入栏：开（点此关闭，腾出纵向空间）'
                    : '输入栏：关（点此打开，可输入指令编号后回车执行）'
                "
                :aria-pressed="shouldShowCmdDock"
                @click="toggleCmdDock()"
              >
                输入栏：{{ shouldShowCmdDock ? '开' : '关' }}
              </button>
              <button
                type="button"
                class="head-btn right-toggle-btn"
                @click="toggleRightDrawer()"
              >
                参数与槽位
              </button>
            </div>
          </div>

          <!-- 第二行：时间日期（左）· 其它快捷按钮（右） -->
          <div class="scene-head-row is-secondary">
            <span v-if="sceneSub" class="scene-sub">{{ sceneSub }}</span>
            <span v-if="diagText" class="diag-line">{{ diagText }}</span>
            <div class="head-nav is-secondary-nav">
              <span
                class="font-size-group"
                :title="`正文字号：${passageFontSize}px`"
              >
                <button
                  type="button"
                  class="head-btn font-btn"
                  data-font-dec
                  :title="`缩小正文字号（当前 ${passageFontSize}px）`"
                  :disabled="passageFontSize <= 14"
                  @click="adjustPassageFont(-1)"
                >
                  字号-
                </button>
                <button
                  type="button"
                  class="head-btn font-btn"
                  data-font-inc
                  :title="`放大正文字号（当前 ${passageFontSize}px）`"
                  :disabled="passageFontSize >= 24"
                  @click="adjustPassageFont(1)"
                >
                  字号+
                </button>
              </span>
              <button
                type="button"
                class="head-btn motion-btn"
                data-motion-toggle
                :title="`切换界面动效档位（当前：${motionLevelLabel}，点击在完整/精简/关闭间循环）`"
                @click="onCycleMotionLevel()"
              >
                动效：{{ motionLevelLabel }}
              </button>
              <button
                type="button"
                class="head-btn fast-forward-btn"
                data-fast-forward
                :title="'按住连续快进（手机替代右键长按）'"
                :disabled="!inputParam?.key"
                @pointerdown.prevent="startFastForward"
                @pointerup.prevent="stopFastForward"
                @pointercancel="stopFastForward"
                @pointerleave="stopFastForward"
              >
                快进
              </button>
              <button type="button" class="head-btn" @click="toggleBacklog(true)">
                回看 ({{ shellState.backlog?.length || 0 }})
              </button>
              <button
                type="button"
                class="head-btn head-home-btn"
                data-go-home
                title="返回主页（重载引擎，回到游戏选择）"
                @click="emit('go-home')"
              >
                ⌂ 主页
              </button>
              <button type="button" class="head-btn" @click="emit('open-config')">
                设置
              </button>
            </div>
          </div>

          <span
            v-if="ffContinuous"
            class="ff-badge"
            data-fast-forward-active
            @click="toggleContinuousFastForward()"
          >
            快进中 · 点此停止
          </span>
        </header>

        <HubStage
          v-if="isHubActive"
          :hub="shellState.choices.hub"
          :sidebar="shellState.sidebar"
          :input-enabled="Boolean(inputParam.key)"
          :motion-level="motionLevel"
          @trigger-action="emit('value-return', Number($event))"
          @open-inspect="openInspectModal($event)"
        />

        <ShopStage
          v-else-if="isShopActive"
          :shop="shellState.choices.shop"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <SaveLoadStage
          v-else-if="isSaveLoadActive"
          :saveload="shellState.choices.saveload"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AblupStage
          v-else-if="isAblupActive"
          :ablup="shellState.choices.ablup"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <WardrobeStage
          v-else-if="isWardrobeActive"
          :wardrobe="shellState.choices.wardrobe"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <CharaRosterStage
          v-else-if="isCharaRosterActive"
          :roster="shellState.choices.charaRoster"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <CharaDetailStage
          v-else-if="isCharaDetailActive"
          :detail="shellState.choices.charaDetail"
          :lines="lines"
          :body-end-index="shellState.charaDetailBodyEnd || 0"
          :button-val-count="buttonValCount"
          :default-setting="defaultSetting"
          :get-line-key-root="getLineKeyRoot"
          :get-paragraph-style="getParagraphStyle"
          :passage-style="passageStyle"
          :active-accelerators="activeAccelerators"
          :input-enabled="Boolean(inputParam.key)"
          @value-return="emit('value-return', Number($event))"
        />

        <QuestStage
          v-else-if="isQuestActive"
          :quest="shellState.choices.quest"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AtelierStage
          v-else-if="isAtelierActive"
          :atelier="shellState.choices.atelier"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <LaboStage
          v-else-if="isLaboActive"
          :labo="shellState.choices.labo"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <BankStage
          v-else-if="isBankActive"
          :bank="shellState.choices.bank"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <PtjStage
          v-else-if="isPtjActive"
          :ptj="shellState.choices.ptj"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <SovereignTalentStage
          v-else-if="isSovereignTalentActive"
          :sovereign="shellState.choices.sovereignTalent"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AchievementStage
          v-else-if="isAchievementActive"
          :achievement="shellState.choices.achievement"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <TreasuryStage
          v-else-if="isTreasuryActive"
          :treasury="shellState.choices.treasury"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <DungeonStage
          v-else-if="isDungeonActive"
          :dungeon="shellState.choices.dungeon"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <InnerSanctumStage
          v-else-if="isInnerSanctumActive"
          :sanctum="shellState.choices.innerSanctum"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <InfrastructureStage
          v-else-if="isInfrastructureActive"
          :infra="shellState.choices.infrastructure"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <LedgerStage
          v-else-if="isLedgerActive"
          :ledger="shellState.choices.ledger"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <TitleStage
          v-else-if="isTitleActive"
          :title-data="shellState.choices.title"
          :input-enabled="Boolean(inputParam.key)"
          :motion-level="motionLevel"
          @trigger-action="emit('value-return', Number($event))"
        />

        <BattleHudBanner
          v-if="!isCustomStageActive && battleHudData"
          :battle="battleHudData"
          :motion-level="motionLevel"
          :expedition-stage="Number(shellState.expeditionStage || 0)"
          :can-skip="
            Boolean(
              inputParam.key && inputParam.any && !battleHudData.isFinal,
            )
          "
          @skip-battle="emit('value-return', '__FAST_FORWARD__')"
        />
        <section
          v-else-if="
            !isCustomStageActive &&
            !subpageHeaderData &&
            Number(shellState.expeditionStage || 0) > 0
          "
          data-expedition-banner
          :data-expedition-stage="shellState.expeditionStage"
          class="expedition-stage-banner"
        >
          <img
            :src="expeditionBannerSrc"
            alt=""
            class="expedition-banner-img"
            @error="markAssetBroken(expeditionBannerSrc)"
          />
          <div class="expedition-banner-scrim" />
          <BannerParticles
            variant="dusk"
            :enabled="motionLevel === 'full'"
            :count="16"
          />
          <div class="expedition-banner-meta">
            <span class="exp-stage-tag">
              异界远征 第 {{ shellState.expeditionStage }} / 10 图
            </span>
            <span v-if="shellState.expeditionTitle" class="exp-stage-title">
              {{ shellState.expeditionTitle }}
            </span>
          </div>
        </section>
        <SubpageHeaderBar
          v-if="!isCustomStageActive && subpageHeaderData"
          :header="subpageHeaderData"
          :active-accelerators="activeAccelerators"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <div
          v-if="!isCustomStageActive && shouldShowPassage"
          class="passage-stage-band"
          :class="{
            'has-edge-paging': passagePaging.active,
            'is-clear-holding': clearTransitionHold,
          }"
          :data-clear-holding="clearTransitionHold ? 'true' : 'false'"
        >
          <button
            v-if="passagePaging.active"
            type="button"
            class="edge-page-btn is-prev"
            data-passage-prev
            :disabled="
              !inputParam.key ||
              !passagePaging.canPrev ||
              passagePaging.prevAcc === null
            "
            :title="
              passagePaging.prevTitle ||
              (passagePaging.prevAcc !== null
                ? `上一页 [${passagePaging.prevAcc}]`
                : '上一页')
            "
            @click.stop="
              triggerPassagePage(passagePaging.prevAcc, !passagePaging.canPrev)
            "
          >
            <span class="edge-arrow">←</span>
            <span v-if="passagePaging.prevAcc !== null" class="edge-acc">{{
              passagePaging.prevAcc
            }}</span>
          </button>
          <div
            class="modern-passage-wrap"
            :class="{
              'has-play-mirror': hasMirrorFx,
              'has-play-crystal': hasCrystalFx,
              'has-play-apron': hasApronFx,
              'has-play-tentacle': hasTentacleFx,
            }"
          >
            <div
              v-if="
                hasTentacleFx || hasMirrorFx || hasCrystalFx || hasApronFx
              "
              data-train-play-fx-layer
              class="train-play-fx-layer"
              aria-hidden="true"
            >
              <div
                v-if="hasMirrorFx"
                data-play-fx="mirror"
                class="play-fx-mirror"
              >
                <div
                  v-if="mirrorReflectionStyle"
                  class="play-fx-mirror-reflect"
                  :style="mirrorReflectionStyle"
                />
                <div class="play-fx-mirror-glint" />
              </div>

              <div
                v-if="hasApronFx"
                data-play-fx="apron"
                class="play-fx-apron"
              />

              <div
                v-if="hasCrystalFx"
                data-play-fx="crystal"
                class="play-fx-crystal"
              >
                <div class="play-fx-crystal-ripple is-r1" />
                <div class="play-fx-crystal-ripple is-r2" />
                <div class="play-fx-crystal-seal">
                  <svg
                    viewBox="0 0 36 36"
                    class="crystal-hexagram"
                    aria-hidden="true"
                  >
                    <circle
                      cx="18"
                      cy="18"
                      r="15.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.2"
                      stroke-opacity="0.72"
                    />
                    <polygon
                      points="18,4 30,25 6,25"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.2"
                    />
                    <polygon
                      points="18,32 30,11 6,11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.2"
                    />
                  </svg>
                  <span class="crystal-seal-text">魔导水晶映录中</span>
                </div>
              </div>

              <img
                v-if="hasTentacleFx && isAssetVisible(tentacleOverlaySrc)"
                :src="tentacleOverlaySrc"
                alt=""
                data-play-fx="tentacle"
                class="play-fx-tentacle"
                @error="markAssetBroken(tentacleOverlaySrc)"
              />
            </div>

            <div
              v-if="activeTrainPlays.length > 0 || activeTrainEquips.length > 0"
              class="train-play-hud-stack"
              :class="{ 'is-below-crystal-seal': hasCrystalFx }"
            >
              <div
                v-if="activeTrainPlays.length > 0"
                data-train-play-badges
                class="train-play-badges"
              >
                <div
                  v-for="play in activeTrainPlays"
                  :key="`play-badge-${play.id}-${play.key}`"
                  class="play-badge-pill"
                  :data-play-badge="play.key"
                >
                  <img
                    v-if="isAssetVisible(resolveGameAssetUrl(play.icon))"
                    :src="resolveGameAssetUrl(play.icon)"
                    alt=""
                    class="play-badge-icon"
                    @error="markAssetBroken(resolveGameAssetUrl(play.icon))"
                  />
                  <div class="play-badge-copy">
                    <span class="play-badge-name">{{ play.name }}</span>
                    <span v-if="play.buff" class="play-badge-buff">
                      {{ play.buff }}
                    </span>
                  </div>
                </div>
              </div>

              <div
                v-if="activeTrainEquips.length > 0"
                data-train-equip-tray
                class="train-equip-tray"
              >
                <span class="train-equip-tray-label">装着 / 药效</span>
                <div class="train-equip-grid">
                  <div
                    v-for="eq in activeTrainEquips"
                    :key="`eq-tile-${eq.id}-${eq.key}`"
                    class="train-equip-tile"
                    :class="`is-${eq.kind || 'toy'}`"
                    :data-train-equip="eq.key"
                    :title="eq.name"
                  >
                    <img
                      v-if="isAssetVisible(resolveGameAssetUrl(eq.icon))"
                      :src="resolveGameAssetUrl(eq.icon)"
                      :alt="eq.name"
                      class="train-equip-icon"
                      @error="markAssetBroken(resolveGameAssetUrl(eq.icon))"
                    />
                    <span class="train-equip-name">{{ eq.name }}</span>
                  </div>
                </div>
              </div>
            </div>

            <el-scrollbar
              ref="modernScrollbar"
              class="modern-passage-scroll"
              @mousedown.left="onPassageMouseDown($event)"
              @click.left="onPassageClick($event)"
              @wheel="onPassageWheel($event)"
              @contextmenu.prevent
              @touchstart.passive="onPassageTouchStart($event)"
              @touchmove.passive="onPassageTouchMove($event)"
              @touchend="onPassageTouchEnd($event)"
              @touchcancel="onPassageTouchCancel()"
            >
              <div class="modern-passage-card" :style="passageStyle">
                <div class="era-main-content">
                  <el-row
                    v-for="(line, i) in displayPassageLines"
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
                            @value-return="emit('value-return', $event)"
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
                            @value-return="emit('value-return', $event)"
                          />
                        </el-row>
                      </el-col>
                    </template>
                    <div
                      v-if="line.type === lineType.empty"
                      :style="{ height: `${defaultSetting.height}px` }"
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
                      @value-return="emit('value-return', $event)"
                    />
                  </el-row>
                </div>
                <p
                  v-if="isTrainActive && shellState.choices?.train?.hintText"
                  class="train-hint-banner"
                >
                  {{ shellState.choices.train.hintText }}
                </p>
                <div
                  v-if="isTrainActive && displayPassageLines.length === 0"
                  class="train-idle-cue"
                >
                  <p class="train-idle-sub">
                    请选择下方调教指令，或在底部命令行输入 [编号] 回车执行。
                  </p>
                </div>
                <div
                  v-if="effectiveAny"
                  class="continue-cue"
                  :class="{ 'is-paused': Boolean(inputParam.carouselPaused) }"
                >
                  <span class="cue-arrow" />
                  <span>{{
                    inputParam.pauseCapable
                      ? inputParam.carouselPaused
                        ? '已暂停轮播：[空格] 继续，左键正文/回车单步下一行，长按右键或点右侧「快进」跳过本段'
                        : '自动播报中：[空格] 暂停，左键正文/回车/滚轮单步下一行，长按右键或点右侧「快进」跳过本段'
                      : inputParam.hideInput
                        ? '自动播报中：点击正文、按回车或长按右键推进/快进'
                        : '点击正文、滚轮向下、按任意键或长按右键继续'
                  }}</span>
                  <button
                    v-if="inputParam.pauseCapable"
                    type="button"
                    class="cue-pause-btn"
                    data-carousel-pause-btn
                    :disabled="!inputParam.key"
                    @click.stop="emit('value-return', '__PAUSE_TOGGLE__')"
                  >
                    {{ inputParam.carouselPaused ? '[空格] 继续' : '[空格] 暂停' }}
                  </button>
                  <button
                    v-if="inputParam.pauseCapable"
                    type="button"
                    class="cue-pause-btn"
                    data-carousel-skip-btn
                    :disabled="!inputParam.key"
                    @click.stop="emit('value-return', '__FAST_FORWARD__')"
                  >
                    快进跳过
                  </button>
                </div>
              </div>
            </el-scrollbar>
          </div>
          <button
            v-if="passagePaging.active"
            type="button"
            class="edge-page-btn is-next"
            data-passage-next
            :disabled="
              !inputParam.key ||
              !passagePaging.canNext ||
              passagePaging.nextAcc === null
            "
            :title="
              passagePaging.nextTitle ||
              (passagePaging.nextAcc !== null
                ? `下一页 [${passagePaging.nextAcc}]`
                : '下一页')
            "
            @click.stop="
              triggerPassagePage(passagePaging.nextAcc, !passagePaging.canNext)
            "
          >
            <span class="edge-arrow">→</span>
            <span v-if="passagePaging.nextAcc !== null" class="edge-acc">{{
              passagePaging.nextAcc
            }}</span>
          </button>
        </div>

        <TrainCommandDock
          v-if="isTrainActive && !effectiveAny"
          :train="shellState.choices.train"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <footer v-if="shouldShowCmdDock" class="modern-cmd-dock" @click.stop>
          <div class="cmd-box">
            <span class="cmd-sig">&gt;</span>
            <el-input
              ref="modernInput"
              :model-value="inputParam.val"
              :disabled="!inputParam.key && !heldAnyWait"
              :placeholder="commandPlaceholder"
              class="modern-cli-input"
              @update:model-value="emit('update:input-val', $event)"
              @input="inputParam.any && emit('input-any')"
              @keyup.enter="emit('input-submit')"
              @focus="onCmdInputFocus"
            />
            <button
              type="button"
              class="cmd-submit-btn"
              :disabled="!inputParam.key"
              @click="emit('input-submit')"
            >
              执行
            </button>
          </div>
        </footer>
      </div>
    </el-main>

    <aside
      v-if="hasRightPanel"
      class="modern-right-panel"
      :class="{ 'is-open': shellState.rightDrawerOpen }"
      aria-label="参数与辅助面板"
    >
      <div class="rp-head">
        <span>{{ shellState.scene?.rightTitle || '参数与槽位' }}</span>
        <button
          type="button"
          class="rp-close-mobile"
          @click="toggleRightDrawer(false)"
        >
          ✕
        </button>
      </div>
      <TrainStatusPanel v-if="trainStatusData" :status="trainStatusData" />
      <div v-else-if="panelList.length === 0" class="rp-empty">
        暂无辅助参数面板数据。
      </div>
      <div v-for="panel in panelList" :key="panel.id" class="rp-card">
        <h3 v-if="panel.title">{{ panel.title }}</h3>
        <pre v-if="panel.summary" class="rp-summary">{{ panel.summary }}</pre>
      </div>
    </aside>

    <BacklogDrawer
      :open="Boolean(shellState.backlogOpen)"
      :passages="shellState.backlog || []"
      @close="closeOverlaysAndRefocus()"
    />

    <InspectModal
      :modal-id="shellState.activeModal"
      :panels="shellState.panels"
      :active-accelerators="activeAccelerators"
      :input-enabled="Boolean(inputParam.key)"
      @close="closeOverlaysAndRefocus()"
      @jump-action="onModalJump($event)"
    />
  </el-container>
</template>

<style scoped lang="scss">
.era-modern-shell.el-container {
  // 2026-12-11 由 grid 改为 flex。
  //
  // 原来用 display:grid + grid-template-columns。问题在于容器里有 9 个子元素
  // （3 个 fixed 背景层、StorySidebar、el-main、右栏 aside、BacklogDrawer…），
  // 而列只有 2~3 个。窄屏下 StorySidebar 变 position:fixed 脱离文档流，
  // 网格的**自动放置**就把 el-main 排进了原本给侧栏的那一列（296px）
  // → 内容挤在左边 1/3，右边整片空着。
  //
  // flex 没有"自动放置到第几列"的概念，脱离文档流的子元素直接不参与布局，
  // 剩下的 flex:1 自己吃满。结构上根除这一类问题。
  display: flex;
  flex-direction: row;
  // 2026-12-11 修「底部超出屏幕」：
  // 移动端 100vh 含地址栏/系统栏，100dvh 虽准但部分 WebView 不支持。
  // 现在高度由 script 里的 syncShellHeight() 通过内联 style 写入真实
  // 像素值（读 window.visualViewport.height）；下面两行只是兜底：
  // 万一 JS 还没跑或读不到，至少有个高度不至于塌成 0。
  height: 100vh;
  height: 100dvh;
  max-height: 100vh;
  max-height: 100dvh;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  position: relative;
  isolation: isolate;
  color: #ebe4de;
}

.era-modern-backdrop-base {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: radial-gradient(circle at 60% 25%, #1d1526 0%, #0b090e 74%);
  pointer-events: none;
}

.era-modern-scrim {
  position: fixed;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse at 70% 52%,
      rgba(12, 9, 16, 0.14) 0%,
      rgba(9, 7, 12, 0.58) 82%
    ),
    linear-gradient(
      180deg,
      rgba(8, 6, 11, 0.42) 0%,
      rgba(8, 6, 11, 0.16) 44%,
      rgba(8, 6, 11, 0.6) 100%
    );
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(6, 4, 9, 0.62);
  z-index: 50;
}

.modern-stage.el-main {
  position: relative;
  z-index: 5;
  // 2026-12-11 修「底部仍超出」：
  // 原来是 flex: 1 1 auto。第三个值 auto 表示"基准尺寸取内容高度"，
  // 内容比容器高时，flex 会先按内容撑大再分剩余空间 —— 结果 el-main
  // 自己就比父容器高，底部（输入栏、卡片圆角）被顶到可视区外。
  // 改成 flex: 1 1 0%：基准尺寸 0，严格由容器分配，内容再多也不撑大。
  // 配合 min-height: 0 才能真正收缩。
  flex: 1 1 0%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  // 不在这层滚动：里面还有固定的头部和底部输入栏，
  // 整页滚动会把它们卷走。滚动交给中间的内容区。
  // 2026-12-11 玩家反馈：左右留白太大，手机寸土寸金。
  // 左右 26px → 10px，顶部 16px → 8px。
  // ⚠️ 底部单独处理：之前跟着收到 6px，结果最后一行的横线/圆角
  //    紧贴屏幕底边（诊断显示「底:-1」说明根本没溢出，纯视觉太挤）。
  //    底部保持 14px + 安全区，让画框有呼吸空间。
  padding: 8px 10px calc(14px + env(safe-area-inset-bottom, 0px));
  box-sizing: border-box;
  overflow: hidden;
}

.stage-inner {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  // 2026-12-11：同 el-main，基准改 0%，严格由父容器分配高度，
  // 不再按内容撑大（否则底部输入栏被顶出可视区）。
  // 滚动交给 el-main 一层，这层不能再开 overflow（一页只应有一个滚动容器，
  // 嵌套滚动会让手势被内层吃掉）。
  flex: 1 1 0%;
  min-height: 0;
}

.era-modern-shell.mode-story .stage-inner {
  max-width: 880px;
}

.scene-head {
  display: flex;
  // 2026-12-11 修复：模板里有两个 .scene-head-row（第一行 状态栏·标题·功能键，
  // 第二行 时间·快捷键），但这里没写方向 —— flex 默认 row，两行会被摆成
  // 左右并排，看起来就是「标题在中间、按钮散成两列」。
  // 必须显式 column 才是上下两行。
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 4px;
  padding-bottom: 8px;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.28);
  flex: none;
}

.scene-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  // 2026-12-11：标题组不折行，放不下就省略号（原来是 wrap，
  // 两行头部后标题和按钮会互相挤，出现「≡ 状态栏」折成两行）
  flex: 1 1 auto;
  flex-wrap: nowrap;
  min-width: 0;
  overflow: hidden;

  h1 {
    margin: 0;
    font-family: 'Noto Serif SC', 'Source Han Serif SC', Georgia, serif;
    font-size: calc(22px * var(--era-ui-scale, 1));
    font-weight: 700;
    letter-spacing: 1.5px;
    color: #f6ead6;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.92);
    // 放不下用省略号，不要撑破头部
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 0 1 auto;
  }
}

// ⚠️ 临时诊断样式（定位完删除）
.diag-line {
  font-size: 10px;
  color: #4ade80;
  background: rgba(0, 0, 0, 0.75);
  padding: 1px 5px;
  border-radius: 3px;
  white-space: normal;
  word-break: break-all;
  flex: 1 1 100%;
  line-height: 1.25;
}

.scene-sub {
  // 2026-12-11：时间/副标题一行，放不下省略号（不折行，否则头部变高）
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #c8bdb6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 0 1 auto;
}

// ══════ 两行场景头样式（2026-12-11 移植自 2.3.13）══════
.scene-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

/* 第二行（时间 + 快捷按钮）比第一行更矮、更淡 */
.scene-head-row.is-secondary {
  gap: 10px;
}

.scene-head-row.is-primary {
  padding-bottom: 3px;
}

/* 组内永不折行；放不下就横向滚动 */
.scene-title,
.head-nav .head-btn {
  flex: none;
  white-space: nowrap;
}

.head-nav.is-primary-nav {
  max-width: 62%;
  gap: 4px;
}

.head-nav.is-secondary-nav {
  max-width: 74%;
  gap: 4px;
}

/* 极矮屏（折叠态横屏）：两行都再紧凑一档 */
@media (max-height: 460px) {
  .scene-head {
    gap: 2px;
    padding-bottom: 3px;
    margin-bottom: 4px;
  }

  .scene-head-row.is-primary {
    padding-bottom: 1px;
  }

  .scene-title h1 {
    font-size: calc(16px * var(--era-ui-scale, 1));
    letter-spacing: 0.3px;
  }

  .head-nav .head-btn {
    padding: 2px 6px;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
  }

  /* 字号组在极矮屏隐藏（占地大、用得少） */
  .font-size-group {
    display: none;
  }

  /* 折叠态：不再给正文设上限（上限本身会造成底部留白）。
     让 flex 分配 + 双方 min-height 互保就行：
     正文 min 60px、指令区 min 88px，剩下按 flex-shrink 收缩。 */
}

.head-nav {
  display: flex;
  align-items: center;
  // 2026-12-11 修复：原来是 flex-wrap: wrap + flex:none。
  // 两行头部改版后按钮变多，wrap 会把它们挤成多行、每行只有一两个，
  // 视觉上就是「按钮散成一片」。改成 nowrap + 横向滚动：
  // 一排排满，放不下就左右滑。
  flex-wrap: nowrap;
  gap: 5px;
  flex: 0 1 auto;
  justify-content: flex-end;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.head-btn {
  background: rgba(16, 13, 21, 0.8);
  border: 1px solid rgba(207, 168, 107, 0.3);
  border-radius: 3px;
  padding: 4px 10px;
  color: #e4d8ce;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    color: #fff2d6;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &.subtle {
    color: #b4a9a2;
    border-color: rgba(255, 255, 255, 0.16);
  }

  &.inspect-btn {
    border-color: rgba(207, 168, 107, 0.36);

    .acc {
      font-family: Consolas, 'Cascadia Mono', monospace;
      font-size: calc(11px * var(--era-ui-scale, 1));
      color: #cfa86b;
      margin-right: 3px;
    }

    &.is-star {
      border-color: rgba(241, 211, 153, 0.72);
      background: rgba(207, 168, 107, 0.16);
      color: #fff2d6;
    }

    .star-dot {
      margin-left: 4px;
      color: #ffe285;
    }
  }
}

.font-size-group {
  display: inline-flex;
  gap: 2px;
}

.font-btn {
  padding: 4px 7px;
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.left-toggle-btn,
.right-toggle-btn {
  display: none;
}

.passage-stage-band {
  // 2026-12-11 移植 maou.9：上游写的是 flex:1 + min-height:0，
  // min-height:0 会让它收缩到内容以下 —— 折叠屏上正文直接被压没。
  // 正确写法：吃满剩余 + min-height 60px*scale 只作兜底。
  // ⚠️ flex-basis 必须用 0%，不能用 auto：
  // auto 会让元素按内容高度撑大，列表页（能力提升选对象等）内容高时
  // 它自己就超过父容器，底部那条横线被裁在屏幕外、圆角也画不完。
  flex: 1 1 0%;
  min-height: calc(60px * var(--era-ui-scale, 1));
  max-height: none;
  overflow: hidden;
  display: flex;
  align-items: stretch;
  gap: 10px;

  &.is-clear-holding {
    opacity: 0;
    pointer-events: none;
  }
}

.modern-passage-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 4px;
}

.train-play-fx-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 3;
  overflow: hidden;
  border-radius: 4px;
}

/* TEQUIP:90 Tentacle RGBA frame overlay + gentle 6s breathing */
.play-fx-tentacle {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.72;
  transform-origin: center;
  animation: maou-tentacle-breathe 6s ease-in-out infinite;
}

@keyframes maou-tentacle-breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.68;
  }
  50% {
    transform: scale(1.028);
    opacity: 0.78;
  }
}

/* TEQUIP:57 Optical mirror effect: cold silver vignette + periodic sheen + right-side inverted reflection */
.play-fx-mirror {
  position: absolute;
  inset: 0;
  box-shadow:
    inset 0 0 44px rgba(188, 214, 240, 0.24),
    inset 0 0 12px rgba(232, 244, 255, 0.16);
}

.play-fx-mirror-reflect {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scaleX(-1);
  opacity: 0.16;
  filter: saturate(0.65) brightness(1.12);
  -webkit-mask-image: linear-gradient(
    to left,
    rgba(0, 0, 0, 0.92) 0%,
    rgba(0, 0, 0, 0.35) 26%,
    transparent 52%
  );
  mask-image: linear-gradient(
    to left,
    rgba(0, 0, 0, 0.92) 0%,
    rgba(0, 0, 0, 0.35) 26%,
    transparent 52%
  );
}

.play-fx-mirror-glint {
  position: absolute;
  inset: -20%;
  background: linear-gradient(
    118deg,
    transparent 38%,
    rgba(220, 238, 255, 0.13) 49%,
    rgba(245, 252, 255, 0.2) 51%,
    transparent 62%
  );
  transform: translateX(-65%);
  animation: maou-mirror-sweep 7.5s ease-in-out infinite;
}

@keyframes maou-mirror-sweep {
  0%,
  58% {
    transform: translateX(-65%);
    opacity: 0;
  }
  68% {
    opacity: 1;
  }
  88% {
    transform: translateX(65%);
    opacity: 0.85;
  }
  100% {
    transform: translateX(65%);
    opacity: 0;
  }
}

/* TEQUIP:53 Arcane crystal sphere recording viewport (no modern REC) */
.play-fx-crystal {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at center,
    transparent 56%,
    rgba(68, 98, 218, 0.14) 80%,
    rgba(116, 74, 224, 0.3) 100%
  );
  box-shadow:
    inset 0 0 38px rgba(102, 136, 255, 0.24),
    inset 0 0 10px rgba(180, 148, 255, 0.2);
}

.play-fx-crystal-ripple {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 68%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid rgba(154, 178, 255, 0.2);
  transform: translate(-50%, -50%) scale(0.55);
  opacity: 0;
  animation: maou-crystal-ripple 6.4s ease-out infinite;

  &.is-r2 {
    animation-delay: 3.2s;
  }
}

@keyframes maou-crystal-ripple {
  0% {
    transform: translate(-50%, -50%) scale(0.45);
    opacity: 0.34;
  }
  70% {
    opacity: 0.14;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.22);
    opacity: 0;
  }
}

.play-fx-crystal-seal {
  position: absolute;
  top: 10px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px 3px 6px;
  border-radius: 999px;
  background: rgba(20, 18, 44, 0.78);
  border: 1px solid rgba(146, 172, 255, 0.45);
  color: #c8d8ff;
  box-shadow: 0 0 14px rgba(104, 130, 255, 0.28);
}

.crystal-hexagram {
  width: 18px;
  height: 18px;
  color: #b8ceff;
  flex: none;
  animation: maou-crystal-spin 12s linear infinite;
}

@keyframes maou-crystal-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.crystal-seal-text {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  letter-spacing: 0.6px;
}

/* TEQUIP:59 Warm candlelight radial glow (no dashed border) */
.play-fx-apron {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      ellipse at 52% 92%,
      rgba(255, 198, 128, 0.16) 0%,
      rgba(240, 152, 78, 0.08) 46%,
      transparent 78%
    ),
    radial-gradient(
      ellipse at center,
      transparent 60%,
      rgba(156, 84, 34, 0.18) 100%
    );
  box-shadow: inset 0 0 36px rgba(255, 188, 112, 0.16);
}

/* Compact top-right active PLAY badges & equipped gear icon tray inside log viewport */
.train-play-hud-stack {
  position: absolute;
  top: 10px;
  right: 14px;
  z-index: 4;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 7px;
  max-width: min(286px, 44%);

  &.is-below-crystal-seal {
    top: 44px;
  }
}

.train-play-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  max-width: 100%;
}

.play-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px 5px 6px;
  border-radius: 6px;
  background: rgba(15, 12, 22, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.42);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.46);
  backdrop-filter: blur(3px);
  max-width: 100%;
}

.play-badge-icon {
  width: 36px;
  height: 36px;
  border-radius: 5px;
  object-fit: cover;
  border: 1px solid rgba(207, 168, 107, 0.34);
  background: #0d0a12;
  flex: none;
}

.train-equip-tray {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 6px;
  background: rgba(14, 11, 20, 0.78);
  border: 1px solid rgba(207, 168, 107, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(3px);
  max-width: 100%;
}

.train-equip-tray-label {
  font-size: calc(10px * var(--era-ui-scale, 1));
  letter-spacing: 0.06em;
  color: #c8b290;
  line-height: 1;
}

.train-equip-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.train-equip-tile {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 44px;
  padding: 3px;
  border-radius: 5px;
  background: rgba(24, 18, 32, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.36);
  transition: border-color 0.14s ease, transform 0.14s ease;

  &.is-potion {
    border-color: rgba(226, 136, 206, 0.54);
  }

  &.is-restraint {
    border-color: rgba(232, 162, 104, 0.52);
  }

  &:hover {
    border-color: #f3d285;
    transform: translateY(-1px);
  }
}

.train-equip-icon {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  object-fit: cover;
  display: block;
  background: #0d0a12;
}

.train-equip-name {
  width: 100%;
  font-size: 9.5px;
  line-height: 1.15;
  color: #e6d8c3;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.play-badge-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.play-badge-name {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6e7cb;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.play-badge-buff {
  font-size: calc(10px * var(--era-ui-scale, 1));
  color: #cfb999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.era-modern-shell[data-motion-level='off'] .play-fx-tentacle,
.era-modern-shell[data-motion-level='off'] .play-fx-mirror-glint,
.era-modern-shell[data-motion-level='off'] .play-fx-crystal-ripple,
.era-modern-shell[data-motion-level='off'] .crystal-hexagram,
.era-modern-shell[data-motion-level='reduced'] .play-fx-tentacle,
.era-modern-shell[data-motion-level='reduced'] .play-fx-mirror-glint {
  animation: none !important;
}

.era-modern-shell[data-motion-level='off'] .play-fx-mirror-glint {
  opacity: 0.35;
  transform: translateX(0);
}

.edge-page-btn {
  flex: none;
  width: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 5px;
  font-family: inherit;
  background: rgba(21, 17, 29, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #f1d399;
  cursor: pointer;
  transition: all 0.14s ease;

  .edge-arrow {
    font-size: calc(20px * var(--era-ui-scale, 1));
    font-weight: 700;
    line-height: 1;
  }

  .edge-acc {
    font-family: Consolas, monospace;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    color: #9e938d;
  }

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.2);
    border-color: #f1d399;
    color: #fff6e0;

    .edge-acc {
      color: #f1d399;
    }
  }

  &:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }
}

.modern-passage-scroll {
  // 2026-12-11 移植 maou.9：上游仍是 flex:1 + min-height:0，
  // 且带 contain: layout style —— 这两样都会让元素在 flex 链里
  // 退化成「按内容撑开」，表现为正文框铺不满（2.3.12 查明的真凶）。
  // flex-basis 用 0%：正文很长时不能按内容撑大，否则把父容器顶破。
  flex: 1 1 0%;
  min-height: 0;
  border-radius: 4px;
  background: linear-gradient(
    180deg,
    rgba(14, 11, 18, 0.86) 0%,
    rgba(14, 11, 18, 0.82) 100%
  );
  border: 1px solid rgba(207, 168, 107, 0.24);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.48);
  // contain: layout 会让高度计算与内容隔离，flex 链里不跟随父级高度。
  // 2.3.12 查明这是「正文框铺不满」的两个真凶之一，已移除。

  :deep(.el-scrollbar__wrap) {
    overflow-anchor: none;
  }
}

.modern-passage-card {
  // 原 16px 22px 18px。手机端左右 22px 太奢侈，收到 10px。
  padding: 10px 10px 12px;
}

.era-main-content {
  user-select: text;

  :deep(.el-divider) {
    border-top-color: rgba(207, 168, 107, 0.24);
    margin: 12px 0;
  }

  :deep(.el-divider__text) {
    background: #14101a;
    color: #cfa86b;
    padding: 0 10px;
    font-size: 0.875em;
  }

  :deep(.el-button) {
    height: auto;
    min-height: 0;
    line-height: 1.4;
    // 2026-12-11 移植 maou.9 时补齐（2.3.13 修复）：
    // Element Plus 默认 white-space:nowrap，窄屏/长中文标签时文字不换行，
    // 直接溢出到相邻按钮上 —— 玩家会看成「两个按钮叠在一起」。
    max-width: 100%;
    white-space: normal;
    word-break: break-word;

    > span {
      display: block;
      // flex 子项默认 min-width:auto，不肯收缩到内容宽度以下，必须显式 0
      min-width: 0;
      max-width: 100%;
    }
  }

  :deep(.el-button:not(.is-link)) {
    background: rgba(28, 22, 35, 0.88);
    border-color: rgba(207, 168, 107, 0.34);
    color: #ebe4de;

    &:hover:not(:disabled) {
      background: rgba(46, 35, 56, 0.96);
      border-color: #cfa86b;
      color: #fff2d6;
    }

    &.is-disabled {
      opacity: 0.45;
    }
  }

  :deep(.el-button.is-link) {
    padding: 2px 6px;
    border-radius: 3px;
    transition: background-color 0.12s;

    &:hover:not(:disabled) {
      background: rgba(207, 168, 107, 0.14);
    }
  }
}

.train-idle-cue {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.train-hint-banner {
  margin: 0;
  padding: 7px 11px;
  border-radius: 4px;
  background: rgba(255, 215, 94, 0.12);
  border: 1px solid rgba(255, 215, 94, 0.42);
  color: #ffd75e;
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.55;
}

.train-idle-sub {
  margin: 0;
  font-size: calc(13px * var(--era-ui-scale, 1));
  color: #a89d96;
}

.continue-cue {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #b4a9a2;

  &.is-paused {
    color: #f3d285;
  }
}

.cue-pause-btn {
  padding: 2px 9px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f1d399;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.22);
    border-color: #f3d285;
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.cue-arrow {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-right: 2px solid #cfa86b;
  border-bottom: 2px solid #cfa86b;
  transform: rotate(45deg);
  animation: era-cue-bob 1.2s infinite;
}

@keyframes era-cue-bob {
  50% {
    transform: translateY(3px) rotate(45deg);
  }
}

.modern-cmd-dock {
  flex: none;
  padding-top: 10px;
}

.cmd-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(12, 10, 16, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  border-radius: 4px;
  padding: 4px 10px;

  &:focus-within {
    border-color: #cfa86b;
  }
}

.cmd-sig {
  color: #cfa86b;
  font-family: Consolas, monospace;
  font-weight: 700;
  font-size: calc(15px * var(--era-ui-scale, 1));
}

.modern-cli-input {
  flex: 1;

  :deep(.el-input__wrapper) {
    background: transparent !important;
    box-shadow: none !important;
    padding: 0 4px;
  }

  :deep(.el-input__inner) {
    color: #ffffff;
    font-family: Consolas, 'EraMono SC', monospace;
    font-size: calc(15px * var(--era-ui-scale, 1));
  }
}

.cmd-submit-btn {
  background: rgba(207, 168, 107, 0.18);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f3dfc0;
  border-radius: 3px;
  padding: 5px 12px;
  cursor: pointer;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  flex: none;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.34);
    color: #fff;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.modern-right-panel {
  position: relative;
  z-index: 5;
  // flex 布局下需要显式宽度（原来由 grid 列宽 360px 提供）
  flex: 0 0 360px;
  width: 360px;
  background: linear-gradient(
    180deg,
    rgba(16, 13, 21, 0.95) 0%,
    rgba(11, 9, 15, 0.97) 100%
  );
  border-left: 1px solid rgba(207, 168, 107, 0.28);
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  overflow-y: auto;
  min-height: 0;
}

.rp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.22);
}

.rp-close-mobile {
  display: none;
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #b4a9a2;
  border-radius: 3px;
  padding: 2px 7px;
  cursor: pointer;
}

.rp-empty {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #9e938d;
  line-height: 1.5;
}

.rp-card {
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(218, 195, 152, 0.17);

  h3 {
    margin: 0 0 6px;
    font-size: calc(12.5px * var(--era-ui-scale, 1));
    color: #cfa86b;
  }
}

.rp-summary {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  white-space: pre-wrap;
  color: #d6cbc3;
}

@media (max-width: 1420px) {
  .modern-right-panel {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 360px;
    z-index: 55;
    transform: translateX(102%);
    transition: transform 0.2s ease;
    box-shadow: -16px 0 42px rgba(0, 0, 0, 0.85);

    &.is-open {
      transform: translateX(0);
    }
  }

  .right-toggle-btn,
  .rp-close-mobile {
    display: inline-block;
  }
}

// 2026-12-11 修复「左边一大片空白」：
// 原来是 1060px。实测折叠屏横屏（2131 物理像素 / dpr 2 ≈ 1066px CSS）
// **刚好跨过 1060**，于是落到上面 1420 那条规则、保留 268px 左列；
// 但抽屉此时已是 position:fixed 脱离文档流 —— 那列就空着，
// 视觉上就是左边 1/3 全黑。
// 断点必须大于「抽屉已经 fixed 但 grid 还留着列」的那段宽度，
// 取值参考：折叠屏横屏 CSS 宽约 1066px，留 200px 余量 → 1280。
// ⚠️ StorySidebar.vue 里的同名断点必须一起改，否则两者错位。
@media (max-width: 1280px) {
  .left-toggle-btn {
    display: inline-block;
  }

  .modern-stage {
    // 窄屏（手机）再收紧左右，但底部同样保留 12px 呼吸空间
    padding: 6px 8px calc(12px + env(safe-area-inset-bottom, 0px));
  }

  .passage-stage-band {
    gap: 6px;
  }

  .edge-page-btn {
    width: 38px;
  }
}

.maou-scene-ribbon {
  position: relative;
  flex: none;
  height: 2px;
  margin-bottom: -2px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(241, 211, 153, 0.92) 50%,
    transparent 100%
  );
  transform-origin: center;
  pointer-events: none;
  z-index: 6;
  animation: maou-gold-ribbon 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.expedition-stage-banner {
  position: relative;
  flex: none;
  overflow: hidden;
  min-height: 62px;
  margin-bottom: 8px;
  padding: 12px 16px;
  border-radius: 6px;
  border: 1px solid rgba(207, 168, 107, 0.36);
  border-left: 3px solid #cfa86b;
  background: rgba(16, 13, 22, 0.9);
  display: flex;
  align-items: center;
}

.expedition-banner-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 42%;
  opacity: 0.52;
  pointer-events: none;
}

.expedition-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(13, 10, 18, 0.92) 0%,
    rgba(16, 12, 22, 0.62) 60%,
    rgba(13, 10, 18, 0.85) 100%
  );
  pointer-events: none;
  z-index: 1;
}

.expedition-banner-meta {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.exp-stage-tag {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.18);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f1d399;
}

.exp-stage-title {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}
</style>

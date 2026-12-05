<script setup>
/**
 * @file 触屏提示层（安卓替代「鼠标悬停看 title」）。
 *
 * Win 端所有按钮的补充说明都写在 HTML 的 `title` 属性里，鼠标悬停即可看到。
 * 安卓 WebView 不会因为长按/Tap 而显示原生 title，于是这些说明在手机上完全丢失
 * （最典型的是地下城情报页的陷阱说明、商店商品说明）。
 *
 * 本组件提供两条通道：
 *   1. 指令式：`showTip(text, anchorEl)`，由父组件在长按时调用；
 *   2. 全局兜底：`installGlobalTip()` 在 ModernShell 挂载时注册一次，
 *      对任何带 `title` 的元素做「长按 450ms 弹出」，并把 title 挪到 data 属性，
 *      避免安卓上偶尔冒出的原生小黑条。
 *
 * 触屏手势约定：长按 450ms → 弹出说明；轻点空白 / 再点提示框 → 关闭。
 */
import { onBeforeUnmount, ref } from 'vue';

const visible = ref(false);
const text = ref('');
const posX = ref(0);
const posY = ref(0);

const HOLD_MS = 450;
const MAX_W = 360;

let holdTimer = null;
let pressEl = null;
let startX = 0;
let startY = 0;

function clearHold() {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
  pressEl = null;
}

function clampAndShow(rawText, x, y) {
  const content = String(rawText || '').trim();
  if (!content) return;
  text.value = content;
  posX.value = x;
  posY.value = y;
  visible.value = true;
}

/** 按视口把提示框挪进可见范围（尺寸未知时先按最大宽度估） */
function place(x, y) {
  const vw = window.innerWidth || 360;
  const vh = window.innerHeight || 640;
  const halfW = Math.min(MAX_W, vw - 24) / 2;
  const left = Math.max(halfW + 12, Math.min(vw - halfW - 12, x));
  const estH = Math.min(220, 60 + text.value.length * 2.2);
  const top = y + 12 + estH > vh ? Math.max(12, y - estH - 12) : y + 12;
  return { left, top };
}

/** 供父组件直接调用 */
function showTip(rawText, anchorEl) {
  if (!rawText) return;
  const rect = anchorEl?.getBoundingClientRect?.();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.bottom : window.innerHeight / 2;
  clampAndShow(rawText, x, y);
}

function hideTip() {
  visible.value = false;
  text.value = '';
}

/* ---------------- 全局兜底：任何带 title 的元素 ---------------- */

function readTipText(el) {
  if (!el) return '';
  return (
    el.getAttribute('data-tip') ||
    el.getAttribute('title') ||
    el.querySelector?.('[title]')?.getAttribute('title') ||
    ''
  );
}

/**
 * 把 title 收进 data-tip：安卓上原生 title 偶尔会以小黑条形式闪现，
 * 且它永远读不到「长按」语义，留着只会碍事。
 */
function harvestTitles(root = document) {
  root.querySelectorAll?.('[title]').forEach((el) => {
    const t = el.getAttribute('title');
    if (t && !el.getAttribute('data-tip')) {
      el.setAttribute('data-tip', t);
    }
    el.removeAttribute('title');
  });
}

function onTouchStart(e) {
  const el = e.target?.closest?.('[data-tip], [title]');
  if (!el) return;
  // 正文阅读区自带「长按连续快进」（ModernShell 的 onPassageTouchStart），
  // 那里不弹说明，避免两个手势抢同一个动作。
  if (el.closest?.('.modern-passage-scroll')) return;
  const tip = readTipText(el);
  if (!tip) return;
  pressEl = el;
  const t = e.touches?.[0] || e;
  startX = t.clientX ?? 0;
  startY = t.clientY ?? 0;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    clampAndShow(tip, startX, startY);
  }, HOLD_MS);
}

function onTouchMove(e) {
  if (!pressEl) return;
  const t = e.touches?.[0];
  if (!t) return;
  if (Math.abs((t.clientX ?? 0) - startX) > 12 || Math.abs((t.clientY ?? 0) - startY) > 12) {
    clearHold();
  }
}

function onTouchEnd() {
  clearHold();
}

function onDocClick() {
  if (visible.value) hideTip();
}

let observer = null;
let installed = false;
function installGlobalTip() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  harvestTitles(document);
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
  document.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });
  document.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true });
  document.addEventListener('click', onDocClick, true);

  // 双栏外壳大量内容按需渲染，用 MutationObserver 持续收编新出现的 title
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => harvestTitles(document));
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

function uninstallGlobalTip() {
  if (!installed) return;
  installed = false;
  document.removeEventListener('touchstart', onTouchStart, true);
  document.removeEventListener('touchmove', onTouchMove, true);
  document.removeEventListener('touchend', onTouchEnd, true);
  document.removeEventListener('touchcancel', onTouchEnd, true);
  document.removeEventListener('click', onDocClick, true);
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  clearHold();
}

onBeforeUnmount(uninstallGlobalTip);

defineExpose({ showTip, hideTip, installGlobalTip });
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="era-tip-layer"
      :style="{ left: `${place(posX, posY).left}px`, top: `${place(posX, posY).top}px` }"
      role="tooltip"
      @click.stop="hideTip"
      @touchstart.stop
    >
      {{ text }}
    </div>
  </Teleport>
</template>

<style>
.era-tip-layer {
  position: fixed;
  z-index: 4000;
  max-width: min(360px, calc(100vw - 24px));
  transform: translateX(-50%);
  padding: 8px 12px;
  border: 1px solid #6b5330;
  border-radius: 6px;
  background: rgba(18, 14, 10, 0.97);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.62);
  color: #f2e2c2;
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  pointer-events: auto;
}
</style>

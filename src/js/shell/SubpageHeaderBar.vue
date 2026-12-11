<script setup>
import { computed, ref } from 'vue';

import {
  getRealmBannerKey,
  getSubpageBanner,
  resolveGameAssetUrl,
  SHELL_BANNERS,
} from '@/js/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  header: { type: Object, required: true },
  activeAccelerators: { type: Array, default: null },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const brokenAssets = ref(new Set());
function markBroken(url) {
  if (!url) return;
  const next = new Set(brokenAssets.value);
  next.add(url);
  brokenAssets.value = next;
}
function getSafeUrl(path) {
  const url = resolveGameAssetUrl(path);
  return url && !brokenAssets.value.has(url) ? url : '';
}

const activeAcceleratorSet = computed(() =>
  Array.isArray(props.activeAccelerators)
    ? new Set(props.activeAccelerators.map((x) => String(x)))
    : null,
);

const quickActions = computed(() => {
  const list = props.header?.quickActions || [];
  if (!activeAcceleratorSet.value) {
    return list;
  }
  return list.filter((act) => activeAcceleratorSet.value.has(String(act.acc)));
});
const invasionRegions = computed(() =>
  props.header?.kind === 'invasion' ? props.header?.regions || [] : [],
);
const customBannerUrl = computed(() =>
  getSafeUrl(props.header?.bannerImage || ''),
);
const bannerCrestUrl = computed(() =>
  getSafeUrl(props.header?.bannerCrest || ''),
);
const crestCards = computed(() =>
  Array.isArray(props.header?.crestCards) ? props.header.crestCards : [],
);
const troopCards = computed(() =>
  Array.isArray(props.header?.troopCards) ? props.header.troopCards : [],
);
const campaignGallery = computed(() =>
  Array.isArray(props.header?.campaignGallery)
    ? props.header.campaignGallery
    : [],
);
const activeRealmBanner = computed(() =>
  !customBannerUrl.value && props.header?.kind === 'invasion'
    ? getRealmBannerKey(invasionRegions.value)
    : '',
);
const activeGenericBanner = computed(() =>
  !customBannerUrl.value && props.header?.kind === 'generic'
    ? getSubpageBanner(props.header?.subpage)
    : '',
);

function canTriggerAcc(acc) {
  if (!props.inputEnabled) return false;
  if (!activeAcceleratorSet.value) return true;
  return activeAcceleratorSet.value.has(String(acc));
}
const REALM_BANNER_LAYERS = [
  { key: 'realm_human', src: SHELL_BANNERS.realm_human },
  { key: 'realm_elf', src: SHELL_BANNERS.realm_elf },
  { key: 'realm_dragon', src: SHELL_BANNERS.realm_dragon },
  { key: 'realm_heaven', src: SHELL_BANNERS.realm_heaven },
  { key: 'realm_palace', src: SHELL_BANNERS.realm_palace },
];

const metaChips = computed(() => {
  const h = props.header || {};
  const chips = [];
  if (h.kind === 'shop') {
    if (h.gold) chips.push(`金币：${h.gold}`);
    chips.push(`技巧 Lv.${h.techLv || 0}`);
    if (h.unlockProgress) chips.push(h.unlockProgress);
  } else if (h.kind === 'ablup') {
    chips.push(`对象：${h.name || ''}`);
    chips.push(`Lv.${h.lv || 0}`);
    if (h.mark3 > 0) chips.push(`反抗刻印 Lv.${h.mark3}`);
  } else if (h.kind === 'wardrobe') {
    chips.push(`攻 ${h.atk || 0} / 防 ${h.def || 0}`);
    if (h.clothText) chips.push(`姿态：${h.clothText}`);
    chips.push(`时装 ${h.unlockedMain || 0} / 配饰 ${h.unlockedSpecial || 0}`);
  } else if (h.kind === 'save' || h.kind === 'load') {
    chips.push(`第 ${h.page || 1}/${h.totalPages || 5} 页`);
    chips.push(`本页已存 ${h.occupiedCount || 0} 槽`);
    if (h.hasAutosave) chips.push('含自动档 [99]');
  } else if (h.kind === 'generic' && Array.isArray(h.chips)) {
    for (const c of h.chips) {
      if (c) chips.push(String(c));
    }
  } else if (h.kind === 'invasion') {
    if (h.lvCapText) chips.push(h.lvCapText);
    if (h.monsterCount !== undefined && h.monsterCount !== null) {
      chips.push(`兵力 ${h.monsterCount} 只`);
    }
  }
  return chips;
});

function onActionClick(act) {
  if (!props.inputEnabled || act.disabled) {
    return;
  }
  emit('trigger-action', Number(act.acc));
}
</script>

<template>
  <div
    class="subpage-header-stack"
    :data-realm-banner="activeRealmBanner || undefined"
    @click.stop
  >
    <section
      data-subpage-header
      class="subpage-header-bar"
      :class="{
        'has-realm-banner': Boolean(
          customBannerUrl || activeRealmBanner || activeGenericBanner,
        ),
      }"
      :data-realm-banner="activeRealmBanner || undefined"
    >
      <div
        v-if="customBannerUrl"
        class="sp-realm-bg"
        data-custom-game-banner
        aria-hidden="true"
      >
        <img
          :src="customBannerUrl"
          alt=""
          class="maou-banner-layer is-visible"
          @error="markBroken(customBannerUrl)"
        />
        <div class="sp-realm-scrim" />
      </div>
      <div v-else-if="activeRealmBanner" class="sp-realm-bg" aria-hidden="true">
        <img
          v-for="layer in REALM_BANNER_LAYERS"
          :key="layer.key"
          :src="layer.src"
          alt=""
          class="maou-banner-layer"
          :class="{ 'is-visible': activeRealmBanner === layer.key }"
        />
        <div class="sp-realm-scrim" />
      </div>
      <div
        v-else-if="activeGenericBanner"
        class="sp-realm-bg"
        data-generic-banner
        aria-hidden="true"
      >
        <img
          :src="activeGenericBanner"
          alt=""
          class="maou-banner-layer is-visible"
        />
        <div class="sp-realm-scrim" />
      </div>
      <div class="sp-left-col">
        <div class="sp-left-inner">
          <img
            v-if="bannerCrestUrl"
            :src="bannerCrestUrl"
            alt=""
            data-banner-crest
            class="sp-banner-crest"
            @error="markBroken(bannerCrestUrl)"
          />
          <div class="sp-left-meta">
            <div v-if="metaChips.length > 0" class="sp-meta-row">
              <span v-for="chip in metaChips" :key="chip" class="sp-chip">
                {{ chip }}
              </span>
            </div>
            <div v-if="invasionRegions.length > 0" class="sp-regions-row">
              <span
                v-for="reg in invasionRegions"
                :key="reg.label"
                class="sp-region-pill"
                :class="{ 'is-done': reg.pct >= 100 }"
                data-tooltip-only="true"
                :title="`${reg.label}：${reg.cur}/${reg.max}`"
              >
                <span class="reg-name">{{ reg.label }}</span>
                <span class="reg-pct">{{ reg.pct }}%</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <div v-if="quickActions.length > 0" class="sp-actions-row">
        <button
          v-for="act in quickActions"
          :key="`sp-act-${act.acc}`"
          type="button"
          class="sp-action-btn maou-sheen-btn"
          :class="{
            'is-primary': act.accent === 'primary',
            'is-exit': Boolean(act.isExit),
          }"
          :disabled="!inputEnabled || Boolean(act.disabled)"
          @click="onActionClick(act)"
        >
          <span class="acc">[{{ act.acc }}]</span>
          <span>{{ act.label }}</span>
        </button>
      </div>
    </section>

    <div v-if="crestCards.length > 0" class="sp-crest-cards" data-crest-cards>
      <button
        v-for="card in crestCards"
        :key="`crest-${card.acc}`"
        type="button"
        class="sp-crest-card maou-sheen-btn"
        :disabled="!canTriggerAcc(card.acc)"
        @click="onActionClick({ acc: card.acc })"
      >
        <img
          v-if="getSafeUrl(card.image)"
          :src="getSafeUrl(card.image)"
          :alt="card.title"
          class="sp-crest-img"
          @error="markBroken(getSafeUrl(card.image))"
        />
        <div class="sp-crest-copy">
          <div class="sp-crest-title">
            <span class="acc">[{{ card.acc }}]</span>{{ card.title }}
          </div>
          <div v-if="card.subtitle" class="sp-crest-sub">
            {{ card.subtitle }}
          </div>
        </div>
      </button>
    </div>

    <div v-if="troopCards.length > 0" class="sp-troop-strip" data-troop-cards>
      <div class="sp-strip-label">实兵兵营种族库存（祭品兵种）</div>
      <div class="sp-troop-scroll">
        <div
          v-for="race in troopCards"
          :key="`tr-race-${race.id}`"
          class="sp-troop-card"
          :class="{ 'is-empty': !(race.count > 0) }"
          :title="`${race.name}：库存 ${race.count || 0} 只`"
        >
          <img
            v-if="getSafeUrl(race.image)"
            :src="getSafeUrl(race.image)"
            :alt="race.name"
            class="sp-troop-img"
            @error="markBroken(getSafeUrl(race.image))"
          />
          <div class="sp-troop-meta">
            <span class="sp-troop-name">{{ race.name }}</span>
            <span class="sp-troop-cnt">×{{ race.count || 0 }}</span>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="campaignGallery.length > 0"
      class="sp-campaign-strip"
      data-campaign-gallery
    >
      <div class="sp-strip-label">异界十位面远征总览</div>
      <div class="sp-campaign-scroll">
        <button
          v-for="camp in campaignGallery"
          :key="`camp-gal-${camp.stage}`"
          type="button"
          class="sp-camp-card maou-sheen-btn"
          :class="{
            'is-cleared': Boolean(camp.cleared),
            'is-locked': !camp.unlocked,
          }"
          :disabled="!camp.unlocked || !canTriggerAcc(camp.acc)"
          :title="`第 ${camp.stage} 图 ${camp.name}（推荐 Lv.${camp.recLv}）`"
          @click="onActionClick({ acc: camp.acc, disabled: !camp.unlocked })"
        >
          <img
            v-if="getSafeUrl(camp.image)"
            :src="getSafeUrl(camp.image)"
            :alt="camp.name"
            class="sp-camp-img"
            @error="markBroken(getSafeUrl(camp.image))"
          />
          <div class="sp-camp-scrim" />
          <div class="sp-camp-info">
            <span class="sp-camp-stage">
              [{{ camp.stage }}] Lv.{{ camp.recLv }}
            </span>
            <span class="sp-camp-name">{{ camp.name }}</span>
          </div>
          <span v-if="camp.cleared" class="sp-camp-badge is-cleared">已破</span>
          <span v-else-if="!camp.unlocked" class="sp-camp-badge is-locked">封印</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.subpage-header-bar {
  flex: none;
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.28);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.sp-left-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.sp-meta-row,
.sp-regions-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.sp-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.12);
  border: 1px solid rgba(207, 168, 107, 0.3);
  color: #f1d399;
}

.sp-region-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(100, 149, 237, 0.12);
  border: 1px solid rgba(100, 149, 237, 0.36);
  color: #cfe0ff;

  &.is-done {
    background: rgba(78, 201, 139, 0.14);
    border-color: rgba(78, 201, 139, 0.45);
    color: #b4f5d2;
  }
}

.reg-pct {
  font-family: Consolas, monospace;
  font-weight: 700;
}

.sp-actions-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.sp-action-btn {
  padding: 3px 9px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.12s;

  &.is-primary {
    border-color: rgba(124, 252, 0, 0.52);
    background: rgba(28, 46, 26, 0.84);
    color: #d4ffa8;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.48);
    background: rgba(58, 22, 30, 0.8);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.2);
    color: #fff6e6;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 3px;
}

.subpage-header-bar.has-realm-banner {
  position: relative;
  overflow: hidden;
  min-height: 76px;
}

.sp-realm-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.sp-realm-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(14, 11, 20, 0.9) 0%,
    rgba(16, 12, 22, 0.72) 55%,
    rgba(14, 11, 20, 0.88) 100%
  );
  z-index: 1;
}

.sp-left-col,
.sp-actions-row {
  position: relative;
  z-index: 2;
}

.subpage-header-stack {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 8px;

  .subpage-header-bar {
    margin-bottom: 0;
  }
}

.sp-left-inner {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.sp-left-meta {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.sp-banner-crest {
  width: 44px;
  height: 44px;
  border-radius: 6px;
  object-fit: cover;
  flex: none;
  border: 1px solid rgba(207, 168, 107, 0.48);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.sp-crest-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.sp-crest-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgba(20, 16, 28, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #f3e8d6;
  font-family: inherit;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #f1d399;
    background: rgba(34, 26, 46, 0.94);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.sp-crest-img {
  width: 52px;
  height: 52px;
  border-radius: 5px;
  object-fit: cover;
  flex: none;
  border: 1px solid rgba(207, 168, 107, 0.42);
}

.sp-crest-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.sp-crest-title {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f7e6c4;
}

.sp-crest-sub {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.sp-troop-strip,
.sp-campaign-strip {
  padding: 6px 10px 8px;
  border-radius: 5px;
  background: rgba(16, 13, 22, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.24);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sp-strip-label {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #cfa86b;
  letter-spacing: 0.4px;
}

.sp-troop-scroll,
.sp-campaign-scroll {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.sp-troop-card {
  flex: none;
  width: 96px;
  border-radius: 5px;
  overflow: hidden;
  background: rgba(26, 21, 34, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.3);
  display: flex;
  flex-direction: column;

  &.is-empty {
    opacity: 0.52;
    border-color: rgba(255, 255, 255, 0.12);
  }
}

.sp-troop-img {
  width: 100%;
  height: 54px;
  object-fit: cover;
  display: block;
}

.sp-troop-meta {
  padding: 3px 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 10.5px;
}

.sp-troop-name {
  color: #e6dcd2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sp-troop-cnt {
  font-family: Consolas, monospace;
  font-weight: 700;
  color: #f1d399;
  flex: none;
}

.sp-camp-card {
  position: relative;
  flex: none;
  width: 138px;
  height: 68px;
  padding: 0;
  border-radius: 5px;
  overflow: hidden;
  background: #14101c;
  border: 1px solid rgba(207, 168, 107, 0.36);
  text-align: left;
  font-family: inherit;
  cursor: pointer;

  &.is-cleared {
    border-color: rgba(116, 224, 152, 0.65);
  }

  &.is-locked {
    opacity: 0.5;
    filter: grayscale(0.55);
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: #f3d285;
  }
}

.sp-camp-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.sp-camp-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 8, 16, 0.22) 0%,
    rgba(10, 8, 16, 0.88) 100%
  );
}

.sp-camp-info {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 5px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  z-index: 2;
}

.sp-camp-stage {
  font-family: Consolas, monospace;
  font-size: 10px;
  color: #f1d399;
}

.sp-camp-name {
  font-size: 11px;
  font-weight: 700;
  color: #f7eee0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sp-camp-badge {
  position: absolute;
  top: 4px;
  right: 5px;
  z-index: 2;
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;

  &.is-cleared {
    background: rgba(34, 96, 56, 0.85);
    color: #bdf7cf;
  }

  &.is-locked {
    background: rgba(20, 18, 26, 0.85);
    color: #b4a9a2;
  }
}
</style>

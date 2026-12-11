// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import InspectModal from '@/js/shell/InspectModal.vue';
import ModernShell from '@/js/shell/ModernShell.vue';
import ShopStage from '@/js/shell/ShopStage.vue';
import SubpageHeaderBar from '@/js/shell/SubpageHeaderBar.vue';
import TrainCommandDock from '@/js/shell/TrainCommandDock.vue';
import TrainStatusPanel from '@/js/shell/TrainStatusPanel.vue';
import WardrobeStage from '@/js/shell/WardrobeStage.vue';
import {
  getCampaignGameBannerUrl,
  resolveGameAssetUrl,
} from '@/js/shell/shell-assets';

describe('Maou Redux Visual Pack v1.0 frontend wiring', () => {
  it('resolveGameAssetUrl safely normalizes game/res paths and rejects traversal', () => {
    expect(resolveGameAssetUrl('game/res/icons/item_16_mirror.png')).toBe(
      'eeip://__game__/res/icons/item_16_mirror.png',
    );
    expect(resolveGameAssetUrl('res/clothes/cloth_maid.jpg')).toBe(
      'eeip://__game__/res/clothes/cloth_maid.jpg',
    );
    expect(resolveGameAssetUrl('game/res/../secret.txt')).toBe('');
    expect(resolveGameAssetUrl('')).toBe('');
    expect(getCampaignGameBannerUrl(1)).toBe(
      'eeip://__game__/res/campaign/campaign_01_crimson_woods.jpg',
    );
  });

  it('anchors 4 non-room PLAY effects & badges inside .modern-passage-wrap and keeps TrainCommandDock buttons pure text', () => {
    const shellState = {
      scene: { mode: 'train', title: '调教室 / 莉莉' },
      sidebar: { world: { dateLabel: '第1年 1月1日', periodLabel: '上午' } },
      panels: {
        'train-status': {
          id: 'train-status',
          data: {
            header: {
              targetCid: 1,
              targetCallname: '莉莉',
              clothText: '女仆装的姿态',
              playerName: '魔王',
            },
            activePlays: [
              {
                id: 57,
                key: 'mirror',
                name: '羞耻（大镜子）PLAY',
                buff: '露出 / 耻情上升',
                icon: 'game/res/icons/item_16_mirror.png',
              },
              {
                id: 90,
                key: 'tentacle',
                name: '触手调教中',
                buff: '深渊触须侵蚀',
                icon: 'game/res/icons/item_90_tentacle.png',
                overlay: 'game/res/overlay/overlay_tentacle.png',
              },
              {
                id: 53,
                key: 'crystal',
                name: '魔导水晶映录中',
                buff: '露出×1.5 · 屈从×1.5',
                icon: 'game/res/icons/item_6_crystal_orb.png',
              },
              {
                id: 59,
                key: 'apron',
                name: '新妻 PLAY 中',
                buff: '爱情经验+2',
                icon: 'game/res/icons/item_19_apron.png',
              },
            ],
            activeEquips: [
              {
                id: 43,
                key: 'blindfold',
                name: '眼罩',
                kind: 'restraint',
                icon: 'game/res/icons/item_5_blindfold.png',
              },
              {
                id: 21,
                key: 'aphrodisiac',
                name: '媚药生效中',
                kind: 'potion',
                icon: 'game/res/icons/item_26_aphrodisiac.png',
              },
            ],
            physicalPalam: [],
            mentalPalam: [],
          },
        },
      },
      choices: {
        train: {
          commands: [
            { acc: 0, comId: 0, label: '爱抚', category: 'caress' },
            { acc: 1, comId: 1, label: '舔阴', category: 'caress' },
          ],
          recentItems: [],
          filters: [],
          subMenus: [],
        },
      },
      prefs: { passageFontSize: 17, lineHeight: 1.75, motionLevel: 'full' },
      backlog: [],
    };

    const wrapper = mount(ModernShell, {
      props: {
        shellState,
        lines: [],
        inputParam: { key: 'k1', any: false },
        getLineKeyRoot: (_, i) => i,
        getParagraphStyle: () => ({}),
      },
      global: {
        stubs: {
          'el-container': { template: '<div class="era-modern-shell"><slot /></div>' },
          'el-main': { template: '<main><slot /></main>' },
          'el-scrollbar': { template: '<div><slot /></div>' },
          'el-row': { template: '<div><slot /></div>' },
          'el-col': { template: '<div><slot /></div>' },
          'el-input': { template: '<input />' },
          StorySidebar: true,
          BacklogDrawer: true,
          InspectModal: true,
          TrainStatusPanel: true,
        },
      },
    });

    const passageWrap = wrapper.find('.modern-passage-wrap');
    expect(passageWrap.find('[data-play-fx="mirror"]').exists()).toBe(true);
    expect(passageWrap.find('[data-play-fx="tentacle"]').exists()).toBe(true);
    expect(passageWrap.find('[data-play-fx="crystal"]').exists()).toBe(true);
    expect(passageWrap.find('[data-play-fx="apron"]').exists()).toBe(true);
    expect(passageWrap.text()).toContain('魔导水晶映录中');
    expect(passageWrap.text()).not.toContain('REC');

    const badges = passageWrap.findAll('.play-badge-pill');
    expect(badges).toHaveLength(4);

    const equipTiles = passageWrap.findAll('[data-train-equip-tray] .train-equip-tile');
    expect(equipTiles).toHaveLength(2);

    // Command dock 4-column buttons MUST remain pure text (zero icons inside .dock-cmd-grid)
    const cmdGrid = wrapper.find('.dock-cmd-grid');
    expect(cmdGrid.exists()).toBe(true);
    expect(cmdGrid.findAll('img')).toHaveLength(0);

    wrapper.unmount();
  });

  it('TrainStatusPanel keeps compact 1-line clothing capsule and opens flat-lay garment card popover on hover', async () => {
    const wrapper = mount(TrainStatusPanel, {
      props: {
        status: {
          header: {
            targetCid: 1,
            targetCallname: '玛奥',
            clothText: '女仆装的姿态',
            playerName: '魔王',
          },
          clothVisual: {
            summaryText: '女仆装的姿态',
            mainName: '女仆装',
            specialName: '',
            categoryKey: 'cloth_maid',
            cardImage: 'game/res/clothes/cloth_maid.jpg',
            isNaked: false,
            slots: [
              { key: 'outer', label: '上装', short: '上', itemName: '女仆装', wearing: true, statusTag: '穿着', tags: [] },
              { key: 'lower', label: '下装', short: '下', itemName: '女仆装·裙', wearing: true, statusTag: '掀起', tags: ['掀起'] },
              { key: 'bra', label: '内衣', short: '内', itemName: '胸罩', wearing: true, statusTag: '穿着', tags: [] },
              { key: 'panty', label: '内裤', short: '裤', itemName: '内裤', wearing: true, statusTag: '湿的', tags: ['湿的'] },
              { key: 'special', label: '配饰', short: '饰', itemName: '', wearing: false, statusTag: '未穿', tags: [] },
            ],
          },
          physicalPalam: [],
          mentalPalam: [],
        },
      },
      global: {
        stubs: { Teleport: true },
      },
    });

    const capsule = wrapper.find('[data-cloth-capsule]');
    expect(capsule.exists()).toBe(true);
    // No inline large garment card image inside the right sidebar itself
    expect(wrapper.find('.ts-header-card img').exists()).toBe(false);

    await capsule.trigger('mouseenter');
    const pop = wrapper.find('[data-cloth-hover-popover]');
    expect(pop.exists()).toBe(true);
    expect(pop.find('img').attributes('src')).toBe(
      'eeip://__game__/res/clothes/cloth_maid.jpg',
    );
    expect(pop.text()).toContain('掀起');
    expect(pop.text()).toContain('湿的');

    await capsule.trigger('mouseleave');
    expect(wrapper.find('[data-cloth-hover-popover]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('WardrobeStage renders flat-lay garment card and gracefully hides on error', async () => {
    const wrapper = mount(WardrobeStage, {
      props: {
        wardrobe: {
          name: '莉莉',
          lv: 12,
          atk: 45,
          def: 38,
          clothText: '圣女服的姿态',
          mainGarb: '圣女服',
          clothVisual: {
            mainName: '圣女服',
            cardImage: 'game/res/clothes/cloth_priest.jpg',
            isNaked: false,
            slots: [
              { key: 'outer', label: '上装', wearing: true, statusTag: '穿着', tags: [] },
            ],
          },
        },
        inputEnabled: true,
      },
    });

    const img = wrapper.find('[data-wardrobe-cloth-card] img');
    expect(img.exists()).toBe(true);
    expect(img.attributes('src')).toBe(
      'eeip://__game__/res/clothes/cloth_priest.jpg',
    );
    await img.trigger('error');
    expect(wrapper.find('[data-wardrobe-cloth-card]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('ShopStage renders siege 16:9 cards & normal item icons with graceful degradation', async () => {
    const wrapper = mount(ShopStage, {
      props: {
        shop: {
          shopMode: 'siege',
          gold: '50,000 G',
          tabs: [],
          ownedSummary: [
            { id: 92, label: '破城冲车 (1/3)', cardImage: 'game/res/siege/siege_92_ram.jpg' },
          ],
          sections: [
            {
              title: '攻城器械与工程学',
              items: [
                {
                  acc: 92,
                  id: 92,
                  name: '破城冲车',
                  priceText: '15000 G',
                  affordable: true,
                  cardImage: 'game/res/siege/siege_92_ram.jpg',
                },
                {
                  acc: 57,
                  id: 57,
                  name: '【工程知识】',
                  priceText: '100000 G',
                  affordable: false,
                  icon: 'game/res/icons/item_grimoire.png',
                },
              ],
            },
          ],
        },
        inputEnabled: true,
      },
    });

    const siegeArt = wrapper.find('[data-shop-card-art] img');
    expect(siegeArt.exists()).toBe(true);
    expect(siegeArt.attributes('src')).toBe(
      'eeip://__game__/res/siege/siege_92_ram.jpg',
    );
    const iconImg = wrapper.find('.item-thumb-icon');
    expect(iconImg.exists()).toBe(true);
    expect(iconImg.attributes('src')).toBe(
      'eeip://__game__/res/icons/item_grimoire.png',
    );
    await siegeArt.trigger('error');
    expect(wrapper.find('[data-shop-card-art]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('InspectModal renders dungeon real-troop monster race cards & SubpageHeaderBar renders campaign gallery and crests', async () => {
    const modal = mount(InspectModal, {
      props: {
        modalId: 'dungeon-dossier',
        panels: {
          'dungeon-dossier': {
            title: '地下城卷宗',
            data: {
              legionCrest: 'game/res/monsters/crest_demon_legion.jpg',
              overview: { mazeLv: 5, floors: [] },
              troopRaces: [
                {
                  id: 201,
                  key: 'slime',
                  name: '史莱姆族群',
                  image: 'game/res/monsters/monster_201_slime.jpg',
                  count: 42,
                  activeTroops: [{ id: 102, name: '黏液怪', count: 42 }],
                },
              ],
              traps: [],
              daily: { prestige: 50 },
            },
          },
        },
        inputEnabled: true,
      },
    });

    const troopsTab = modal
      .findAll('[role="tab"]')
      .find((t) => t.text() === '实兵兵营');
    expect(troopsTab).toBeTruthy();
    await troopsTab.trigger('click');
    expect(modal.find('[data-dossier-troops] img').attributes('src')).toBe(
      'eeip://__game__/res/monsters/monster_201_slime.jpg',
    );
    modal.unmount();

    const header = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'generic',
          subpage: 'expedition',
          bannerImage: 'game/res/campaign/campaign_00_demon_muster.jpg',
          crestCards: [
            {
              acc: 1,
              title: '魔物军团祭坛',
              image: 'game/res/monsters/crest_demon_legion.jpg',
            },
            {
              acc: 2,
              title: '异界勇者名册',
              image: 'game/res/monsters/crest_hero_roster.jpg',
            },
          ],
          campaignGallery: [
            {
              stage: 1,
              acc: 1,
              name: '赤森谜路',
              recLv: 50,
              unlocked: true,
              cleared: false,
              image: 'game/res/campaign/campaign_01_crimson_woods.jpg',
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(header.find('[data-custom-game-banner] img').attributes('src')).toBe(
      'eeip://__game__/res/campaign/campaign_00_demon_muster.jpg',
    );
    expect(header.findAll('[data-crest-cards] .sp-crest-card')).toHaveLength(2);
    expect(header.findAll('[data-campaign-gallery] .sp-camp-card')).toHaveLength(1);
    header.unmount();

    // Standalone TrainCommandDock pure-text verification
    const dock = mount(TrainCommandDock, {
      props: {
        train: {
          commands: [
            { acc: 0, comId: 0, label: '爱抚', category: 'caress' },
            { acc: 10, comId: 10, label: '振动杖', category: 'tool' },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(dock.findAll('.dock-cmd-grid img')).toHaveLength(0);
    dock.unmount();
  });
});

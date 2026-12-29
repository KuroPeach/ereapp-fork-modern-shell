# ere.app 双栏改版 2.3.16 (maou.13)

_2026/12/29_

对应客户端版引擎 [EraElectron v5.0.0-maou.13](https://github.com/Lizabove/era-electron-maou-fork/releases/tag/v5.0.0-maou.13)
（官方 ere.app 2.2.0 的安卓外壳 + modern 双栏壳）。

## Fixed

* 修复过期 `subpage-header` 快捷操作条在输入界面残留：面板记录生成时的 `__valCount`，与当前 `buttonValCount` 不一致时会忽略旧快捷操作
* 快捷操作剥离改为语义标签匹配（`doesPromotedActionMatchButton`），不再按 acc 号误剥同号但无关的按钮（修复侵略随军水晶录像提示里 `[1]` 按钮消失）

## 同步上游

* `era-electron-maou-fork` v5.0.0-maou.13（UI 修复）；maou.10/11 的 PC 端热更新与检查更新改动、以及上游自身的自动更新机制安卓用不上，未同步

# ere.app 双栏改版 2.3.15 (maou.12)

_2026/12/16_

对应客户端版引擎 [EraElectron v5.0.0-maou.12](https://github.com/Lizabove/era-electron-maou-fork/releases/tag/v5.0.0-maou.12)
（官方 ere.app 2.2.0 的安卓外壳 + modern 双栏壳）。

## Added

* 角色档案第 6 页「专属剧情」：新增 `PersonalRoutePanel.vue`，显示爱慕/淫乱/extra 三线阶段进度、
  条件清单、当前人物数值与一次性提醒（`[29]` 确认已读）；`[115]` 可直达该页
* 结局图鉴新增「远征首领结局」筛选

## Changed

* 档案页页码显示改为 `第 X/{{pageLabels.length}} 页`（角色有专属剧情时 6 页）

## 同步上游

* `era-electron-maou-fork` v5.0.0-maou.12（UI）；maou.10/11 只动 PC 端热更与引擎检查，安卓不需要

# ere.app v2.2.0 (seven)
_2026/12/01_

对应客户端版引擎 [EraElectron v5.2.0 (orb)](https://gitgud.io/umaera/engine/era-electron/-/releases/5.2.0)

## Added

* 差分图新增可点击热区，点击后像按钮一样返回对应的 `accelerator`
  * `era.printImage` 的第二个参数改为 `config`，支持 `offset`、`width`，并兼容旧的 `era.printImage(...names)` 写法
  * `ImageConfig` 新增 `hotspots`，热区支持 `title`、`content`、`disabled`、`disableWarning`
  * 热区几何与样式通过 `style` 直接透传 CSS，可使用 `left`、`top`、`width`、`height`、`borderRadius`、`clipPath`、`backgroundColor` 等实现矩形、圆形和多边形热区
  * 资源关闭时，带热区的图片行会自动回退为一排按钮
* 界面元素补充英文翻译：设置、版权信息、按任意键提示、错误与更新提示

## Changed

* 引擎等效版本推进到 EraElectron v5.2.0，SDK 版本为 5.2.0 的游戏不再提示引擎版本过低

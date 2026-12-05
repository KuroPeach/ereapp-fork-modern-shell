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

export const contentMargin = 56;

/**
 * Normalize a background/overlay setting from the engine into the shape used
 * by the renderer styles.
 *
 * @param {import('vue').Ref<Record<string, any>>} setting
 * @param {Record<string, any>} _set
 */
export function setImage(setting, _set) {
  setting.value.url = _set.url;
  if (typeof setting.value.url === 'string' && setting.value.url.length > 0) {
    setting.value.url = `url(${setting.value.url.replace(/\\/g, '\\\\')})`;
  }
  setting.value.opacity = _set.opacity || 1;
  switch (_set.position) {
    case 1:
    case 'topleft':
      setting.value.posX = 'left';
      setting.value.posY = 'top';
      break;
    case 2:
    case 'topcenter':
    case 'top':
      setting.value.posX = 'center';
      setting.value.posY = 'top';
      break;
    case 3:
    case 'topright':
      setting.value.posX = 'right';
      setting.value.posY = 'top';
      break;
    case 4:
    case 'centerleft':
    case 'left':
      setting.value.posX = 'left';
      setting.value.posY = 'center';
      break;
    case 5:
    case 'center':
    default:
      setting.value.posX = setting.value.posY = 'center';
      break;
    case 6:
    case 'centerright':
    case 'right':
      setting.value.posX = 'right';
      setting.value.posY = 'center';
      break;
    case 7:
    case 'bottomleft':
      setting.value.posX = 'left';
      setting.value.posY = 'bottom';
      break;
    case 8:
    case 'bottomcenter':
    case 'bottom':
      setting.value.posX = 'center';
      setting.value.posY = 'bottom';
      break;
    case 9:
    case 'bottomright':
      setting.value.posX = 'right';
      setting.value.posY = 'bottom';
  }
  if (_set.fit === 'fit') {
    setting.value.size = '100% 100%';
    setting.value.posX = setting.value.posY = undefined;
  } else {
    setting.value.size = _set.fit;
  }
}

/**
 * @param {Record<string, any>} setting
 * @param {number} contentHeight
 */
export function getCommonStyle(setting, contentHeight) {
  return {
    backgroundImage: setting.url,
    backgroundPositionX: setting.posX,
    backgroundPositionY: setting.posY,
    backgroundRepeat: 'no-repeat',
    backgroundSize: setting.size,
    height: `${contentHeight + contentMargin}px`,
    marginLeft: '-8px',
    marginTop: '-8px',
    opacity: setting.opacity,
    pointerEvents: 'none',
    position: 'absolute',
    width: '100%',
  };
}

import { lineType } from '@/js/utils/embedded';
import { getValidValue, safeUndefinedCheck } from '@/js/utils/value-utils';

const paragraphStyle = {
  marginBottom: '1rem',
  marginTop: '1rem',
  lineHeight: 1.7,
};
const plainParagraphStyle = {};

function getParagraphStyle(line) {
  return line.isParagraph ? paragraphStyle : plainParagraphStyle;
}

/**
 * Build the renderer-side line representation. All builders share the same
 * reactive state (button counter, default settings and pending input rule),
 * so they receive those refs from the caller instead of importing app state.
 *
 * @param {{
 *   buttonValCount: import('vue').Ref<number>,
 *   defaultSetting: import('vue').Ref<Record<string, any>>,
 *   inputParam: import('vue').Ref<Record<string, any>>,
 * }} context
 */
export function createLineBuilders({
  buttonValCount,
  defaultSetting,
  inputParam,
}) {
  function getValidOffset(offset, defVal) {
    return getValidValue(
      offset,
      0,
      23,
      defVal || defaultSetting.value['colOffset'],
    );
  }

  function getValidWidth(width, defVal) {
    return getValidValue(
      width,
      1,
      24,
      defVal || defaultSetting.value['colWidth'],
    );
  }

  function registerAccelerator(accelerator, config, label) {
    if (config.disabled) {
      return;
    }
    if (Array.isArray(inputParam.value['rule'])) {
      if (inputParam.value['rule'].includes(accelerator)) {
        !config.disableWarning &&
          console.log(
            `[WARNING (ENGINE)]\n\tduplicate accelerator ${accelerator} of ${label}!`,
          );
      } else {
        inputParam.value['rule'].push(accelerator);
      }
    }
    if (config.disableContinue) {
      inputParam.value['continue'] = false;
    }
  }

  function getButtonObject(data) {
    const { config } = data;
    registerAccelerator(data.accelerator, config, 'buttons');
    let content = String(data.content);
    if (config.showAcc !== false) {
      content = `[${data.accelerator}] ${content}`;
    } else if (!config.isButton) {
      content = `[${content}]`;
    }
    return {
      _s: data._s,
      accelerator: data.accelerator,
      badge: config.badge,
      buttonSize: config.buttonSize || 'small',
      buttonType: safeUndefinedCheck(
        config.buttonType,
        config.isButton ? '' : 'warning',
      ),
      color: config.color,
      contents: content.split('\n').map((e) => e.replace(/\s+/g, ' ')),
      disabled: config.disabled,
      fontSize: config.fontSize || '1rem',
      isFulfilled: Boolean(config.isFulfilled),
      inTextAlign: config.inTextAlign || 'center',
      isButton: config.isButton,
      offset: getValidOffset(config.offset),
      title: config.title,
      textAlign: safeUndefinedCheck(
        config.align,
        defaultSetting.value['textAlign'],
      ),
      type: lineType.button,
      valCount: buttonValCount.value,
      width: getValidWidth(config.width),
    };
  }

  function getDividerObject(data) {
    return {
      _s: data._s,
      border: data.config.isSolid ? 'solid' : 'dashed',
      content: data.config.content || '',
      offset: getValidOffset(data.config.offset),
      position: safeUndefinedCheck(data.config.position, 'center'),
      type: lineType.divider,
      width: getValidWidth(data.config.width),
    };
  }

  function getImageHotspots(config) {
    const hotspots = Array.isArray(config?.hotspots) ? config.hotspots : [];
    return hotspots
      .filter(
        (hotspot) =>
          hotspot &&
          hotspot.accelerator !== undefined &&
          hotspot.accelerator !== null,
      )
      .map((hotspot) => {
        registerAccelerator(hotspot.accelerator, hotspot, 'image hotspots');
        return {
          accelerator: hotspot.accelerator,
          disabled: Boolean(hotspot.disabled),
          style: hotspot.style,
          title: hotspot.title,
        };
      });
  }

  function getImageObject(data) {
    const imageHeight = Math.max(
      0,
      ...data.images.map((e) => e.height + e.posY),
    );
    const imageWidth = Math.max(0, ...data.images.map((e) => e.width + e.posX));
    return {
      _s: data._s,
      hotspots: getImageHotspots(data.config),
      iHeight: Math.max(imageHeight, 0),
      iWidth: Math.max(imageWidth, 0),
      images: data.images,
      offset: getValidOffset(data.config.offset),
      type: lineType.image,
      width: getValidWidth(data.config.width),
    };
  }

  function getMultiColumnObjects(data) {
    return {
      _s: data._s,
      align: data.config.verticalAlign || 'top',
      columns: data.columns
        .map((x) => {
          if (!x.config) {
            x.config = {};
          }
          switch (lineType[x.type]) {
            case lineType.button:
              return getButtonObject(x);
            case lineType.divider:
              return getDividerObject(x);
            case lineType.image:
              return getImageObject(x);
            case lineType['image.whole']:
              return getWholeImageObject(x);
            case lineType.progress:
              return getProgressObject(x);
            case lineType.text:
              return getTextObject(x);
            default:
              return undefined;
          }
        })
        .filter((x) => x),
      gutter: safeUndefinedCheck(
        data.config.gutter,
        defaultSetting.value['gutter'],
      ),
      justify: data.config.horizontalAlign || 'start',
      offset: data.config.offset || 0,
      type: lineType.multiCol,
      width: data.config.width || 24,
    };
  }

  function getInColRowObject(data) {
    return {
      _s: data._s,
      align: defaultSetting.value['verticalAlign'],
      columns: data.columns.map(getMultiColumnObjects),
      gutter: defaultSetting.value['gutter'],
      justify: defaultSetting.value['horizontalAlign'],
      type: lineType.inColRows,
    };
  }

  function getProgressObject(data) {
    const percentage = getValidValue(data.percentage, 0, 100, 100);
    const height = getValidValue(data.config.height, 6, 30, 24);
    const duration = getValidValue(
      data.config.duration,
      0,
      Number.MAX_SAFE_INTEGER,
      0.6,
    );
    return {
      _s: data._s,
      barColor: data.config.color,
      barWidth: data.config.barWidth ?? 24,
      fontColor: data.config.fontColor,
      height,
      inContent: data.inContent,
      offset: getValidOffset(data.config.offset),
      outContent: data.outContent,
      percentage,
      textAlign: safeUndefinedCheck(
        data.config.align,
        defaultSetting.value['textAlign'],
      ),
      transition:
        duration > 0
          ? `width ${duration}s ${safeUndefinedCheck(data.config.easing, 'ease')}`
          : 'none',
      type: lineType.progress,
      width: getValidWidth(data.config.width),
    };
  }

  function getTextObject(data) {
    if (Array.isArray(data.content)) {
      data.config.isList = true;
    }
    return {
      _s: data._s,
      color: safeUndefinedCheck(
        data.config.color,
        defaultSetting.value['color'],
      ),
      contents: data.config.isList
        ? data.content.map((e) => (typeof e === 'object' ? e : { content: e }))
        : data.content.toString().split('\n'),
      fontSize: safeUndefinedCheck(data.config.fontSize, '1rem'),
      fontStyle: data.config.fontStyle,
      fontWeight: data.config.fontWeight,
      isList: data.config.isList,
      isParagraph: data.config.isParagraph,
      offset: getValidOffset(data.config.offset),
      textAlign: safeUndefinedCheck(
        data.config.align,
        defaultSetting.value['textAlign'],
      ),
      type: lineType.text,
      width: getValidWidth(data.config.width),
    };
  }

  function getWholeImageObject(data) {
    const ratio = Math.max(
      0,
      ...data.images.map((img) => img.height / img.width),
    );
    return {
      _s: data._s,
      fit: safeUndefinedCheck(data.config.fit, 'contain'),
      images: data.images,
      offset: getValidOffset(data.config.offset),
      ratio: ratio * 100,
      type: lineType['image.whole'],
      width: getValidWidth(data.config.width),
    };
  }

  return {
    getButtonObject,
    getDividerObject,
    getImageObject,
    getInColRowObject,
    getMultiColumnObjects,
    getParagraphStyle,
    getProgressObject,
    getTextObject,
    getValidOffset,
    getValidWidth,
    getWholeImageObject,
    registerAccelerator,
  };
}

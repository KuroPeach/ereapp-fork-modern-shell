import { ElMessage } from 'element-plus';

import connector from '@/js/utils/connector';
import { safeUndefinedCheck } from '@/js/utils/value-utils';

/**
 * Input handling for the renderer: waiting for a value, validating button
 * accelerators and resolving the pending engine input.
 *
 * @param {{
 *   buttonValCount: import('vue').Ref<number>,
 *   defaultSetting: import('vue').Ref<Record<string, any>>,
 *   inputParam: import('vue').Ref<Record<string, any>>,
 *   showLines: () => void,
 * }} context
 */
export function createInputController({
  buttonValCount,
  defaultSetting,
  inputParam,
  showLines,
}) {
  let inputKeydownListener;
  let inputKeyupListener;

  function removeInputKeyListeners() {
    if (inputKeydownListener) {
      document.removeEventListener('keydown', inputKeydownListener);
      inputKeydownListener = undefined;
    }
    if (inputKeyupListener) {
      document.removeEventListener('keyup', inputKeyupListener);
      inputKeyupListener = undefined;
    }
  }

  function handleInputKey(event) {
    if (!inputParam.value['key'] || event.repeat) {
      return;
    }
    if (inputParam.value['any']) {
      returnFromInput();
      return;
    }
    if (event.key === 'Enter') {
      returnFromInput();
    }
  }

  function addInputKeyListeners() {
    removeInputKeyListeners();
    if (inputParam.value['trigger'] === 'keydown') {
      inputKeydownListener = handleInputKey;
      document.addEventListener('keydown', inputKeydownListener);
    } else {
      inputKeyupListener = handleInputKey;
      document.addEventListener('keyup', inputKeyupListener);
    }
  }

  function returnFromButton(val) {
    if (inputParam.value['useRule']) {
      if (inputParam.value['rule'].length === undefined) {
        if (!inputParam.value['rule'].test(val.toString())) {
          ElMessage({
            grouping: true,
            message: `输入不合法！输入规范：${inputParam.value['rule'].source.substring(1, inputParam.value['rule'].source.length - 1)}`,
            type: 'error',
          });
          return;
        }
      } else if (
        inputParam.value['rule'].length > 0 &&
        inputParam.value['rule'].indexOf(Number(val)) === -1
      ) {
        ElMessage({
          grouping: true,
          message: `输入不合法！请输入以下值之一：${inputParam.value['rule'].join(', ')}`,
          type: 'error',
        });
        return;
      }
    }
    const key = inputParam.value['key'];
    removeInputKeyListeners();
    inputParam.value['key'] = undefined;
    inputParam.value.any = false;
    inputParam.value.rule = [];
    inputParam.value.useRule = true;
    inputParam.value.val = '';
    if (inputParam.value['disableBefore']) {
      buttonValCount.value++;
    } else {
      inputParam.value.disableBefore = true;
    }
    connector.returnInput(key, {
      val,
      continue: inputParam.value['continue'],
    });
  }

  function returnFromDefault() {
    if (!inputParam.value['key']) {
      return;
    }
    if (inputParam.value['any']) {
      returnFromInput();
    } else if (inputParam.value['rule'].length === 1) {
      returnFromButton(inputParam.value['rule'][0]);
    } else {
      inputParam.value['continue'] = false;
    }
  }

  function returnFromInput() {
    if (!inputParam.value['key']) {
      return;
    }
    if (!inputParam.value['any'] && !inputParam.value['val']) {
      return;
    }
    returnFromButton(inputParam.value['val']);
  }

  function continueReturning() {
    inputParam.value['continue'] = true;
    returnFromDefault();
  }

  function showInput(data) {
    inputParam.value.val = '';
    inputParam.value.key = data.inputKey;
    inputParam.value.disableBefore = safeUndefinedCheck(
      data.config.disableBefore,
      true,
    );
    if (data.config.rule) {
      inputParam.value.rule = new RegExp(`^${data.config.rule}$`);
    }
    inputParam.value.useRule = safeUndefinedCheck(data.config.useRule, true);
    inputParam.value.any = data.config.any;
    // 安卓端只在需要时显示输入框（any 或需要手动输入时）
    inputParam.value.show =
      data.config.show !== false &&
      (!!inputParam.value.useRule || !inputParam.value.any) &&
      (!(inputParam.value.rule instanceof Array) ||
        inputParam.value.rule.length === 0);
    inputParam.value.trigger =
      data.config.trigger === 'keydown' || data.config.trigger === 'keyup'
        ? data.config.trigger
        : defaultSetting.value['trigger'];
    if (data.config?.fromClear) {
      inputParam.value['continue'] = false;
    }
    addInputKeyListeners();
    if (inputParam.value['continue']) {
      returnFromDefault();
    }
    showLines();
  }

  /** Reset the pending input state, but keep developer defaults untouched. */
  function resetInput() {
    removeInputKeyListeners();
    inputParam.value = {
      any: false,
      continue: false,
      disableBefore: true,
      key: '',
      rule: [],
      trigger: 'keydown',
      useRule: true,
      val: '',
    };
  }

  return {
    addInputKeyListeners,
    continueReturning,
    removeInputKeyListeners,
    resetInput,
    returnFromButton,
    returnFromDefault,
    returnFromInput,
    showInput,
  };
}

// Android 实际使用的默认配置字段。
// 参考 desktop 的 getEmptyConfigForm()，仅保留本端有读取或 UI 绑定的字段；
// window.width/height/autoMax 等 desktop 字段若已存在于配置中，
// 会由 engine 的配置合并逻辑原样保留。
function getEmptyConfigForm() {
  return {
    system: {
      _replace: true,
      collapseBlankLines: false,
      disableClear: false,
      extendedCharaTables: [],
      hideUserInput: false,
      resource: false,
      saveCompressedData: false,
      saveFiles: 10,
      scroll: true,
    },
    window: {
      audio: 100,
      fontFamily: 'EraMono SC',
      fontSize: 16,
      limit: 512,
      orientation: 1,
      shell: 'modern',
    },
  };
}

function fuckOffUtf8Bom(content) {
  return content.replace(/^\uFEFF/, '');
}

function getGameVersion(version) {
  let ver_str = version / 1000;
  if (ver_str % 1 === 0) {
    ver_str = ver_str.toFixed(1);
  }
  return ver_str.toString();
}

function getNumber(val) {
  const num = Number(val);
  if (isNaN(num)) {
    return val;
  }
  return num;
}

function getValidValue(val, lowest, highest, defVal) {
  const num = Number(val);
  if (isNaN(num) || num < lowest || num > highest) {
    return defVal;
  }
  return num;
}

function safeUndefinedCheck(_value, _default) {
  if (_value === undefined) {
    return _default;
  }
  return _value;
}

function safelyGetObjectEntry(config, _entry) {
  const entries = _entry.split('.');
  let tmp = config;
  entries.forEach((e) => {
    if (tmp === undefined) {
      return undefined;
    }
    tmp = tmp[e];
  });
  return tmp;
}

function simplifiedStack() {
  return new Error().stack.split('\n')[3].replace(/^\s+/, '');
}

function simplifiedFullStack(stack) {
  if (!stack) {
    stack = new Error().stack.split('\n');
    stack.splice(1, 2);
  }
  return stack;
}

function toLowerCase(val) {
  if (typeof val === 'string') {
    return val.toLowerCase();
  }
  return val;
}

export {
  fuckOffUtf8Bom,
  getEmptyConfigForm,
  getGameVersion,
  getNumber,
  getValidValue,
  safelyGetObjectEntry,
  safeUndefinedCheck,
  simplifiedFullStack,
  simplifiedStack,
  toLowerCase,
};

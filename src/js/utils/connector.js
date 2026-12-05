const registry = {};
const ret_registry = {};

export default {
  /**
   * @param {string} action
   * @param [data]
   * @param {{key:string,handle:Function}} [listener]
   */
  connect(action, data, listener) {
    if (listener) {
      ret_registry[listener.key] = listener.handle;
    }
    try {
      return registry[action](data);
    } catch (e) {
      console.log(e.message, { action, data });
    }
  },
  copyright() {
    ret_registry['_copyright']();
  },
  register(action, handler) {
    registry[action] = handler;
  },
  returnInput(key, val) {
    if (ret_registry[key]) {
      ret_registry[key](val);
      delete ret_registry[key];
    }
  },
  saveConfig(_config) {
    return ret_registry['_config'](_config);
  },
};

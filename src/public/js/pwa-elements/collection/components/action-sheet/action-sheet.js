function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
import { h } from '@stencil/core';
export var PWAActionSheet = /*#__PURE__*/function () {
  function PWAActionSheet() {
    _classCallCheck(this, PWAActionSheet);
    this.header = undefined;
    this.cancelable = true;
    this.options = [];
    this.open = false;
  }
  return _createClass(PWAActionSheet, [{
    key: "componentDidLoad",
    value: function componentDidLoad() {
      var _this = this;
      requestAnimationFrame(function () {
        _this.open = true;
      });
    }
  }, {
    key: "dismiss",
    value: function dismiss() {
      if (this.cancelable) {
        this.close();
      }
    }
  }, {
    key: "close",
    value: function close() {
      var _this2 = this;
      this.open = false;
      setTimeout(function () {
        _this2.el.parentNode.removeChild(_this2.el);
      }, 500);
    }
  }, {
    key: "handleOptionClick",
    value: function handleOptionClick(e, i) {
      e.stopPropagation();
      this.onSelection.emit(i);
      this.close();
    }
  }, {
    key: "render",
    value: function render() {
      var _this3 = this;
      return h("div", {
        class: "wrapper".concat(this.open ? ' open' : ''),
        onClick: function onClick() {
          return _this3.dismiss();
        }
      }, h("div", {
        class: "content"
      }, h("div", {
        class: "title"
      }, this.header), this.options.map(function (option, i) {
        return h("div", {
          class: "action-sheet-option",
          onClick: function onClick(e) {
            return _this3.handleOptionClick(e, i);
          }
        }, h("div", {
          class: "action-sheet-button"
        }, option.title));
      })));
    }
  }], [{
    key: "is",
    get: function get() {
      return "pwa-action-sheet";
    }
  }, {
    key: "encapsulation",
    get: function get() {
      return "shadow";
    }
  }, {
    key: "originalStyleUrls",
    get: function get() {
      return {
        "$": ["action-sheet.css"]
      };
    }
  }, {
    key: "styleUrls",
    get: function get() {
      return {
        "$": ["action-sheet.css"]
      };
    }
  }, {
    key: "properties",
    get: function get() {
      return {
        "header": {
          "type": "string",
          "mutable": false,
          "complexType": {
            "original": "string",
            "resolved": "string",
            "references": {}
          },
          "required": false,
          "optional": false,
          "docs": {
            "tags": [],
            "text": ""
          },
          "attribute": "header",
          "reflect": false
        },
        "cancelable": {
          "type": "boolean",
          "mutable": false,
          "complexType": {
            "original": "boolean",
            "resolved": "boolean",
            "references": {}
          },
          "required": false,
          "optional": false,
          "docs": {
            "tags": [],
            "text": ""
          },
          "attribute": "cancelable",
          "reflect": false,
          "defaultValue": "true"
        },
        "options": {
          "type": "unknown",
          "mutable": false,
          "complexType": {
            "original": "ActionSheetOption[]",
            "resolved": "ActionSheetOption[]",
            "references": {
              "ActionSheetOption": {
                "location": "import",
                "path": "../../definitions"
              }
            }
          },
          "required": false,
          "optional": false,
          "docs": {
            "tags": [],
            "text": ""
          },
          "defaultValue": "[]"
        }
      };
    }
  }, {
    key: "states",
    get: function get() {
      return {
        "open": {}
      };
    }
  }, {
    key: "events",
    get: function get() {
      return [{
        "method": "onSelection",
        "name": "onSelection",
        "bubbles": true,
        "cancelable": true,
        "composed": true,
        "docs": {
          "tags": [],
          "text": ""
        },
        "complexType": {
          "original": "any",
          "resolved": "any",
          "references": {}
        }
      }];
    }
  }, {
    key: "elementRef",
    get: function get() {
      return "el";
    }
  }]);
}();
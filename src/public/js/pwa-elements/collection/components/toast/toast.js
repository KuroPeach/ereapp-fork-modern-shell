function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
import { h } from '@stencil/core';
export var PWAToast = /*#__PURE__*/function () {
  function PWAToast() {
    _classCallCheck(this, PWAToast);
    this.message = undefined;
    this.duration = 2000;
    this.closing = null;
  }
  return _createClass(PWAToast, [{
    key: "hostData",
    value: function hostData() {
      var classes = {
        out: !!this.closing
      };
      if (this.closing !== null) {
        classes['in'] = !this.closing;
      }
      return {
        class: classes
      };
    }
  }, {
    key: "componentDidLoad",
    value: function componentDidLoad() {
      var _this = this;
      setTimeout(function () {
        _this.closing = false;
      });
      setTimeout(function () {
        _this.close();
      }, this.duration);
    }
  }, {
    key: "close",
    value: function close() {
      var _this2 = this;
      this.closing = true;
      setTimeout(function () {
        _this2.el.parentNode.removeChild(_this2.el);
      }, 1000);
    }
  }, {
    key: "render",
    value: function render() {
      return h("div", {
        class: "wrapper"
      }, h("div", {
        class: "toast"
      }, this.message));
    }
  }], [{
    key: "is",
    get: function get() {
      return "pwa-toast";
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
        "$": ["toast.css"]
      };
    }
  }, {
    key: "styleUrls",
    get: function get() {
      return {
        "$": ["toast.css"]
      };
    }
  }, {
    key: "properties",
    get: function get() {
      return {
        "message": {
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
          "attribute": "message",
          "reflect": false
        },
        "duration": {
          "type": "number",
          "mutable": false,
          "complexType": {
            "original": "number",
            "resolved": "number",
            "references": {}
          },
          "required": false,
          "optional": false,
          "docs": {
            "tags": [],
            "text": ""
          },
          "attribute": "duration",
          "reflect": false,
          "defaultValue": "2000"
        }
      };
    }
  }, {
    key: "states",
    get: function get() {
      return {
        "closing": {}
      };
    }
  }, {
    key: "elementRef",
    get: function get() {
      return "el";
    }
  }]);
}();
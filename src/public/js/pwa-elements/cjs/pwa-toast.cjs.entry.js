'use strict';

function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
Object.defineProperty(exports, '__esModule', {
  value: true
});
var index = require('./index-d7f36e37.js');
var toastCss = ":host{position:fixed;bottom:20px;left:0;right:0;display:-ms-flexbox;display:flex;opacity:0}:host(.in){-webkit-transition:opacity 300ms;transition:opacity 300ms;opacity:1}:host(.out){-webkit-transition:opacity 1s;transition:opacity 1s;opacity:0}.wrapper{-ms-flex:1;flex:1;display:-ms-flexbox;display:flex;-ms-flex-align:center;align-items:center;-ms-flex-pack:center;justify-content:center}.toast{font-family:-apple-system, system-ui, \"Helvetica Neue\", Roboto, sans-serif;background-color:#eee;color:black;border-radius:5px;padding:10px 15px;font-size:14px;font-weight:500;-webkit-box-shadow:0px 1px 2px rgba(0, 0, 0, 0.20);box-shadow:0px 1px 2px rgba(0, 0, 0, 0.20)}";
var PWAToast = /*#__PURE__*/function () {
  function PWAToast(hostRef) {
    _classCallCheck(this, PWAToast);
    index.registerInstance(this, hostRef);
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
    key: "__stencil_render",
    value: function __stencil_render() {
      return index.h("div", {
        class: "wrapper"
      }, index.h("div", {
        class: "toast"
      }, this.message));
    }
  }, {
    key: "el",
    get: function get() {
      return index.getElement(this);
    }
  }, {
    key: "render",
    value: function render() {
      return index.h(index.Host, this.hostData(), this.__stencil_render());
    }
  }]);
}();
PWAToast.style = toastCss;
exports.pwa_toast = PWAToast;
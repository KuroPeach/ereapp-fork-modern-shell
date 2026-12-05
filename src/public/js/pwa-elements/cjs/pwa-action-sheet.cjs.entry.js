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
var actionSheetCss = ":host{z-index:1000;position:fixed;top:0;left:0;width:100%;height:100%;display:-ms-flexbox;display:flex;contain:strict;-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;font-family:-apple-system, BlinkMacSystemFont, \"Helvetica Neue\", \"Roboto\", sans-serif}.wrapper{-ms-flex:1;flex:1;display:-ms-flexbox;display:flex;-ms-flex-align:center;align-items:center;-ms-flex-pack:center;justify-content:center;background-color:rgba(0, 0, 0, 0);-webkit-transition:400ms background-color cubic-bezier(.36,.66,.04,1);transition:400ms background-color cubic-bezier(.36,.66,.04,1)}.wrapper.open{background-color:rgba(0, 0, 0, 0.32)}.title{color:#999;height:23px;line-height:23px;padding-bottom:17px;-webkit-padding-end:16px;padding-inline-end:16px;-webkit-padding-start:16px;padding-inline-start:16px;padding-left:16px;padding-right:16px;padding-top:20px}.content{width:568px;-ms-flex-item-align:end;align-self:flex-end;background-color:#fff;-webkit-transition:400ms -webkit-transform cubic-bezier(.36,.66,.04,1);transition:400ms -webkit-transform cubic-bezier(.36,.66,.04,1);transition:400ms transform cubic-bezier(.36,.66,.04,1);transition:400ms transform cubic-bezier(.36,.66,.04,1), 400ms -webkit-transform cubic-bezier(.36,.66,.04,1);-webkit-transform:translateY(100%);transform:translateY(100%)}.wrapper.open .content{-webkit-transform:translateY(0%);transform:translateY(0%)}@media only screen and (max-width: 568px){.content{width:100%}}.action-sheet-option{cursor:pointer;height:52px;line-height:52px}.action-sheet-button{color:rgb(38, 38, 38);font-size:16px;-webkit-padding-end:16px;padding-inline-end:16px;-webkit-padding-start:16px;padding-inline-start:16px;padding-left:16px;padding-right:16px;padding-top:0px}.action-sheet-button:hover{background-color:#F6F6F6}";
var PWAActionSheet = /*#__PURE__*/function () {
  function PWAActionSheet(hostRef) {
    _classCallCheck(this, PWAActionSheet);
    index.registerInstance(this, hostRef);
    this.onSelection = index.createEvent(this, "onSelection", 7);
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
      return index.h("div", {
        class: "wrapper".concat(this.open ? ' open' : ''),
        onClick: function onClick() {
          return _this3.dismiss();
        }
      }, index.h("div", {
        class: "content"
      }, index.h("div", {
        class: "title"
      }, this.header), this.options.map(function (option, i) {
        return index.h("div", {
          class: "action-sheet-option",
          onClick: function onClick(e) {
            return _this3.handleOptionClick(e, i);
          }
        }, index.h("div", {
          class: "action-sheet-button"
        }, option.title));
      })));
    }
  }, {
    key: "el",
    get: function get() {
      return index.getElement(this);
    }
  }]);
}();
PWAActionSheet.style = actionSheetCss;
exports.pwa_action_sheet = PWAActionSheet;
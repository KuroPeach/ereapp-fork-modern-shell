function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function _callSuper(t, o, e) { return o = _getPrototypeOf(o), _possibleConstructorReturn(t, _isNativeReflectConstruct() ? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor) : o.apply(t, e)); }
function _possibleConstructorReturn(t, e) { if (e && ("object" == typeof e || "function" == typeof e)) return e; if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined"); return _assertThisInitialized(t); }
function _assertThisInitialized(e) { if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called"); return e; }
function _inherits(t, e) { if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function"); t.prototype = Object.create(e && e.prototype, { constructor: { value: t, writable: !0, configurable: !0 } }), Object.defineProperty(t, "prototype", { writable: !1 }), e && _setPrototypeOf(t, e); }
function _wrapNativeSuper(t) { var r = "function" == typeof Map ? new Map() : void 0; return _wrapNativeSuper = function _wrapNativeSuper(t) { if (null === t || !_isNativeFunction(t)) return t; if ("function" != typeof t) throw new TypeError("Super expression must either be null or a function"); if (void 0 !== r) { if (r.has(t)) return r.get(t); r.set(t, Wrapper); } function Wrapper() { return _construct(t, arguments, _getPrototypeOf(this).constructor); } return Wrapper.prototype = Object.create(t.prototype, { constructor: { value: Wrapper, enumerable: !1, writable: !0, configurable: !0 } }), _setPrototypeOf(Wrapper, t); }, _wrapNativeSuper(t); }
function _construct(t, e, r) { if (_isNativeReflectConstruct()) return Reflect.construct.apply(null, arguments); var o = [null]; o.push.apply(o, e); var p = new (t.bind.apply(t, o))(); return r && _setPrototypeOf(p, r.prototype), p; }
function _isNativeReflectConstruct() { try { var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function () {})); } catch (t) {} return (_isNativeReflectConstruct = function _isNativeReflectConstruct() { return !!t; })(); }
function _isNativeFunction(t) { try { return -1 !== Function.toString.call(t).indexOf("[native code]"); } catch (n) { return "function" == typeof t; } }
function _setPrototypeOf(t, e) { return _setPrototypeOf = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function (t, e) { return t.__proto__ = e, t; }, _setPrototypeOf(t, e); }
function _getPrototypeOf(t) { return _getPrototypeOf = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function (t) { return t.__proto__ || Object.getPrototypeOf(t); }, _getPrototypeOf(t); }
function _regeneratorRuntime() { "use strict"; /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/facebook/regenerator/blob/main/LICENSE */ _regeneratorRuntime = function _regeneratorRuntime() { return e; }; var t, e = {}, r = Object.prototype, n = r.hasOwnProperty, o = Object.defineProperty || function (t, e, r) { t[e] = r.value; }, i = "function" == typeof Symbol ? Symbol : {}, a = i.iterator || "@@iterator", c = i.asyncIterator || "@@asyncIterator", u = i.toStringTag || "@@toStringTag"; function define(t, e, r) { return Object.defineProperty(t, e, { value: r, enumerable: !0, configurable: !0, writable: !0 }), t[e]; } try { define({}, ""); } catch (t) { define = function define(t, e, r) { return t[e] = r; }; } function wrap(t, e, r, n) { var i = e && e.prototype instanceof Generator ? e : Generator, a = Object.create(i.prototype), c = new Context(n || []); return o(a, "_invoke", { value: makeInvokeMethod(t, r, c) }), a; } function tryCatch(t, e, r) { try { return { type: "normal", arg: t.call(e, r) }; } catch (t) { return { type: "throw", arg: t }; } } e.wrap = wrap; var h = "suspendedStart", l = "suspendedYield", f = "executing", s = "completed", y = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} var p = {}; define(p, a, function () { return this; }); var d = Object.getPrototypeOf, v = d && d(d(values([]))); v && v !== r && n.call(v, a) && (p = v); var g = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(p); function defineIteratorMethods(t) { ["next", "throw", "return"].forEach(function (e) { define(t, e, function (t) { return this._invoke(e, t); }); }); } function AsyncIterator(t, e) { function invoke(r, o, i, a) { var c = tryCatch(t[r], t, o); if ("throw" !== c.type) { var u = c.arg, h = u.value; return h && "object" == typeof h && n.call(h, "__await") ? e.resolve(h.__await).then(function (t) { invoke("next", t, i, a); }, function (t) { invoke("throw", t, i, a); }) : e.resolve(h).then(function (t) { u.value = t, i(u); }, function (t) { return invoke("throw", t, i, a); }); } a(c.arg); } var r; o(this, "_invoke", { value: function value(t, n) { function callInvokeWithMethodAndArg() { return new e(function (e, r) { invoke(t, n, e, r); }); } return r = r ? r.then(callInvokeWithMethodAndArg, callInvokeWithMethodAndArg) : callInvokeWithMethodAndArg(); } }); } function makeInvokeMethod(e, r, n) { var o = h; return function (i, a) { if (o === f) throw Error("Generator is already running"); if (o === s) { if ("throw" === i) throw a; return { value: t, done: !0 }; } for (n.method = i, n.arg = a;;) { var c = n.delegate; if (c) { var u = maybeInvokeDelegate(c, n); if (u) { if (u === y) continue; return u; } } if ("next" === n.method) n.sent = n._sent = n.arg;else if ("throw" === n.method) { if (o === h) throw o = s, n.arg; n.dispatchException(n.arg); } else "return" === n.method && n.abrupt("return", n.arg); o = f; var p = tryCatch(e, r, n); if ("normal" === p.type) { if (o = n.done ? s : l, p.arg === y) continue; return { value: p.arg, done: n.done }; } "throw" === p.type && (o = s, n.method = "throw", n.arg = p.arg); } }; } function maybeInvokeDelegate(e, r) { var n = r.method, o = e.iterator[n]; if (o === t) return r.delegate = null, "throw" === n && e.iterator.return && (r.method = "return", r.arg = t, maybeInvokeDelegate(e, r), "throw" === r.method) || "return" !== n && (r.method = "throw", r.arg = new TypeError("The iterator does not provide a '" + n + "' method")), y; var i = tryCatch(o, e.iterator, r.arg); if ("throw" === i.type) return r.method = "throw", r.arg = i.arg, r.delegate = null, y; var a = i.arg; return a ? a.done ? (r[e.resultName] = a.value, r.next = e.nextLoc, "return" !== r.method && (r.method = "next", r.arg = t), r.delegate = null, y) : a : (r.method = "throw", r.arg = new TypeError("iterator result is not an object"), r.delegate = null, y); } function pushTryEntry(t) { var e = { tryLoc: t[0] }; 1 in t && (e.catchLoc = t[1]), 2 in t && (e.finallyLoc = t[2], e.afterLoc = t[3]), this.tryEntries.push(e); } function resetTryEntry(t) { var e = t.completion || {}; e.type = "normal", delete e.arg, t.completion = e; } function Context(t) { this.tryEntries = [{ tryLoc: "root" }], t.forEach(pushTryEntry, this), this.reset(!0); } function values(e) { if (e || "" === e) { var r = e[a]; if (r) return r.call(e); if ("function" == typeof e.next) return e; if (!isNaN(e.length)) { var o = -1, i = function next() { for (; ++o < e.length;) if (n.call(e, o)) return next.value = e[o], next.done = !1, next; return next.value = t, next.done = !0, next; }; return i.next = i; } } throw new TypeError(typeof e + " is not iterable"); } return GeneratorFunction.prototype = GeneratorFunctionPrototype, o(g, "constructor", { value: GeneratorFunctionPrototype, configurable: !0 }), o(GeneratorFunctionPrototype, "constructor", { value: GeneratorFunction, configurable: !0 }), GeneratorFunction.displayName = define(GeneratorFunctionPrototype, u, "GeneratorFunction"), e.isGeneratorFunction = function (t) { var e = "function" == typeof t && t.constructor; return !!e && (e === GeneratorFunction || "GeneratorFunction" === (e.displayName || e.name)); }, e.mark = function (t) { return Object.setPrototypeOf ? Object.setPrototypeOf(t, GeneratorFunctionPrototype) : (t.__proto__ = GeneratorFunctionPrototype, define(t, u, "GeneratorFunction")), t.prototype = Object.create(g), t; }, e.awrap = function (t) { return { __await: t }; }, defineIteratorMethods(AsyncIterator.prototype), define(AsyncIterator.prototype, c, function () { return this; }), e.AsyncIterator = AsyncIterator, e.async = function (t, r, n, o, i) { void 0 === i && (i = Promise); var a = new AsyncIterator(wrap(t, r, n, o), i); return e.isGeneratorFunction(r) ? a : a.next().then(function (t) { return t.done ? t.value : a.next(); }); }, defineIteratorMethods(g), define(g, u, "Generator"), define(g, a, function () { return this; }), define(g, "toString", function () { return "[object Generator]"; }), e.keys = function (t) { var e = Object(t), r = []; for (var n in e) r.push(n); return r.reverse(), function next() { for (; r.length;) { var t = r.pop(); if (t in e) return next.value = t, next.done = !1, next; } return next.done = !0, next; }; }, e.values = values, Context.prototype = { constructor: Context, reset: function reset(e) { if (this.prev = 0, this.next = 0, this.sent = this._sent = t, this.done = !1, this.delegate = null, this.method = "next", this.arg = t, this.tryEntries.forEach(resetTryEntry), !e) for (var r in this) "t" === r.charAt(0) && n.call(this, r) && !isNaN(+r.slice(1)) && (this[r] = t); }, stop: function stop() { this.done = !0; var t = this.tryEntries[0].completion; if ("throw" === t.type) throw t.arg; return this.rval; }, dispatchException: function dispatchException(e) { if (this.done) throw e; var r = this; function handle(n, o) { return a.type = "throw", a.arg = e, r.next = n, o && (r.method = "next", r.arg = t), !!o; } for (var o = this.tryEntries.length - 1; o >= 0; --o) { var i = this.tryEntries[o], a = i.completion; if ("root" === i.tryLoc) return handle("end"); if (i.tryLoc <= this.prev) { var c = n.call(i, "catchLoc"), u = n.call(i, "finallyLoc"); if (c && u) { if (this.prev < i.catchLoc) return handle(i.catchLoc, !0); if (this.prev < i.finallyLoc) return handle(i.finallyLoc); } else if (c) { if (this.prev < i.catchLoc) return handle(i.catchLoc, !0); } else { if (!u) throw Error("try statement without catch or finally"); if (this.prev < i.finallyLoc) return handle(i.finallyLoc); } } } }, abrupt: function abrupt(t, e) { for (var r = this.tryEntries.length - 1; r >= 0; --r) { var o = this.tryEntries[r]; if (o.tryLoc <= this.prev && n.call(o, "finallyLoc") && this.prev < o.finallyLoc) { var i = o; break; } } i && ("break" === t || "continue" === t) && i.tryLoc <= e && e <= i.finallyLoc && (i = null); var a = i ? i.completion : {}; return a.type = t, a.arg = e, i ? (this.method = "next", this.next = i.finallyLoc, y) : this.complete(a); }, complete: function complete(t, e) { if ("throw" === t.type) throw t.arg; return "break" === t.type || "continue" === t.type ? this.next = t.arg : "return" === t.type ? (this.rval = this.arg = t.arg, this.method = "return", this.next = "end") : "normal" === t.type && e && (this.next = e), y; }, finish: function finish(t) { for (var e = this.tryEntries.length - 1; e >= 0; --e) { var r = this.tryEntries[e]; if (r.finallyLoc === t) return this.complete(r.completion, r.afterLoc), resetTryEntry(r), y; } }, catch: function _catch(t) { for (var e = this.tryEntries.length - 1; e >= 0; --e) { var r = this.tryEntries[e]; if (r.tryLoc === t) { var n = r.completion; if ("throw" === n.type) { var o = n.arg; resetTryEntry(r); } return o; } } throw Error("illegal catch attempt"); }, delegateYield: function delegateYield(e, r, n) { return this.delegate = { iterator: values(e), resultName: r, nextLoc: n }, "next" === this.method && (this.arg = t), y; } }, e; }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
function _slicedToArray(r, e) { return _arrayWithHoles(r) || _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, l) { var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (null != t) { var e, n, i, u, a = [], f = !0, o = !1; try { if (i = (t = t.call(r)).next, 0 === l) { if (Object(t) !== t) return; f = !1; } else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0); } catch (r) { o = !0, n = r; } finally { try { if (!f && null != t.return && (u = t.return(), Object(u) !== u)) return; } finally { if (o) throw n; } } return a; } }
function _arrayWithHoles(r) { if (Array.isArray(r)) return r; }
function _toConsumableArray(r) { return _arrayWithoutHoles(r) || _iterableToArray(r) || _unsupportedIterableToArray(r) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _iterableToArray(r) { if ("undefined" != typeof Symbol && null != r[Symbol.iterator] || null != r["@@iterator"]) return Array.from(r); }
function _arrayWithoutHoles(r) { if (Array.isArray(r)) return _arrayLikeToArray(r); }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var e,
  t,
  n = !1,
  l = !1;
var o = {},
  s = function s(e) {
    return "object" == (e = typeof e) || "function" === e;
  };
function c(e) {
  var t, n, l;
  return null !== (l = null === (n = null === (t = e.head) || void 0 === t ? void 0 : t.querySelector('meta[name="csp-nonce"]')) || void 0 === n ? void 0 : n.getAttribute("content")) && void 0 !== l ? l : void 0;
}
var i = function i(e, t) {
    var l = null,
      o = !1,
      c = !1;
    var i = [],
      _u = function u(t) {
        for (var _n = 0; _n < t.length; _n++) l = t[_n], Array.isArray(l) ? _u(l) : null != l && "boolean" != typeof l && ((o = "function" != typeof e && !s(l)) && (l += ""), o && c ? i[i.length - 1].t += l : i.push(o ? r(null, l) : l), c = o);
      };
    for (var _len = arguments.length, n = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) {
      n[_key - 2] = arguments[_key];
    }
    if (_u(n), t) {
      var _e = t.className || t.class;
      _e && (t.class = "object" != typeof _e ? _e : Object.keys(_e).filter(function (t) {
        return _e[t];
      }).join(" "));
    }
    var a = r(e, null);
    return a.l = t, i.length > 0 && (a.o = i), a;
  },
  r = function r(e, t) {
    return {
      i: 0,
      u: e,
      t: t,
      h: null,
      o: null,
      l: null
    };
  },
  u = {},
  a = function a(e) {
    return B(e).m;
  },
  f = function f(e, t, n) {
    var l = a(e);
    return {
      emit: function emit(e) {
        return d(l, t, {
          bubbles: !!(4 & n),
          composed: !!(2 & n),
          cancelable: !!(1 & n),
          detail: e
        });
      }
    };
  },
  d = function d(e, t, n) {
    var l = te.ce(t, n);
    return e.dispatchEvent(l), l;
  },
  h = new WeakMap(),
  m = function m(e) {
    return "sc-" + e.p;
  },
  p = function p(e, t, n, l, o, c) {
    if (n !== l) {
      var _i = J(e, t),
        _r = t.toLowerCase();
      if ("class" === t) {
        var _t = e.classList,
          _o = $(n),
          _s = $(l);
        _t.remove.apply(_t, _toConsumableArray(_o.filter(function (e) {
          return e && !_s.includes(e);
        }))), _t.add.apply(_t, _toConsumableArray(_s.filter(function (e) {
          return e && !_o.includes(e);
        })));
      } else if ("style" === t) {
        for (var _t2 in n) l && null != l[_t2] || (_t2.includes("-") ? e.style.removeProperty(_t2) : e.style[_t2] = "");
        for (var _t3 in l) n && l[_t3] === n[_t3] || (_t3.includes("-") ? e.style.setProperty(_t3, l[_t3]) : e.style[_t3] = l[_t3]);
      } else if ("ref" === t) l && l(e);else if (_i || "o" !== t[0] || "n" !== t[1]) {
        var _r2 = s(l);
        if ((_i || _r2 && null !== l) && !o) try {
          if (e.tagName.includes("-")) e[t] = l;else {
            var _o2 = null == l ? "" : l;
            "list" === t ? _i = !1 : null != n && e[t] == _o2 || (e[t] = _o2);
          }
        } catch (e) {}
        null == l || !1 === l ? !1 === l && "" !== e.getAttribute(t) || e.removeAttribute(t) : (!_i || 4 & c || o) && !_r2 && e.setAttribute(t, l = !0 === l ? "" : l);
      } else t = "-" === t[2] ? t.slice(3) : J(Z, _r) ? _r.slice(2) : _r[2] + t.slice(3), n && te.rel(e, t, n, !1), l && te.ael(e, t, l, !1);
    }
  },
  y = /\s/,
  $ = function $(e) {
    return e ? e.split(y) : [];
  },
  b = function b(e, t, n, l) {
    var s = 11 === t.h.nodeType && t.h.host ? t.h.host : t.h,
      c = e && e.l || o,
      i = t.l || o;
    for (l in c) l in i || p(s, l, c[l], void 0, n, t.i);
    for (l in i) p(s, l, c[l], i[l], n, t.i);
  },
  _w = function w(t, l, o) {
    var s = l.o[o];
    var c,
      i,
      r = 0;
    if (null !== s.t) c = s.h = ee.createTextNode(s.t);else {
      if (n || (n = "svg" === s.u), c = s.h = ee.createElementNS(n ? "http://www.w3.org/2000/svg" : "http://www.w3.org/1999/xhtml", s.u), n && "foreignObject" === s.u && (n = !1), b(null, s, n), null != e && c["s-si"] !== e && c.classList.add(c["s-si"] = e), s.o) for (r = 0; r < s.o.length; ++r) i = _w(t, s, r), i && c.appendChild(i);
      "svg" === s.u ? n = !1 : "foreignObject" === c.tagName && (n = !0);
    }
    return c;
  },
  v = function v(e, n, l, o, s, c) {
    var i,
      r = e;
    for (r.shadowRoot && r.tagName === t && (r = r.shadowRoot); s <= c; ++s) o[s] && (i = _w(null, l, s), i && (o[s].h = i, r.insertBefore(i, n)));
  },
  g = function g(e, t, n) {
    for (var _l = t; _l <= n; ++_l) {
      var _t4 = e[_l];
      if (_t4) {
        var _e2 = _t4.h;
        _O(_t4), _e2 && _e2.remove();
      }
    }
  },
  j = function j(e, t) {
    return e.u === t.u;
  },
  _S = function S(e, t) {
    var l = t.h = e.h,
      o = e.o,
      s = t.o,
      c = t.u,
      i = t.t;
    null === i ? (n = "svg" === c || "foreignObject" !== c && n, b(e, t, n), null !== o && null !== s ? function (e, t, n, l) {
      var o,
        s = 0,
        c = 0,
        i = t.length - 1,
        r = t[0],
        u = t[i],
        a = l.length - 1,
        f = l[0],
        d = l[a];
      for (; s <= i && c <= a;) null == r ? r = t[++s] : null == u ? u = t[--i] : null == f ? f = l[++c] : null == d ? d = l[--a] : j(r, f) ? (_S(r, f), r = t[++s], f = l[++c]) : j(u, d) ? (_S(u, d), u = t[--i], d = l[--a]) : j(r, d) ? (_S(r, d), e.insertBefore(r.h, u.h.nextSibling), r = t[++s], d = l[--a]) : j(u, f) ? (_S(u, f), e.insertBefore(u.h, r.h), u = t[--i], f = l[++c]) : (o = _w(t && t[c], n, c), f = l[++c], o && r.h.parentNode.insertBefore(o, r.h));
      s > i ? v(e, null == l[a + 1] ? null : l[a + 1].h, n, l, c, a) : c > a && g(t, s, i);
    }(l, o, t, s) : null !== s ? (null !== e.t && (l.textContent = ""), v(l, null, t, s, 0, s.length - 1)) : null !== o && g(o, 0, o.length - 1), n && "svg" === c && (n = !1)) : e.t !== i && (l.data = i);
  },
  _O = function O(e) {
    e.l && e.l.ref && e.l.ref(null), e.o && e.o.map(_O);
  },
  M = function M(e, t) {
    t && !e.$ && t["s-p"] && t["s-p"].push(new Promise(function (t) {
      return e.$ = t;
    }));
  },
  k = function k(e, t) {
    if (e.i |= 16, !(4 & e.i)) return M(e, e.v), ae(function () {
      return C(e, t);
    });
    e.i |= 512;
  },
  C = function C(e, t) {
    var n = e.g;
    return t && (e.i |= 256, e.j && (e.j.map(function (_ref) {
      var _ref2 = _slicedToArray(_ref, 2),
        e = _ref2[0],
        t = _ref2[1];
      return F(n, e, t);
    }), e.j = void 0)), P(void 0, function () {
      return E(e, n, t);
    });
  },
  P = function P(e, t) {
    return x(e) ? e.then(t) : t();
  },
  x = function x(e) {
    return e instanceof Promise || e && e.then && "function" == typeof e.then;
  },
  E = /*#__PURE__*/function () {
    var _ref3 = _asyncToGenerator(/*#__PURE__*/_regeneratorRuntime().mark(function _callee(e, t, n) {
      var l, o, s, _t6, _n2;
      return _regeneratorRuntime().wrap(function _callee$(_context) {
        while (1) switch (_context.prev = _context.next) {
          case 0:
            o = e.m, s = o["s-rc"];
            n && function (e) {
              var t = e.S,
                n = e.m,
                l = t.i,
                o = function (e, t) {
                  var n;
                  var l = m(t);
                  var o = Y.get(l);
                  if (e = 11 === e.nodeType ? e : ee, o) if ("string" == typeof o) {
                    var _t5,
                      _s2 = h.get(e = e.head || e);
                    if (_s2 || h.set(e, _s2 = new Set()), !_s2.has(l)) {
                      {
                        _t5 = ee.createElement("style"), _t5.innerHTML = o;
                        var _l2 = null !== (n = te.O) && void 0 !== n ? n : c(ee);
                        null != _l2 && _t5.setAttribute("nonce", _l2), e.insertBefore(_t5, e.querySelector("link"));
                      }
                      _s2 && _s2.add(l);
                    }
                  } else e.adoptedStyleSheets.includes(o) || (e.adoptedStyleSheets = [].concat(_toConsumableArray(e.adoptedStyleSheets), [o]));
                  return l;
                }(n.shadowRoot ? n.shadowRoot : n.getRootNode(), t);
              10 & l && (n["s-sc"] = o, n.classList.add(o + "-h"));
            }(e);
            L(e, t), s && (s.map(function (e) {
              return e();
            }), o["s-rc"] = void 0);
            _t6 = null !== (l = o["s-p"]) && void 0 !== l ? l : [], _n2 = function _n2() {
              return N(e);
            };
            0 === _t6.length ? _n2() : (Promise.all(_t6).then(_n2), e.i |= 4, _t6.length = 0);
          case 5:
          case "end":
            return _context.stop();
        }
      }, _callee);
    }));
    return function E(_x, _x2, _x3) {
      return _ref3.apply(this, arguments);
    };
  }(),
  L = function L(n, l) {
    try {
      l = l.render(), n.i &= -17, n.i |= 2, function (n, l) {
        var o = n.m,
          s = n.M || r(null, null),
          c = function (e) {
            return e && e.u === u;
          }(l) ? l : i(null, null, l);
        t = o.tagName, c.u = null, c.i |= 4, n.M = c, c.h = s.h = o.shadowRoot || o, e = o["s-sc"], _S(s, c);
      }(n, l);
    } catch (e) {
      K(e, n.m);
    }
    return null;
  },
  N = function N(e) {
    var t = e.m,
      n = e.g,
      l = e.v;
    64 & e.i || (e.i |= 64, H(t), F(n, "componentDidLoad"), e.k(t), l || A()), e.C(t), e.$ && (e.$(), e.$ = void 0), 512 & e.i && ue(function () {
      return k(e, !1);
    }), e.i &= -517;
  },
  T = function T(e) {
    {
      var _t7 = B(e),
        _n3 = _t7.m.isConnected;
      return _n3 && 2 == (18 & _t7.i) && k(_t7, !1), _n3;
    }
  },
  A = function A() {
    H(ee.documentElement), ue(function () {
      return d(Z, "appload", {
        detail: {
          namespace: "ionicpwaelements"
        }
      });
    });
  },
  F = function F(e, t, n) {
    if (e && e[t]) try {
      return e[t](n);
    } catch (e) {
      K(e);
    }
  },
  H = function H(e) {
    return e.classList.add("hydrated");
  },
  R = function R(e, t, n) {
    if (t.P) {
      var l = Object.entries(t.P),
        _o3 = e.prototype;
      if (l.map(function (_ref4) {
        var _ref5 = _slicedToArray(_ref4, 2),
          e = _ref5[0],
          _ref5$ = _slicedToArray(_ref5[1], 1),
          l = _ref5$[0];
        31 & l || 2 & n && 32 & l ? Object.defineProperty(_o3, e, {
          get: function get() {
            var _this = this;
            return function (e, t) {
              return B(_this).L.get(t);
            }(0, e);
          },
          set: function set(n) {
            (function (e, t, n, l) {
              var o = B(e),
                c = o.L.get(t),
                i = o.i,
                r = o.g;
              n = function (e, t) {
                return null == e || s(e) ? e : 4 & t ? "false" !== e && ("" === e || !!e) : 2 & t ? parseFloat(e) : 1 & t ? e + "" : e;
              }(n, l.P[t][0]), 8 & i && void 0 !== c || n === c || Number.isNaN(c) && Number.isNaN(n) || (o.L.set(t, n), r && 2 == (18 & i) && k(o, !1));
            })(this, e, n, t);
          },
          configurable: !0,
          enumerable: !0
        }) : 1 & n && 64 & l && Object.defineProperty(_o3, e, {
          value: function value() {
            for (var _len2 = arguments.length, t = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
              t[_key2] = arguments[_key2];
            }
            var n = B(this);
            return n.N.then(function () {
              var _n$g;
              return (_n$g = n.g)[e].apply(_n$g, t);
            });
          }
        });
      }), 1 & n) {
        var _t8 = new Map();
        _o3.attributeChangedCallback = function (e, n, l) {
          var _this2 = this;
          te.jmp(function () {
            var n = _t8.get(e);
            if (_this2.hasOwnProperty(n)) l = _this2[n], delete _this2[n];else if (_o3.hasOwnProperty(n) && "number" == typeof _this2[n] && _this2[n] == l) return;
            _this2[n] = (null !== l || "boolean" != typeof _this2[n]) && l;
          });
        }, e.observedAttributes = l.filter(function (_ref6) {
          var _ref7 = _slicedToArray(_ref6, 2),
            e = _ref7[0],
            t = _ref7[1];
          return 15 & t[0];
        }).map(function (_ref8) {
          var _ref9 = _slicedToArray(_ref8, 2),
            e = _ref9[0],
            n = _ref9[1];
          var l = n[1] || e;
          return _t8.set(l, e), l;
        });
      }
    }
    return e;
  },
  U = function U(e) {
    var t = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};
    var n;
    var l = [],
      o = t.exclude || [],
      s = Z.customElements,
      i = ee.head,
      r = i.querySelector("meta[charset]"),
      u = ee.createElement("style"),
      a = [];
    var f,
      d = !0;
    Object.assign(te, t), te.T = new URL(t.resourcesUrl || "./", ee.baseURI).href, e.map(function (e) {
      e[1].map(function (t) {
        var n = {
          i: t[0],
          p: t[1],
          P: t[2],
          A: t[3]
        };
        n.P = t[2], n.A = t[3];
        var c = n.p,
          i = /*#__PURE__*/function (_HTMLElement) {
            function i(e) {
              var _this3;
              _classCallCheck(this, i);
              _this3 = _callSuper(this, i, [e]), I(e = _assertThisInitialized(_this3), n), 1 & n.i && e.attachShadow({
                mode: "open"
              });
              return _this3;
            }
            _inherits(i, _HTMLElement);
            return _createClass(i, [{
              key: "connectedCallback",
              value: function connectedCallback() {
                var _this4 = this;
                f && (clearTimeout(f), f = null), d ? a.push(this) : te.jmp(function () {
                  return function (e) {
                    if (0 == (1 & te.i)) {
                      var _t9 = B(e),
                        _n4 = _t9.S,
                        _l3 = function _l3() {};
                      if (1 & _t9.i) W(e, _t9, _n4.A);else {
                        _t9.i |= 1;
                        {
                          var _n5 = e;
                          for (; _n5 = _n5.parentNode || _n5.host;) if (_n5["s-p"]) {
                            M(_t9, _t9.v = _n5);
                            break;
                          }
                        }
                        _n4.P && Object.entries(_n4.P).map(function (_ref10) {
                          var _ref11 = _slicedToArray(_ref10, 2),
                            t = _ref11[0],
                            _ref11$ = _slicedToArray(_ref11[1], 1),
                            n = _ref11$[0];
                          if (31 & n && e.hasOwnProperty(t)) {
                            var _n6 = e[t];
                            delete e[t], e[t] = _n6;
                          }
                        }), function () {
                          var _ref12 = _asyncToGenerator(/*#__PURE__*/_regeneratorRuntime().mark(function _callee2(e, t, n, l, o) {
                            var _e3, _e4, _e5, _t10, _l4, s, c;
                            return _regeneratorRuntime().wrap(function _callee2$(_context2) {
                              while (1) switch (_context2.prev = _context2.next) {
                                case 0:
                                  if (!(0 == (32 & t.i))) {
                                    _context2.next = 14;
                                    break;
                                  }
                                  t.i |= 32;
                                  if (!(o = X(n)).then) {
                                    _context2.next = 8;
                                    break;
                                  }
                                  _e3 = function _e3() {};
                                  _context2.next = 6;
                                  return o;
                                case 6:
                                  o = _context2.sent;
                                  _e3();
                                case 8:
                                  o.isProxied || (R(o, n, 2), o.isProxied = !0);
                                  _e4 = function _e4() {};
                                  t.i |= 8;
                                  try {
                                    new o(t);
                                  } catch (e) {
                                    K(e);
                                  }
                                  t.i &= -9, _e4();
                                  if (o.style) {
                                    _e5 = o.style;
                                    _t10 = m(n);
                                    if (!Y.has(_t10)) {
                                      _l4 = function _l4() {};
                                      (function (e, t, n) {
                                        var l = Y.get(e);
                                        le && n ? (l = l || new CSSStyleSheet(), "string" == typeof l ? l = t : l.replaceSync(t)) : l = t, Y.set(e, l);
                                      })(_t10, _e5, !!(1 & n.i)), _l4();
                                    }
                                  }
                                case 14:
                                  s = t.v, c = function c() {
                                    return k(t, !0);
                                  };
                                  s && s["s-rc"] ? s["s-rc"].push(c) : c();
                                case 16:
                                case "end":
                                  return _context2.stop();
                              }
                            }, _callee2);
                          }));
                          return function (_x4, _x5, _x6, _x7, _x8) {
                            return _ref12.apply(this, arguments);
                          };
                        }()(0, _t9, _n4);
                      }
                      _l3();
                    }
                  }(_this4);
                });
              }
            }, {
              key: "disconnectedCallback",
              value: function disconnectedCallback() {
                var _this5 = this;
                te.jmp(function () {
                  return function () {
                    if (0 == (1 & te.i)) {
                      var _e6 = B(_this5),
                        _t11 = _e6.g;
                      _e6.F && (_e6.F.map(function (e) {
                        return e();
                      }), _e6.F = void 0), F(_t11, "disconnectedCallback");
                    }
                  }();
                });
              }
            }, {
              key: "componentOnReady",
              value: function componentOnReady() {
                return B(this).H;
              }
            }]);
          }(/*#__PURE__*/_wrapNativeSuper(HTMLElement));
        n.R = e[0], o.includes(c) || s.get(c) || (l.push(c), s.define(c, R(i, n, 1)));
      });
    });
    {
      u.innerHTML = l + "{visibility:hidden}.hydrated{visibility:inherit}", u.setAttribute("data-styles", "");
      var _e7 = null !== (n = te.O) && void 0 !== n ? n : c(ee);
      null != _e7 && u.setAttribute("nonce", _e7), i.insertBefore(u, r ? r.nextSibling : i.firstChild);
    }
    d = !1, a.length ? a.map(function (e) {
      return e.connectedCallback();
    }) : te.jmp(function () {
      return f = setTimeout(A, 30);
    });
  },
  W = function W(e, t, n) {
    n && n.map(function (_ref13) {
      var _ref14 = _slicedToArray(_ref13, 3),
        n = _ref14[0],
        l = _ref14[1],
        o = _ref14[2];
      var s = D(e, n),
        c = q(t, o),
        i = V(n);
      te.ael(s, l, c, i), (t.F = t.F || []).push(function () {
        return te.rel(s, l, c, i);
      });
    });
  },
  q = function q(e, t) {
    return function (n) {
      try {
        256 & e.i ? e.g[t](n) : (e.j = e.j || []).push([t, n]);
      } catch (e) {
        K(e);
      }
    };
  },
  D = function D(e, t) {
    return 16 & t ? ee.body : e;
  },
  V = function V(e) {
    return 0 != (2 & e);
  },
  _ = function _(e) {
    return te.O = e;
  },
  z = new WeakMap(),
  B = function B(e) {
    return z.get(e);
  },
  G = function G(e, t) {
    return z.set(t.g = e, t);
  },
  I = function I(e, t) {
    var n = {
      i: 0,
      m: e,
      S: t,
      L: new Map()
    };
    return n.N = new Promise(function (e) {
      return n.C = e;
    }), n.H = new Promise(function (e) {
      return n.k = e;
    }), e["s-p"] = [], e["s-rc"] = [], W(e, n, t.A), z.set(e, n);
  },
  J = function J(e, t) {
    return t in e;
  },
  K = function K(e, t) {
    return (0, console.error)(e, t);
  },
  Q = new Map(),
  X = function X(e) {
    var t = e.p.replace(/-/g, "_"),
      n = e.R,
      l = Q.get(n);
    return l ? l[t] : import("./".concat(n, ".entry.js")).then(function (e) {
      return Q.set(n, e), e[t];
    }, K);
    /*!__STENCIL_STATIC_IMPORT_SWITCH__*/
  },
  Y = new Map(),
  Z = "undefined" != typeof window ? window : {},
  ee = Z.document || {
    head: {}
  },
  te = {
    i: 0,
    T: "",
    jmp: function jmp(e) {
      return e();
    },
    raf: function raf(e) {
      return requestAnimationFrame(e);
    },
    ael: function ael(e, t, n, l) {
      return e.addEventListener(t, n, l);
    },
    rel: function rel(e, t, n, l) {
      return e.removeEventListener(t, n, l);
    },
    ce: function ce(e, t) {
      return new CustomEvent(e, t);
    }
  },
  ne = function ne(e) {
    return Promise.resolve(e);
  },
  le = function () {
    try {
      return new CSSStyleSheet(), "function" == typeof new CSSStyleSheet().replaceSync;
    } catch (e) {}
    return !1;
  }(),
  oe = [],
  se = [],
  ce = function ce(e, t) {
    return function (n) {
      e.push(n), l || (l = !0, t && 4 & te.i ? ue(_re) : te.raf(_re));
    };
  },
  ie = function ie(e) {
    for (var _t12 = 0; _t12 < e.length; _t12++) try {
      e[_t12](performance.now());
    } catch (e) {
      K(e);
    }
    e.length = 0;
  },
  _re = function re() {
    ie(oe), ie(se), (l = oe.length > 0) && te.raf(_re);
  },
  ue = function ue(e) {
    return ne().then(e);
  },
  ae = ce(se, !0);
export { u as H, U as b, f as c, T as f, a as g, i as h, ne as p, G as r, _ as s };
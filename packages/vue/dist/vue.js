var Vue = (function (exports) {
    'use strict';

    /******************************************************************************
    Copyright (c) Microsoft Corporation.

    Permission to use, copy, modify, and/or distribute this software for any
    purpose with or without fee is hereby granted.

    THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
    REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
    AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
    INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
    LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
    OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
    PERFORMANCE OF THIS SOFTWARE.
    ***************************************************************************** */
    /* global Reflect, Promise, SuppressedError, Symbol, Iterator */


    function __read(o, n) {
        var m = typeof Symbol === "function" && o[Symbol.iterator];
        if (!m) return o;
        var i = m.call(o), r, ar = [], e;
        try {
            while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
        }
        catch (error) { e = { error: error }; }
        finally {
            try {
                if (r && !r.done && (m = i["return"])) m.call(i);
            }
            finally { if (e) throw e.error; }
        }
        return ar;
    }

    function __spreadArray(to, from, pack) {
        if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
            if (ar || !(i in from)) {
                if (!ar) ar = Array.prototype.slice.call(from, 0, i);
                ar[i] = from[i];
            }
        }
        return to.concat(ar || Array.prototype.slice.call(from));
    }

    typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
        var e = new Error(message);
        return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
    };

    var targetMap = new WeakMap();
    //创建effect函数（将普通函数封装成自动收集和自动触发的函数）
    function effect(fn, options) {
        var effect = new ReactiveEffect(fn);
        //当options存在时，将options的属性赋值给effect实例
        if (options) {
            Object.assign(effect, options);
        }
        if (!options || !options.lazy) {
            effect.run();
        }
    }
    //创建当前激活的effect，方便后续正确追踪当前响应式数据
    var activeEffect;
    var ReactiveEffect = /** @class */ (function () {
        function ReactiveEffect(fn, scheduler) {
            if (scheduler === void 0) { scheduler = null; }
            this.fn = fn;
            this.scheduler = scheduler;
            this.fn = fn;
        }
        ReactiveEffect.prototype.run = function () {
            activeEffect = this; //将当前effect实例赋值给全局变量
            return this.fn();
        };
        return ReactiveEffect;
    }());
    /**
     * 收集依赖
     * 根本目的就是通过target找到对应的响应式对象(Map)
     * 通过key找到对应的effect实例集合(Set)
     */
    function track(target, key) {
        if (!activeEffect)
            return;
        var depMap = targetMap.get(target);
        if (!depMap) {
            targetMap.set(target, (depMap = new Map()));
        }
        var dep = depMap.get(key);
        if (!dep) {
            depMap.set(key, (dep = new Set()));
        }
        dep.add(activeEffect);
    }
    /**
     * 触发依赖
     * 根本目的是使用targetMap获取对应target的map对象，
     * 使用map通过key获取对应的effect实例并执行其run函数
     * @param target
     * @param key
     * @returns
     */
    function trigger(target, key) {
        var depMap = targetMap.get(target);
        if (!depMap)
            return;
        var dep = depMap.get(key);
        if (!dep)
            return;
        var effects = __spreadArray([], __read(dep), false);
        effects.forEach(function (effect) {
            effect.run();
        });
    }
    function trackEffects(dep) {
        // activeEffect! ： 断言 activeEffect 不为 null
        dep.add(activeEffect);
    }
    function triggerEffects(dep) {
        var effects = __spreadArray([], __read(dep), false);
        //computed的缓存属性：在effect实例中每次.value的时候都会触发triggerRefValue函数，而triggerRefValue函数中会触发triggerEffects函数，而triggerEffects函数中会触发triggerEffect函数，而triggerEffect函数中会触发triggerRefValue函数，从而形成死循环
        // 解决办法：在triggerEffects函数中先触发computed的effect，再触发普通的effect
        effects.forEach(function (effect) {
            if (effect.computed) {
                triggerEffect(effect);
            }
        });
        effects.forEach(function (effect) {
            if (!effect.computed) {
                triggerEffect(effect);
            }
        });
    }
    function triggerEffect(effect) {
        if (effect.scheduler) {
            effect.scheduler();
        }
        else {
            effect.run();
        }
    }

    var get = createGetter();
    function createGetter() {
        return function get(target, key, receiver) {
            var res = Reflect.get(target, key, receiver);
            //进行依赖收集
            track(target, key);
            return res;
        };
    }
    var set = createSetter();
    function createSetter() {
        return function set(target, key, value, receiver) {
            var res = Reflect.set(target, key, value, receiver);
            // 触发依赖 更新value
            trigger(target, key);
            return res;
        };
    }
    var reactiveHandlers = {
        get: get,
        set: set,
    };

    function isObject(value) {
        return value !== null && typeof value === 'object';
    }
    function hasChanged(newValue, oldValue) {
        return !Object.is(newValue, oldValue);
    }
    function isString(value) {
        return value !== null && typeof value === 'string';
    }
    function isFunction(value) {
        return value !== null && typeof value === 'function';
    }
    function isArray(value) {
        return Array.isArray(value);
    }
    var onRE = /^on[A-Z]/;
    var isOn = function (key) { return onRE.test(key); };

    var reactiveMap = new WeakMap();
    function reactive(target) {
        return createReactiveObject(target, reactiveHandlers, reactiveMap);
    }
    function createReactiveObject(target, baseHandlers, proxyMap) {
        var existingProxy = proxyMap.get(target);
        if (existingProxy) {
            return existingProxy;
        }
        var proxy = new Proxy(target, baseHandlers);
        proxyMap.set(target, proxy);
        return proxy;
    }
    //将value转换为reactive
    function toReactive(value) {
        return isObject(value) ? reactive(value) : value;
    }

    var createDep = function (effects) {
        return new Set(effects);
    };

    function ref(value) {
        return createRef(value, false);
    }
    function createRef(value, shallow) {
        if (isRef(value)) {
            return value;
        }
        return new RefImpl(value, shallow);
    }
    var RefImpl = /** @class */ (function () {
        function RefImpl(value, shallow) {
            this.__v_isRef = true;
            this._value = shallow ? value : toReactive(value);
            this._rawValue = value;
        }
        Object.defineProperty(RefImpl.prototype, "value", {
            get: function () {
                trackRefValue(this);
                return this._value;
            },
            set: function (newVal) {
                if (hasChanged(newVal, this._rawValue)) {
                    this._rawValue = newVal;
                    this._value = toReactive(newVal);
                    triggerRefValue(this);
                }
            },
            enumerable: false,
            configurable: true
        });
        return RefImpl;
    }());
    function trackRefValue(ref) {
        if (activeEffect) {
            trackEffects(ref.dep || (ref.dep = createDep()));
        }
    }
    function triggerRefValue(ref) {
        if (ref.dep) {
            triggerEffects(ref.dep);
        }
    }
    // 判断是否是ref
    function isRef(value) {
        return !!(value && value.__v_isRef);
    }

    function computed(getterOrOptions) {
        var getter;
        if (typeof getterOrOptions === 'function') {
            getter = getterOrOptions;
        }
        var cRef = new ComputedRefImpl(getter);
        return cRef;
    }
    var ComputedRefImpl = /** @class */ (function () {
        function ComputedRefImpl(getter) {
            var _this = this;
            this.__v_isRef = true; //标识当前实例是一个ref对象
            this._dirty = true; //标识当前值是否需要重新计算
            this.effect = new ReactiveEffect(getter, function () {
                if (!_this._dirty) {
                    _this._dirty = true;
                    triggerRefValue(_this);
                }
            });
            this.effect.computed = this;
        }
        Object.defineProperty(ComputedRefImpl.prototype, "value", {
            get: function () {
                // 依赖收集
                trackRefValue(this);
                if (this._dirty) {
                    this._dirty = false;
                    this._value = this.effect.run();
                }
                this._value = this.effect.run();
                return this._value;
            },
            enumerable: false,
            configurable: true
        });
        return ComputedRefImpl;
    }());

    var isFlushPending = false;
    var pendingPreFlushCbs = [];
    function queuePreFlushCb(cb) {
        queueCb(cb, pendingPreFlushCbs);
    }
    function queueCb(cb, pendingQueue) {
        pendingQueue === null || pendingQueue === void 0 ? void 0 : pendingQueue.push(cb);
        queueFlush();
    }
    function queueFlush() {
        if (!isFlushPending) {
            isFlushPending = true;
            Promise.resolve().then(flushJobs);
        }
    }
    function flushJobs() {
        isFlushPending = false;
        flushPreFlushCbs();
    }
    function flushPreFlushCbs() {
        if (pendingPreFlushCbs.length) {
            var activePreFlushCbs = __spreadArray([], __read(new Set(pendingPreFlushCbs)), false);
            pendingPreFlushCbs.length = 0;
            // 执行
            for (var i = 0; i < activePreFlushCbs.length; i++) {
                activePreFlushCbs[i]();
            }
        }
    }

    /**
     * 规范化 class 类，处理 class 的增强
     */
    function normalizeClass(value) {
        var res = '';
        // 判断是否为 string，如果是 string 就不需要专门处理
        if (isString(value)) {
            res = value;
        }
        // 额外的数组增强。官方案例：https://cn.vuejs.org/guide/essentials/class-and-style.html#binding-to-arrays
        else if (isArray(value)) {
            // 循环得到数组中的每个元素，通过 normalizeClass 方法进行迭代处理
            for (var i = 0; i < value.length; i++) {
                var normalized = normalizeClass(value[i]);
                if (normalized) {
                    res += normalized + ' ';
                }
            }
        }
        // 额外的对象增强。官方案例：https://cn.vuejs.org/guide/essentials/class-and-style.html#binding-html-classes
        else if (isObject(value)) {
            // for in 获取到所有的 key，这里的 key（name） 即为 类名。value 为 boolean 值
            for (var name_1 in value) {
                // 把 value 当做 boolean 来看，拼接 name
                if (value[name_1]) {
                    res += name_1 + ' ';
                }
            }
        }
        // 去左右空格
        return res.trim();
    }

    var Fragment = Symbol('Fragment');
    var Text$1 = Symbol('Text');
    var Comment$1 = Symbol('Comment');
    function isVNode(value) {
        return value ? value.__v_isVNode : false;
    }
    function createVNode(type, props, children) {
        var shapeFlag = isString(type)
            ? 1 /* ShapeFlags.ELEMENT */
            : isObject(type)
                ? 4 /* ShapeFlags.STATEFUL_COMPONENT */
                : 0;
        // 处理 children 类型，补充 shapeFlag
        if (isString(children)) {
            shapeFlag |= 8 /* ShapeFlags.TEXT_CHILDREN */;
        }
        else if (Array.isArray(children)) {
            shapeFlag |= 16 /* ShapeFlags.ARRAY_CHILDREN */;
        }
        if (props) {
            var klass = props.class; props.style;
            if (klass && !isString(klass)) {
                props.class = normalizeClass(klass);
            }
        }
        return createBaseVNode(type, props, children, shapeFlag);
    }
    /**
     *
     * @param type 元素类型
     * @param props 属性
     * @param children  子节点
     * @param shapeFlag  节点类型
     * @returns
     */
    function createBaseVNode(type, props, children, shapeFlag) {
        var vnode = {
            type: type,
            key: (props === null || props === void 0 ? void 0 : props.key) || null,
            props: props,
            children: children,
            shapeFlag: shapeFlag,
            __v_isVNode: true,
        };
        console.log(vnode);
        return vnode;
    }
    function isSameVNode(n1, n2) {
        return n1.type === n2.type && n1.key === n2.key;
    }

    /**
     *
     * @param type 节点类型
     * @param props 属性对象
     * @param children 子节点（可选，可能是字符串、VNode、数组）
     * @returns
     */
    function h(type, props, children) {
        var length = arguments.length;
        // 只有 2 个参数时，需要判断第二个是 props 还是 children
        if (length === 2) {
            // 当传入的第二个参数是对象且不是数组时，
            // 它可能是 props，也有可能是单个 VNode 作为 children
            if (isObject(props) && !Array.isArray(props)) {
                // 如果它本身已经是一个 VNode，则当成单个子节点
                if (isVNode(props)) {
                    return createVNode(type, null, [props]);
                }
                // 否则当成 props 传入，children 默认为空
                return createVNode(type, props);
            }
            else {
                // 传入的第二个参数不是对象（字符串、VNode、数组…），当作 children
                return createVNode(type, null, props);
            }
        }
        else {
            // 多于 2 个参数时，把第三及以后的参数都当成子节点
            if (length > 3) {
                children = Array.prototype.slice.call(arguments, 2);
            }
            else if (length === 3 && isVNode(children)) {
                // 参数正好 3 个，且第三个已经是 VNode，把它包成数组
                children = [children];
            }
            // 其余情况，直接把 props、children 传给 createVNode
            return createVNode(type, props, children);
        }
    }

    /**
     * 解析 render 函数的返回值
     */
    function renderComponentRoot(instance) {
        var vnode = instance.vnode, render = instance.render, data = instance.data;
        var result;
        try {
            // 解析到状态组件
            if (vnode.shapeFlag & 4 /* ShapeFlags.STATEFUL_COMPONENT */) {
                // 获取到 result 返回值，如果 render 中使用了 this，则需要修改 this 指向
                result = normalizeVNode(render.call(data));
            }
        }
        catch (err) {
            console.error(err);
        }
        return result;
    }
    /**
     * 标准化 VNode
     */
    function normalizeVNode(child) {
        if (typeof child === 'object') {
            return cloneIfMounted(child);
        }
        else if (typeof child === 'number') {
            // 数字类型直接创建元素节点，将数字作为children
            return createVNode('div', null, child);
        }
        else {
            return createVNode(Text$1, null, String(child));
        }
    }
    /**
     * clone VNode
     */
    function cloneIfMounted(child) {
        return child;
    }

    /**
     * 注册 hook
     */
    function injectHook(type, hook, target) {
        // 将 hook 注册到 组件实例中
        if (target) {
            target[type] = hook;
            return hook;
        }
    }
    /**
     * 创建一个指定的 hook
     * @param lifecycle 指定的 hook enum
     * @returns 注册 hook 的方法
     */
    var createHook = function (lifecycle) {
        return function (hook, target) { return injectHook(lifecycle, hook, target); };
    };
    var onBeforeMount = createHook("bm" /* LifecycleHooks.BEFORE_MOUNT */);
    var onMounted = createHook("m" /* LifecycleHooks.MOUNTED */);

    var uid = 0;
    function createComponentInstance(vnode) {
        var instance = {
            uid: uid++,
            vnode: vnode,
            type: vnode.type,
            subTree: null,
            effect: null,
            update: null,
            render: null,
            data: null,
            setupState: null,
            isMounted: false,
            bc: null,
            c: null,
            bm: null,
            m: null,
        };
        return instance;
    }
    //设置组件实例
    function setupComponent(instance) {
        var setup = instance.type.setup;
        if (setup) {
            var setupResult = setup();
            handleSetupResult(instance, setupResult);
        }
        else {
            finishComponentSetup(instance);
        }
    }
    function handleSetupResult(instance, setupResult) {
        if (isFunction(setupResult)) {
            instance.render = setupResult;
        }
        finishComponentSetup(instance);
    }
    function finishComponentSetup(instance) {
        var Component = instance.type;
        if (!instance.render) {
            instance.render = Component.render;
        }
        //
        applyOptions(instance);
    }
    //
    function applyOptions(instance) {
        var _a = instance.type, dataOptions = _a.data, beforeCreate = _a.beforeCreate, created = _a.created, beforeMount = _a.beforeMount, mounted = _a.mounted;
        if (beforeCreate) {
            callHook(beforeCreate, instance.data);
        }
        if (dataOptions) {
            var data = dataOptions();
            if (isObject(data)) {
                instance.data = reactive(data);
            }
        }
        if (created) {
            callHook(created, instance.data);
        }
        function registerLifecycleHook(register, hook) {
            register(hook === null || hook === void 0 ? void 0 : hook.bind(instance.data), instance);
        }
        registerLifecycleHook(onBeforeMount, beforeMount);
        registerLifecycleHook(onMounted, mounted);
    }
    function callHook(hook, proxy) {
        hook.bind(proxy)();
    }

    function createRenderer(options) {
        return baseCreateRenderer(options);
    }
    // 定义一个函数，用于创建渲染器,这个函数接收一个RendererOptions对象作为参数，返回一个渲染器函数,这个渲染器函数接收一个vnode作为参数，用于将vnode渲染到页面上,这个渲染器函数内部会调用baseCreateRenderer函数来创建一个渲染器,这个渲染器函数会根据vnode的类型来调用不同的渲染函数，比如如果是文本节点，就会调用setElementText函数来设置文本内容，如果是元素节点，就会调用createElement函数来创建元素，然后调用insert函数将元素插入到页面上
    function baseCreateRenderer(options) {
        var hostInsert = options.insert, hostCreateElement = options.createElement, hostSetElementText = options.setElementText, hostPatchProp = options.patchProp, hostRemove = options.remove, hostCreateText = options.createText, hostSetText = options.setText, hostCreateComment = options.createComment;
        /**
         * processElement 函数用于处理元素节点的挂载和更新
         * 在 patch 函数中，当 vnode 的类型为 element 时会被调用
         * 具体来说，当 vnode.shapeFlag & ShapeFlags.ELEMENT 为真时会执行此函数
         *
         * 该函数的主要职责:
         * 1. 如果是首次渲染(oldVNode 为 null)，则调用 mountElement 进行挂载
         * 2. 如果是更新(oldVNode 存在)，则调用 patchElement 进行更新
         *
         * @param oldVNode - 旧的虚拟节点
         * @param newVNode - 新的虚拟节点
         * @param container - 容器元素
         * @param anchor - 插入位置的参考节点
         */
        var processElement = function (oldVNode, newVNode, container, anchor) {
            //通过oldValue判断是否是初次渲染
            if (oldVNode == null) {
                mountElement(newVNode, container, anchor);
            }
            else {
                //更新
                patchElement(oldVNode, newVNode);
            }
        };
        //挂载元素
        var mountElement = function (vnode, container, anchor) {
            var type = vnode.type, props = vnode.props, shapeFlag = vnode.shapeFlag;
            //1.创建el
            var el = (vnode.el = hostCreateElement(type));
            //2.设置文本
            if (shapeFlag & 8 /* ShapeFlags.TEXT_CHILDREN */) {
                hostSetElementText(el, vnode.children);
            }
            else if (shapeFlag & 16 /* ShapeFlags.ARRAY_CHILDREN */) {
                mountChildren(vnode.children, el, null);
            }
            //3.处理props
            if (props) {
                for (var key in props) {
                    hostPatchProp(el, key, null, props[key]);
                }
            }
            //4.挂载
            hostInsert(el, container, anchor);
        };
        //更新元素
        var patchElement = function (oldVNode, newVNode) {
            var el = (newVNode.el = oldVNode.el);
            //更新props
            var oldProps = oldVNode.props || {};
            var newProps = newVNode.props || {};
            //更新子节点
            patchChildren(oldVNode, newVNode, el, null);
            //更新props
            patchProps(el, newVNode, oldProps, newProps);
        };
        var patchChildren = function (oldVNode, newVNode, container, anchor) {
            var c1 = oldVNode && oldVNode.children;
            var preShapeFlag = oldVNode ? oldVNode.shapeFlag : 0;
            var c2 = newVNode && newVNode.children;
            var shapeFlag = newVNode.shapeFlag;
            //如果新的子节点是文本节点,
            if (shapeFlag & 8 /* ShapeFlags.TEXT_CHILDREN */) {
                //如果旧的子节点是文本节点,则更新文本内容
                if (c1 !== c2) {
                    //更新文本内容
                    hostSetElementText(container, c2);
                }
            }
            else {
                //如果新的子节点是数组
                if (preShapeFlag & 16 /* ShapeFlags.ARRAY_CHILDREN */) {
                    if (shapeFlag & 16 /* ShapeFlags.ARRAY_CHILDREN */) {
                        //如果旧的子节点和新的子节点都是数组,则diff
                        patchKeyedChildren(c1, c2, container, anchor);
                    }
                }
                else {
                    if (shapeFlag & 8 /* ShapeFlags.TEXT_CHILDREN */) {
                        //如果新的子节点是文本节点,则更新文本内容
                        hostSetElementText(container, c2);
                    }
                }
            }
        };
        var patchKeyedChildren = function (oldChildren, newChildren, container, parentAnchor) {
            var i = 0; //旧子节点的索引
            var e1 = oldChildren.length - 1; //旧子节点的最后一个索引
            var e2 = newChildren.length - 1; //新子节点的最后一个索引
            //1.从头部开始比较(目的是找到新旧子节点中相同的节点,并进行patch,如果找到相同的节点,则停止比较,否则继续比较)
            while (i <= e1 && i <= e2) {
                var newVNode = newChildren[i];
                var oldVNode = oldChildren[i];
                if (isSameVNode(newVNode, oldVNode)) {
                    patch(oldVNode, newVNode, container, parentAnchor);
                }
                else {
                    break;
                }
                i++;
            }
            //2.从尾部开始比较(1. 2.两种情况是在新旧节点数量相同的情况下进行比较)
            while (i <= e1 && i <= e2) {
                var newVNode = newChildren[e2];
                var oldVNode = oldChildren[e1];
                if (isSameVNode(newVNode, oldVNode)) {
                    patch(oldVNode, newVNode, container, parentAnchor);
                }
                else {
                    break;
                }
                e2--;
                e1--;
            }
            //3.当新节点数量大于旧节点数量,则挂载新的节点
            if (i > e1) {
                while (i <= e2) {
                    var newVNode = newChildren[e2];
                    var anchor = newChildren[e2 + 1] ? newChildren[e2 + 1].el : null; //
                    patch(null, newVNode, container, anchor);
                    e2--;
                }
            }
            else if (i > e2) {
                //4.当旧节点数量大于新节点数量,则卸载旧的节点
                while (i <= e1) {
                    unmount(oldChildren[i]);
                    i++;
                }
            }
            else {
                // 旧子节点的开始索引：oldChildrenStart
                var oldStartIndex = i;
                // 新子节点的开始索引：newChildrenStart
                var newStartIndex = i;
                // 5.1 创建一个 <key（新节点的 key）:index（新节点的位置）> 的 Map 对象 keyToNewIndexMap。通过该对象可知：新的 child（根据 key 判断指定 child） 更新后的位置（根据对应的 index 判断）在哪里
                var keyToNewIndexMap = new Map();
                // 通过循环为 keyToNewIndexMap 填充值（s2 = newChildrenStart; e2 = e2）
                for (i = newStartIndex; i <= e2; i++) {
                    // 从 newChildren 中根据开始索引获取每一个 child（c2 = newChildren）
                    var nextChild = normalizeVNode(newChildren[i]);
                    // child 必须存在 key（这也是为什么 v-for 必须要有 key 的原因）
                    if (nextChild.key != null) {
                        // 把 key 和 对应的索引，放到 keyToNewIndexMap 对象中
                        keyToNewIndexMap.set(nextChild.key, i);
                    }
                }
                // 5.2 循环 oldChildren ，并尝试进行 patch（打补丁）或 unmount（删除）旧节点
                var j 
                // 记录已经修复的新节点数量
                = void 0;
                // 记录已经修复的新节点数量
                var patched = 0;
                // 新节点待修补的数量 = e2 - newChildrenStart + 1
                var toBePatched = e2 - newStartIndex + 1;
                // 标记位：节点是否需要移动
                var moved = false;
                // 配合 moved 进行使用，它始终保存当前最大的 index 值
                var maxNewIndexSoFar = 0;
                // 创建一个 Array 的对象，用来确定最长递增子序列。它的下标表示：《新节点的下标（newIndex），不计算已处理的节点。即：n-c 被认为是 0》，元素表示：《对应旧节点的下标（oldIndex），永远 +1》
                // 但是，需要特别注意的是：oldIndex 的值应该永远 +1 （ 因为 0 代表了特殊含义，他表示《新节点没有找到对应的旧节点，此时需要新增新节点》）。即：旧节点下标为 0， 但是记录时会被记录为 1
                var newIndexToOldIndexMap = new Array(toBePatched);
                // 遍历 toBePatched ，为 newIndexToOldIndexMap 进行初始化，初始化时，所有的元素为 0
                for (i = 0; i < toBePatched; i++)
                    newIndexToOldIndexMap[i] = 0;
                // 遍历 oldChildren（s1 = oldChildrenStart; e1 = e1），获取旧节点，如果当前 已经处理的节点数量 > 待处理的节点数量，那么就证明：《所有的节点都已经更新完成，剩余的旧节点全部删除即可》
                for (i = oldStartIndex; i <= e1; i++) {
                    // 获取旧节点
                    var prevChild = oldChildren[i];
                    // 如果当前 已经处理的节点数量 > 待处理的节点数量，那么就证明：《所有的节点都已经更新完成，剩余的旧节点全部删除即可》
                    if (patched >= toBePatched) {
                        // 所有的节点都已经更新完成，剩余的旧节点全部删除即可
                        unmount(prevChild);
                        continue;
                    }
                    // 新节点需要存在的位置，需要根据旧节点来进行寻找（包含已处理的节点。即：n-c 被认为是 1）
                    var newIndex 
                    // 旧节点的 key 存在时
                    = void 0;
                    // 旧节点的 key 存在时
                    if (prevChild.key != null) {
                        // 根据旧节点的 key，从 keyToNewIndexMap 中可以获取到新节点对应的位置
                        newIndex = keyToNewIndexMap.get(prevChild.key);
                    }
                    else {
                        // 旧节点的 key 不存在（无 key 节点）
                        // 那么我们就遍历所有的新节点，找到《没有找到对应旧节点的新节点，并且该新节点可以和旧节点匹配》，如果能找到，那么 newIndex = 该新节点索引
                        for (j = newStartIndex; j <= e2; j++) {
                            // 找到《没有找到对应旧节点的新节点，并且该新节点可以和旧节点匹配》
                            if (newIndexToOldIndexMap[j - newStartIndex] === 0 &&
                                isSameVNode(prevChild, newChildren[j])) {
                                // 如果能找到，那么 newIndex = 该新节点索引
                                newIndex = j;
                                break;
                            }
                        }
                    }
                    // 最终没有找到新节点的索引，则证明：当前旧节点没有对应的新节点
                    if (newIndex === undefined) {
                        // 此时，直接删除即可
                        unmount(prevChild);
                    }
                    // 没有进入 if，则表示：当前旧节点找到了对应的新节点，那么接下来就是要判断对于该新节点而言，是要 patch（打补丁）还是 move（移动）
                    else {
                        // 为 newIndexToOldIndexMap 填充值：下标表示：《新节点的下标（newIndex），不计算已处理的节点。即：n-c 被认为是 0》，元素表示：《对应旧节点的下标（oldIndex），永远 +1》
                        // 因为 newIndex 包含已处理的节点，所以需要减去 s2（s2 = newChildrenStart）表示：不计算已处理的节点
                        newIndexToOldIndexMap[newIndex - newStartIndex] = i + 1;
                        // maxNewIndexSoFar 会存储当前最大的 newIndex，它应该是一个递增的，如果没有递增，则证明有节点需要移动
                        if (newIndex >= maxNewIndexSoFar) {
                            // 持续递增
                            maxNewIndexSoFar = newIndex;
                        }
                        else {
                            // 没有递增，则需要移动，moved = true
                            moved = true;
                        }
                        // 打补丁
                        patch(prevChild, newChildren[newIndex], container, null);
                        // 自增已处理的节点数量
                        patched++;
                    }
                }
                // 5.3 针对移动和挂载的处理
                // 仅当节点需要移动的时候，我们才需要生成最长递增子序列，否则只需要有一个空数组即可
                var increasingNewIndexSequence = moved
                    ? getSequence(newIndexToOldIndexMap)
                    : [];
                // j >= 0 表示：初始值为 最长递增子序列的最后下标
                // j < 0 表示：《不存在》最长递增子序列。
                j = increasingNewIndexSequence.length - 1;
                // 倒序循环，以便我们可以使用最后修补的节点作为锚点
                for (i = toBePatched - 1; i >= 0; i--) {
                    // nextIndex（需要更新的新节点下标） = newChildrenStart + i
                    var nextIndex = newStartIndex + i;
                    // 根据 nextIndex 拿到要处理的 新节点
                    var nextChild = newChildren[nextIndex];
                    // 获取锚点（是否超过了最长长度）
                    var anchor = nextIndex + 1 < newChildren.length
                        ? newChildren[nextIndex + 1].el
                        : parentAnchor;
                    // 如果 newIndexToOldIndexMap 中保存的 value = 0，则表示：新节点没有用对应的旧节点，此时需要挂载新节点
                    if (newIndexToOldIndexMap[i] === 0) {
                        // 挂载新节点
                        patch(null, nextChild, container, anchor);
                    }
                    // moved 为 true，表示需要移动
                    else if (moved) {
                        // j < 0 表示：不存在 最长递增子序列
                        // i !== increasingNewIndexSequence[j] 表示：当前节点不在最后位置
                        // 那么此时就需要 move （移动）
                        if (j < 0 || i !== increasingNewIndexSequence[j]) {
                            move(nextChild, container, anchor);
                        }
                        else {
                            // j 随着循环递减
                            j--;
                        }
                    }
                }
            }
        };
        var move = function (vnode, container, anchor) {
            var el = vnode.el;
            hostInsert(el, container, anchor);
        };
        var patchProps = function (el, newVNode, oldProps, newProps) {
            if (oldProps === newProps)
                return;
            //如果旧的props和新的props不相等,则更新props
            for (var key in newProps) {
                var prev = oldProps[key];
                var next = newProps[key];
                if (prev !== next) {
                    hostPatchProp(el, key, prev, next);
                }
            }
            //如果旧的props有新的props没有的属性,则删除旧的props
            if (oldProps) {
                for (var key in oldProps) {
                    if (!(key in newProps)) {
                        hostPatchProp(el, key, oldProps[key], null);
                    }
                }
            }
        };
        var processText = function (oldVNode, newVNode, container, anchor) {
            //如果旧的节点不存在,则挂载新的节点
            if (oldVNode == null) {
                newVNode.el = hostCreateText(newVNode.children);
                hostInsert(newVNode.el, container, anchor);
            }
            else {
                //如果旧的节点存在,则更新新的节点
                var el = (newVNode.el = oldVNode.el);
                if (newVNode.children !== oldVNode.children) {
                    hostSetText(el, newVNode.children);
                }
            }
        };
        var processComment = function (oldVNode, newVNode, container, anchor) {
            if (oldVNode == null) {
                newVNode.el = hostCreateComment(newVNode.children);
                hostInsert(newVNode.el, container, anchor);
            }
            else {
                newVNode.el = oldVNode.el;
            }
        };
        var processFragment = function (oldVNode, newVNode, container, anchor) {
            // 如果旧节点不存在，则直接挂载新节点的 children
            if (oldVNode == null) {
                mountChildren(newVNode.children, container, anchor);
            }
            else {
                // 如果旧节点存在，则需要更新 children
                patchChildren(oldVNode, newVNode, container, anchor);
            }
        };
        // 遍历子节点，并调用 patch 函数进行挂载
        // 这里的 children 是一个数组，包含了所有的子节点
        // container 是父容器，anchor 是参考节点，用于确定插入位置
        var mountChildren = function (children, container, anchor) {
            // 如果子节点是数组，则遍历每个子节点进行挂载
            if (Array.isArray(children)) {
                for (var i = 0; i < children.length; i++) {
                    var child = children[i];
                    // 对每个子节点调用 patch 进行挂载
                    // 由于是首次挂载，所以 oldVNode 为 null
                    patch(null, child, container, anchor);
                }
            }
        };
        // 设置组件的渲染效果(真正的渲染组件, 将组件的渲染结果挂载到组件的实例上)
        function setupRenderEffect(instance, vnode, container, anchor) {
            var componentUpdateFn = function () {
                if (!instance.isMounted) {
                    var bm = instance.bm, m = instance.m;
                    if (bm) {
                        bm();
                    }
                    //组件首次挂载
                    var subTree = (instance.subTree = renderComponentRoot(instance));
                    //挂载组件
                    patch(null, subTree, container, anchor);
                    vnode.el = subTree.el;
                    if (m) {
                        m();
                    }
                    instance.isMounted = true;
                }
                else {
                    //组件更新
                    var next = instance.next, vnode_1 = instance.vnode;
                    if (!next) {
                        next = vnode_1;
                    }
                    var nextTree = renderComponentRoot(instance);
                    var prevTree = instance.subTree; // 旧的虚拟节点
                    instance.subTree = nextTree;
                    //打补丁, 更新组件
                    patch(prevTree, nextTree, container, anchor);
                    next.el = nextTree.el;
                }
            };
            var effect = (instance.effect = new ReactiveEffect(componentUpdateFn, function () {
                return queuePreFlushCb(instance.update);
            }));
            var update = (instance.update = effect.run.bind(effect));
            update();
        }
        //挂载组件
        var mountComponent = function (vnode, container, anchor) {
            //1.创建组件实例(包含uid,vnode,type,subTree,effect,update,render等属性的实例)
            var instance = createComponentInstance(vnode);
            //2.设置组件实例
            setupComponent(instance);
            //3.设置组件的渲染效果(真正的渲染组件, 将组件的渲染结果挂载到组件的实例上)
            setupRenderEffect(instance, vnode, container, anchor);
        };
        //更新组件
        var updateComponent = function (oldVNode, newVNode) {
            // 复用旧组件实例
            var instance = (newVNode.component = oldVNode.component);
            // 更新组件的虚拟节点
            instance.vnode = newVNode;
            // 触发组件的更新
            instance.update(); //这里的更新逻辑是在setupRenderEffect中将其与effect的run函数绑定得以执行
        };
        //解析组件
        var processComponent = function (oldVNode, newVNode, container, anchor) {
            if (oldVNode == null) {
                //没有旧节点, 说明是首次挂载
                mountComponent(newVNode, container, anchor);
            }
            else {
                //有旧节点, 说明是更新(本质上是一个卸载和挂载的逻辑)
                updateComponent(oldVNode, newVNode);
            }
        };
        //patch函数, 用于比较新旧节点, 并进行更新
        var patch = function (oldVNode, newVNode, container, anchor) {
            if (anchor === void 0) { anchor = null; }
            if (oldVNode === newVNode)
                return;
            // 检查节点是否相同
            if (oldVNode && !isSameVNode(oldVNode, newVNode)) {
                unmount(oldVNode);
                oldVNode = null;
            }
            var type = newVNode.type, shapeFlag = newVNode.shapeFlag;
            switch (type) {
                case Text:
                    processText(oldVNode, newVNode, container, anchor);
                    break;
                case Comment:
                    processComment(oldVNode, newVNode, container, anchor);
                    break;
                case Fragment:
                    processFragment(oldVNode, newVNode, container, anchor);
                    break;
                default:
                    if (shapeFlag & 1 /* ShapeFlags.ELEMENT */) {
                        processElement(oldVNode, newVNode, container, anchor);
                    }
                    else if (shapeFlag & 6 /* ShapeFlags.COMPONENT */) {
                        processComponent(oldVNode, newVNode, container, anchor);
                    }
            }
        };
        //卸载(当vnode不存在时，调用unmount函数来卸载vnode)
        var unmount = function (vnode) {
            hostRemove(vnode.el);
        };
        var render = function (vnode, container) {
            if (vnode) {
                // 如果vnode存在，则调用patch函数来更新vnode
                patch(container._vnode || null, vnode, container);
                // 保存当前vnode，供下次更新时进行对比
                container._vnode = vnode;
            }
        };
        return {
            render: render,
        };
    }
    function getSequence(arr) {
        // 获取一个数组浅拷贝。注意 p 的元素改变并不会影响 arr
        // p 是一个最终的回溯数组，它会在最终的 result 回溯中被使用
        // 它会在每次 result 发生变化时，记录 result 更新前最后一个索引的值
        var p = arr.slice();
        // 定义返回值（最长递增子序列下标），因为下标从 0 开始，所以它的初始值为 0
        var result = [0];
        var i, j, u, v, c;
        // 当前数组的长度
        var len = arr.length;
        // 对数组中所有的元素进行 for 循环处理，i = 下标
        for (i = 0; i < len; i++) {
            // 根据下标获取当前对应元素
            var arrI = arr[i];
            //
            if (arrI !== 0) {
                // 获取 result 中的最后一个元素，即：当前 result 中保存的最大值的下标
                j = result[result.length - 1];
                // arr[j] = 当前 result 中所保存的最大值
                // arrI = 当前值
                // 如果 arr[j] < arrI 。那么就证明，当前存在更大的序列，那么该下标就需要被放入到 result 的最后位置
                if (arr[j] < arrI) {
                    p[i] = j;
                    // 把当前的下标 i 放入到 result 的最后位置
                    result.push(i);
                    continue;
                }
                // 不满足 arr[j] < arrI 的条件，就证明目前 result 中的最后位置保存着更大的数值的下标。
                // 但是这个下标并不一定是一个递增的序列，比如： [1, 3] 和 [1, 2]
                // 所以我们还需要确定当前的序列是递增的。
                // 计算方式就是通过：二分查找来进行的
                // 初始下标
                u = 0;
                // 最终下标
                v = result.length - 1;
                // 只有初始下标 < 最终下标时才需要计算
                while (u < v) {
                    // (u + v) 转化为 32 位 2 进制，右移 1 位 === 取中间位置（向下取整）例如：8 >> 1 = 4;  9 >> 1 = 4; 5 >> 1 = 2
                    // https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Right_shift
                    // c 表示中间位。即：初始下标 + 最终下标 / 2 （向下取整）
                    c = (u + v) >> 1;
                    // 从 result 中根据 c（中间位），取出中间位的下标。
                    // 然后利用中间位的下标，从 arr 中取出对应的值。
                    // 即：arr[result[c]] = result 中间位的值
                    // 如果：result 中间位的值 < arrI，则 u（初始下标）= 中间位 + 1。即：从中间向右移动一位，作为初始下标。 （下次直接从中间开始，往后计算即可）
                    if (arr[result[c]] < arrI) {
                        u = c + 1;
                    }
                    else {
                        // 否则，则 v（最终下标） = 中间位。即：下次直接从 0 开始，计算到中间位置 即可。
                        v = c;
                    }
                }
                // 最终，经过 while 的二分运算可以计算出：目标下标位 u
                // 利用 u 从 result 中获取下标，然后拿到 arr 中对应的值：arr[result[u]]
                // 如果：arr[result[u]] > arrI 的，则证明当前  result 中存在的下标 《不是》 递增序列，则需要进行替换
                if (arrI < arr[result[u]]) {
                    if (u > 0) {
                        p[i] = result[u - 1];
                    }
                    // 进行替换，替换为递增序列
                    result[u] = i;
                }
            }
        }
        // 重新定义 u。此时：u = result 的长度
        u = result.length;
        // 重新定义 v。此时 v = result 的最后一个元素
        v = result[u - 1];
        // 自后向前处理 result，利用 p 中所保存的索引值，进行最后的一次回溯
        while (u-- > 0) {
            result[u] = v;
            v = p[v];
        }
        return result;
    }

    var nodeOps = {
        /**
         * 插入指定元素到指定位置
         */
        insert: function (child, parent, anchor) {
            parent.insertBefore(child, anchor || null);
        },
        /**
         * 创建指定 Element
         */
        createElement: function (tag) {
            var el = document.createElement(tag);
            return el;
        },
        /**
         * 为指定的 element 设置 textContent
         */
        setElementText: function (el, text) {
            el.textContent = text;
        },
        /**
         * 删除指定元素
         */
        remove: function (child) {
            var parent = child.parentNode;
            if (parent) {
                parent.removeChild(child);
            }
        },
        /**
         * 创建 Text 节点
         */
        createText: function (text) { return document.createTextNode(text); },
        /**
         * 设置 text
         */
        setText: function (node, text) {
            node.nodeValue = text;
        },
        /**
         * 创建 Comment 节点
         */
        createComment: function (text) { return document.createComment(text); },
    };

    /**
     * 为 DOM 元素设置 class 属性
     */
    function patchClass(el, value) {
        if (value == null) {
            el.removeAttribute('class');
        }
        else {
            el.className = value;
        }
    }

    function patchDOMProp(el, key, value) {
        el[key] = value;
    }

    function patchAttr(el, key, value) {
        if (value === null) {
            el.removeAttribute(key);
        }
        else {
            el.setAttribute(key, value);
        }
    }

    /**
     * patch函数是虚拟DOM渲染的核心，用于对比新旧VNode（虚拟节点），并将差异同步到真实DOM上。
     *
     * 具体用途：
     * patch函数的主要作用是在渲染或更新时，根据新旧VNode的不同，决定是挂载新节点、更新已有节点还是卸载旧节点，从而实现高效的DOM更新。
     *
     * 执行逻辑详细说明：
     * 1. 首先判断新旧VNode是否相同（通过isSameVNode），如果不同，则卸载旧VNode，重新挂载新VNode。
     * 2. 根据VNode的type类型（如Text、Comment、Fragment或普通元素）以及shapeFlag（节点类型标识），选择不同的处理方式：
     *    - 如果是普通元素节点（shapeFlag & ShapeFlags.ELEMENT），则调用processElement处理元素的挂载或更新。
     *    - 如果是组件节点，则走组件的挂载或更新流程（未详细实现）。
     *    - 如果是文本、注释或Fragment节点，则分别处理（具体实现可扩展）。
     * 3. 对于元素节点，processElement会区分是初次渲染（oldVNode为null）还是更新（oldVNode存在），分别调用mountElement或patchElement。
     * 4. patchElement会对比新旧props和children，分别调用patchProps和patchChildren进行属性和子节点的更新。
     * 5. patchProps会对比新旧props，进行属性的添加、更新或删除。
     * 6. patchChildren会根据子节点类型（文本或数组）进行相应的处理，如文本内容更新、数组diff等。
     * 7. 如果需要卸载节点，则调用unmount函数移除真实DOM节点。
     *
     * 总结：patch函数通过递归对比新旧VNode，实现了最小化DOM操作的高效渲染，是虚拟DOM机制的核心实现之一。
     */
    function patchStyle(el, preValue, nextValue) {
        var style = el.style;
        //如果nextValue是对象，则遍历对象，设置样式
        if (nextValue && !isString(nextValue)) {
            for (var key in nextValue) {
                setStyle(style, key, nextValue[key]);
            }
            //如果prevValue是对象，则遍历prevValue，删除样式(nextValue中没有的样式)
            if (preValue && !isString(preValue)) {
                for (var key in preValue) {
                    if (nextValue[key] == null) {
                        setStyle(style, key, '');
                    }
                }
            }
        }
    }
    function setStyle(style, key, value) {
        style[key] = value;
    }

    function patchEvent(el, key, preValue, nextValue) {
        // 获取事件的回调函数
        var invokers = el._vei || (el._vei = {});
        //获取存在的回调函数  
        var existingInvoker = invokers[key];
        //如果存在，则删除
        if (nextValue && existingInvoker) {
            existingInvoker.value = nextValue;
        }
        else {
            //如果不存在, 则创建新的回调函数
            var name_1 = parseName(key);
            if (nextValue) {
                var invoker = (invokers[key] = createInvoker(nextValue));
                el.addEventListener(name_1, invoker);
            }
            else if (existingInvoker) {
                el.removeEventListener(name_1, existingInvoker);
                invokers[key] = undefined; // 删除回调函数
            }
        }
    }
    //解析事件名称(当事件名称以on开头时，解析事件名称)
    function parseName(name) {
        return name.slice(2).toLowerCase();
    }
    //创建invoker回调函数(通过.value的形式,将回调函数存储在invoker中, 避免了每次都通过addEventListener添加事件和removeEventListener删除事件, 提高了性能)
    function createInvoker(value) {
        var invoker = function (e) {
            invoker.value && invoker.value();
        };
        invoker.value = value;
        return invoker;
    }

    /**
     * patchProp 函数的作用是为 DOM 元素的属性（如 class、style、事件等）打补丁，实现属性的新增、更新或删除。
     * 它会根据属性的类型（比如 class、style、事件、普通属性）分别做不同的处理。
     * 该函数通常在虚拟 DOM 渲染和更新过程中被调用，用于将虚拟节点上的属性同步到真实 DOM 元素上。
     * 例如，当 class 发生变化时，会调用 patchClass 进行处理；当是事件时，会做事件绑定或解绑等。
     */
    var patchProp = function (el, key, preValue, nextValue) {
        if (key === 'class') {
            patchClass(el, nextValue);
        }
        else if (key === 'style') {
            patchStyle(el, preValue, nextValue);
        }
        else if (isOn(key)) {
            patchEvent(el, key, preValue, nextValue);
        }
        else if (shouldSetAsProp(el, key)) {
            patchDOMProp(el, key, nextValue);
        }
        else {
            patchAttr(el, key, nextValue);
        }
    };
    //js中的属性可以通过.或者setAttribute设置，但是有些属性只能通过setAttribute设置，比如form
    function shouldSetAsProp(el, key) {
        if (key === 'form')
            return false;
        if (key === 'list' && el.tagName === 'INPUT')
            return false;
        if (key === 'type' && el.tagName === 'TEXTAREA')
            return false;
        if (key === 'tagName')
            return false;
        return key in el;
    }
    /**
     *解释：
      shouldSetAsProp 函数用于判断某个属性是否应该作为 DOM 元素的 property（属性）而不是 attribute（特性）来设置。
     *
     * 作用：
     * 在 patchProp 过程中，某些属性（如 value、checked、selected 等）直接设置为 DOM 对象的 property 更加高效和符合预期，
     * 而有些属性（如自定义属性、非标准属性）则只能通过 setAttribute 设置为 attribute。
     *
     * 使用场景：
     * 例如：
     *   <input value="123" />
     *   - 如果通过 setAttribute 设置 value，页面渲染后 input.value 仍然是 "123"，但用户输入后 value 属性不会自动同步。
     *   - 如果通过 property 设置 value，则 input.value 会和用户输入实时同步。
     *
     * 具体实例：
     *   shouldSetAsProp(inputEl, 'value', 'abc') // 返回 true，应该作为 property 设置
     *   shouldSetAsProp(divEl, 'form', 'myForm') // 返回 false，应该作为 attribute 设置
     *
     * 这样可以保证 patchProp 在更新 DOM 时，能根据属性类型选择最合适的方式，提升兼容性和性能。
     */

    var rendererOptions = Object.assign({ patchProp: patchProp }, nodeOps);
    var renderer;
    function ensureRender() {
        return renderer || (renderer = createRenderer(rendererOptions));
    }
    var render = function () {
        var _a;
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
        }
        (_a = ensureRender()).render.apply(_a, __spreadArray([], __read(args), false));
    };

    function createParserContext(content) {
        return {
            source: content,
        };
    }
    function createRoot(children) {
        return {
            type: 0 /* NodeTypes.ROOT */,
            children: children,
        };
    }
    function baseParse(content) {
        //1.创建解析器上下文
        var context = createParserContext(content);
        //2.解析子节点
        var nodes = parseChildren(context);
        // return {
        //   children: nodes,
        //   type: NodeTypes.ROOT,
        // }
        return createRoot(nodes);
    }
    //解析子节点, 可能的结果是: 文本节点、标签节点、插值节点
    function parseChildren(context, ancestors) {
        if (ancestors === void 0) { ancestors = []; }
        var source = context.source;
        var nodes = [];
        var node;
        while (!isEnd(context, ancestors)) {
            //当source是以{{开头的时候，调用parseInterpolation解析
            if (source.startsWith('{{')) ;
            else if (source.startsWith('<')) {
                //当source是以<开头的时候，调用parseElement解析
                if (/[a-z]/i.test(source[1])) {
                    //判断是否是html标签
                    node = parseElement(context, ancestors);
                }
            }
            if (!node) {
                // 解析文本
                node = parseText(context);
            }
            if (node) {
                nodes.push(node);
            }
            if (context.source === source) {
                break;
            }
            return nodes;
        }
    }
    function parseElement(context, ancestors) {
        var element = parseTag(context, 0 /* TagType.Start */);
        if (!element)
            return;
        ancestors.push(element);
        var children = parseChildren(context, ancestors);
        ancestors.pop(); // 弹出当前解析的标签
        element.children = children;
        if (context.source.startsWith("</".concat(element.tag, ">"))) {
            parseTag(context, 1 /* TagType.End */);
        }
        return element;
    }
    //解析标签, 获取标签名称
    function parseTag(context, type) {
        //获取标签名称
        var match = /^<\/?([a-z]*)/i.exec(context.source);
        var tag = match[1];
        // 游标右移
        advanceBy(context, match[0].length);
        // 判断是否是单标签
        var isSelfClosing = context.source.startsWith('/>');
        advanceBy(context, isSelfClosing ? 2 : 1);
        if (type === 1 /* TagType.End */)
            return;
        return {
            type: 1 /* NodeTypes.ELEMENT */,
            tag: tag,
            TagType: 0 /* ElementTypes.ELEMENT */,
            props: [],
            isSelfClosing: isSelfClosing,
            children: [],
        };
    }
    // 解析文本
    function parseText(context) {
        var endTokens = ['<', '{{']; // 文本结束标识
        var endIndex = context.source.length;
        for (var i = 0; i < endTokens.length; i++) {
            var index = context.source.indexOf(endTokens[i]); // 获取文本结束标识的索引
            if (index !== -1 && index < endIndex) {
                endIndex = index;
            }
        }
        var content = context.source.slice(0, endIndex);
        advanceBy(context, content.length);
        return {
            type: 2 /* NodeTypes.TEXT */,
            content: content,
        };
    }
    // 游标右移
    function advanceBy(context, length) {
        context.source = context.source.slice(length);
    }
    // 判断是否到达解析器的末尾
    function isEnd(context, ancestors) {
        if (ancestors === void 0) { ancestors = []; }
        // 获取当前解析器的源码
        var source = context.source;
        // 如果源码以'</'开头，则表示到达解析器的末尾
        if (source.startsWith('</')) {
            for (var i = ancestors.length - 1; i >= 0; i--) {
                if (source.startsWith("</".concat(ancestors[i].tag, ">"))) {
                    return true;
                }
            }
            return true;
        }
        // 如果源码为空，则表示到达解析器的末尾
        return !source;
    }

    function createTransformContext(root, options) {
        var context = {
            root: root,
            parent: null,
            childIndex: 0,
            currentNode: root,
            helpers: new Map(),
            helper: function (name) {
                var count = context.helpers.get(name) || 0;
                context.helpers.set(name, count + 1);
                return name;
            },
            nodeTransforms: options.nodeTransforms || [],
        };
        return context;
    }
    function transform(root, options) {
        //1.创建转换上下文
        createTransformContext(root, options);
    }

    var transformElement = function (node, context) {
        return function postTransformElement() {
        };
    };

    var transformText = function (node, context) {
        if (node.type === 0 /* NodeTypes.ROOT */ || node.type === 1 /* NodeTypes.ELEMENT */ || node.type === 11 /* NodeTypes.FOR */ || node.type === 10 /* NodeTypes.IF_BRANCH */) {
            return function () {
            };
        }
    };

    function baseCompile(template, options) {
        // 1.解析模板，将模板解析成AST语法树
        var ast = baseParse(template);
        transform(ast, Object.assign(options, {
            nodeTransforms: [transformElement, transformText]
        }));
        console.log(ast);
        // 2.对AST语法树进行优化
        // 3.生成代码
        return {};
    }

    function compile(template, options) {
        return baseCompile(template, options);
    }

    exports.Comment = Comment$1;
    exports.Fragment = Fragment;
    exports.Text = Text$1;
    exports.compile = compile;
    exports.computed = computed;
    exports.effect = effect;
    exports.h = h;
    exports.queuePreFlushCb = queuePreFlushCb;
    exports.reactive = reactive;
    exports.ref = ref;
    exports.render = render;

    return exports;

})({});
//# sourceMappingURL=vue.js.map

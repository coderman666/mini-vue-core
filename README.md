# Mini Vue Core

**一个轻量级的 Vue 3 核心实现，用于学习和理解 Vue 3 的核心原理**

## 特性

- 🎯 **响应式系统**: 基于 Proxy 实现的完整响应式系统
- 🔄 **虚拟 DOM**: 高效的虚拟 DOM 实现和 diff 算法
- 🎨 **渲染器**: 支持元素渲染、组件渲染和事件处理
- 📦 **编译器**: 模板编译器（开发中）
- 🧩 **组件系统**: 支持函数式组件和生命周期
- ⚡ **高性能**: 优化的 diff 算法和渲染策略
- 📚 **TypeScript**: 完全使用 TypeScript 开发

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建项目

```bash
npm run build
```

### 运行示例

在浏览器中打开以下任一测试文件：

- `packages/vue/test.html` - 基础渲染和事件处理
- `packages/vue/test2.html` - 响应式系统和组件
- `packages/vue/test3.html` - 编译器测试

## 📖 核心 API

### 响应式系统

```javascript
import { reactive, ref, computed, effect } from './dist/vue.js'

// reactive - 创建响应式对象
const state = reactive({
  count: 0,
  message: 'Hello',
})

// ref - 创建响应式引用
const count = ref(0)
const message = ref('Hello World')

// computed - 计算属性
const doubleCount = computed(() => count.value * 2)

// effect - 副作用函数
effect(() => {
  console.log(`Count is: ${count.value}`)
})
```

### 虚拟 DOM 和渲染

```javascript
import { h, render } from './dist/vue.js'

// h函数 - 创建虚拟节点
const vnode = h(
  'div',
  {
    class: 'container',
    onClick: () => console.log('clicked'),
  },
  [h('h1', 'Hello'), h('p', 'Mini Vue Core')]
)

// render函数 - 渲染到DOM
render(vnode, document.getElementById('app'))
```

### 组件系统

```javascript
import { h, render, reactive } from './dist/vue.js'

// 函数式组件
const MyComponent = {
  setup() {
    const state = reactive({
      count: 0,
    })

    const increment = () => {
      state.count++
    }

    return () =>
      h('div', [h('p', `Count: ${state.count}`), h('button', { onClick: increment }, 'Increment')])
  },
}

// 使用组件
const app = h(MyComponent)
render(app, document.getElementById('app'))
```

## 🔧 技术实现

### 响应式系统

- **Proxy 代理**: 使用 ES6 Proxy 实现对象属性的拦截
- **依赖收集**: 通过 effect 系统自动收集依赖关系
- **派发更新**: 属性变更时自动通知相关的 effect 重新执行
- **嵌套响应**: 支持深层对象的响应式转换

### 虚拟 DOM 系统

- **虚拟节点**: 使用 JavaScript 对象描述 DOM 结构
- **Diff 算法**: 实现双端对比 + 最长递增子序列的高效 diff
- **补丁更新**: 最小化 DOM 操作，只更新变化的部分
- **组件支持**: 支持函数式组件和有状态组件

### 渲染系统

- **跨平台设计**: 核心渲染器与平台无关
- **DOM 适配**: 通过 runtime-dom 适配浏览器环境
- **事件系统**: 支持事件监听和处理
- **属性更新**: 智能区分 property 和 attribute

## 📊 性能特点

- **编译时优化**: 静态分析减少运行时开销
- **高效 Diff**: O(n)时间复杂度的 diff 算法
- **最小更新**: 只更新实际变化的 DOM 节点
- **内存友好**: 及时清理不需要的依赖关系

## 🧪 测试示例

### 基础渲染 (test.html)

```javascript
const { h, render } = Vue

const vnode = h(
  'button',
  {
    onClick: () => alert('clicked'),
  },
  'Click Me'
)

render(vnode, document.getElementById('app'))
```

### 响应式更新 (test2.html)

```javascript
const { h, render, reactive, ref } = Vue

const component = {
  setup() {
    const name = ref('张三')

    setTimeout(() => {
      name.value = '李四' // 自动触发重新渲染
    }, 2000)

    return () => h('div', name.value)
  },
}

const vnode = h(component)
render(vnode, document.getElementById('app'))
```

### Diff 算法演示 (test2.html)

```javascript
const { h, render } = Vue

// 初始列表
const vnode1 = h('ul', [
  h('li', { key: 1 }, 'a'),
  h('li', { key: 2 }, 'b'),
  h('li', { key: 3 }, 'c'),
  h('li', { key: 4 }, 'd'),
  h('li', { key: 5 }, 'e'),
])

render(vnode1, document.getElementById('app'))

// 2秒后更新列表 (测试移动、新增、删除)
setTimeout(() => {
  const vnode2 = h('ul', [
    h('li', { key: 1 }, 'new-a'),
    h('li', { key: 3 }, 'new-c'),
    h('li', { key: 2 }, 'new-b'),
    h('li', { key: 6 }, 'new-f'), // 新增
    h('li', { key: 5 }, 'new-e'),
    // key:4 被删除
  ])
  render(vnode2, document.getElementById('app'))
}, 2000)
```

### 编译器测试 (test3.html)

```javascript
const { compile, h, render } = Vue

// 创建模板
const template = `<div> hello world </div>`

// 生成渲染函数
const renderFn = compile(template)
```

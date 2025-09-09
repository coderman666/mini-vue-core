import { ShapeFlags } from 'packages/shared/shapeFlags'
import { normalizeVNode } from './componetRenderUtils'
import { Fragment, isSameVNode } from './vnode'
import { createComponentInstance, setupComponent } from './component'
import { renderComponentRoot } from './componetRenderUtils'
import { ReactiveEffect } from 'packages/reactivity/src/effect'
import { queuePreFlushCb } from './scheduler'

export interface RendererOptions {
  /**
   * 为指定 element 的 prop 打补丁
   */
  patchProp(el: Element, key: string, prevValue: any, nextValue: any): void
  /**
   * 为指定的 Element 设置 text
   */
  setElementText(node: Element, text: string): void
  /**
   * 插入指定的 el 到 parent 中，anchor 表示插入的位置，即：锚点
   */
  insert(el, parent: Element, anchor?): void
  /**
   * 创建指定的 Element
   */
  createElement(type: string)
  /**
   * 卸载指定dom
   */
  remove(el: Element)
  /**
   * 创建 Text 节点
   */
  createText(text: string)
  /**
   * 设置 text
   */
  setText(node, text): void
  /**
   * 设置 Comment
   */
  createComment(text: string)
}

export function createRenderer(options: RendererOptions) {
  return baseCreateRenderer(options)
}

// 定义一个函数，用于创建渲染器,这个函数接收一个RendererOptions对象作为参数，返回一个渲染器函数,这个渲染器函数接收一个vnode作为参数，用于将vnode渲染到页面上,这个渲染器函数内部会调用baseCreateRenderer函数来创建一个渲染器,这个渲染器函数会根据vnode的类型来调用不同的渲染函数，比如如果是文本节点，就会调用setElementText函数来设置文本内容，如果是元素节点，就会调用createElement函数来创建元素，然后调用insert函数将元素插入到页面上
function baseCreateRenderer(options: RendererOptions) {
  const {
    insert: hostInsert,
    createElement: hostCreateElement,
    setElementText: hostSetElementText,
    patchProp: hostPatchProp,
    remove: hostRemove,
    createText: hostCreateText,
    setText: hostSetText,
    createComment: hostCreateComment,
  } = options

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
  const processElement = (oldVNode, newVNode, container, anchor) => {
    //通过oldValue判断是否是初次渲染
    if (oldVNode == null) {
      mountElement(newVNode, container, anchor)
    } else {
      //更新
      patchElement(oldVNode, newVNode)
    }
  }
  //挂载元素
  const mountElement = (vnode, container, anchor) => {
    const { type, props, shapeFlag } = vnode
    //1.创建el
    const el = (vnode.el = hostCreateElement(type))
    //2.设置文本
    if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
      hostSetElementText(el, vnode.children)
    } else if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      mountChildren(vnode.children, el, null)
    }
    //3.处理props
    if (props) {
      for (const key in props) {
        hostPatchProp(el, key, null, props[key])
      }
    }
    //4.挂载
    hostInsert(el, container, anchor)
  }

  //更新元素
  const patchElement = (oldVNode, newVNode) => {
    const el = (newVNode.el = oldVNode.el)
    //更新props
    const oldProps = oldVNode.props || {}
    const newProps = newVNode.props || {}

    //更新子节点
    patchChildren(oldVNode, newVNode, el, null)
    //更新props
    patchProps(el, newVNode, oldProps, newProps)
  }

  const patchChildren = (oldVNode, newVNode, container, anchor) => {
    const c1 = oldVNode && oldVNode.children
    const preShapeFlag = oldVNode ? oldVNode.shapeFlag : 0
    const c2 = newVNode && newVNode.children
    const { shapeFlag } = newVNode

    //如果新的子节点是文本节点,
    if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
      if (preShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
        // 如果旧的子节点是数组,则卸载旧的子节点
      }
      //如果旧的子节点是文本节点,则更新文本内容
      if (c1 !== c2) {
        //更新文本内容
        hostSetElementText(container, c2)
      }
    } else {
      //如果新的子节点是数组
      if (preShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
        if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
          //如果旧的子节点和新的子节点都是数组,则diff
          patchKeyedChildren(c1, c2, container, anchor)
        } else {
          //如果旧的子节点是数组,新的子节点不是数组,则卸载旧的子节点
        }
      } else {
        //如果旧的子节点不是数组
        if (preShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
          //如果新的子节点是数组,则挂载新的子节点
        }
        if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
          //如果新的子节点是文本节点,则更新文本内容
          hostSetElementText(container, c2)
        }
      }
    }
  }

  const patchKeyedChildren = (oldChildren, newChildren, container, parentAnchor) => {
    let i = 0 //旧子节点的索引
    let e1 = oldChildren.length - 1 //旧子节点的最后一个索引
    let e2 = newChildren.length - 1 //新子节点的最后一个索引

    //1.从头部开始比较(目的是找到新旧子节点中相同的节点,并进行patch,如果找到相同的节点,则停止比较,否则继续比较)
    while (i <= e1 && i <= e2) {
      const newVNode = newChildren[i]
      const oldVNode = oldChildren[i]
      if (isSameVNode(newVNode, oldVNode)) {
        patch(oldVNode, newVNode, container, parentAnchor)
      } else {
        break
      }
      i++
    }

    //2.从尾部开始比较(1. 2.两种情况是在新旧节点数量相同的情况下进行比较)
    while (i <= e1 && i <= e2) {
      const newVNode = newChildren[e2]
      const oldVNode = oldChildren[e1]
      if (isSameVNode(newVNode, oldVNode)) {
        patch(oldVNode, newVNode, container, parentAnchor)
      } else {
        break
      }
      e2--
      e1--
    }
    //3.当新节点数量大于旧节点数量,则挂载新的节点
    if (i > e1) {
      while (i <= e2) {
        const newVNode = newChildren[e2]
        const anchor = newChildren[e2 + 1] ? newChildren[e2 + 1].el : null //
        patch(null, newVNode, container, anchor)
        e2--
      }
    } else if (i > e2) {
      //4.当旧节点数量大于新节点数量,则卸载旧的节点
      while (i <= e1) {
        unmount(oldChildren[i])
        i++
      }
    } else {
      // 旧子节点的开始索引：oldChildrenStart
      const oldStartIndex = i
      // 新子节点的开始索引：newChildrenStart
      const newStartIndex = i
      // 5.1 创建一个 <key（新节点的 key）:index（新节点的位置）> 的 Map 对象 keyToNewIndexMap。通过该对象可知：新的 child（根据 key 判断指定 child） 更新后的位置（根据对应的 index 判断）在哪里
      const keyToNewIndexMap = new Map()
      // 通过循环为 keyToNewIndexMap 填充值（s2 = newChildrenStart; e2 = e2）
      for (i = newStartIndex; i <= e2; i++) {
        // 从 newChildren 中根据开始索引获取每一个 child（c2 = newChildren）
        const nextChild = normalizeVNode(newChildren[i])
        // child 必须存在 key（这也是为什么 v-for 必须要有 key 的原因）
        if (nextChild.key != null) {
          // 把 key 和 对应的索引，放到 keyToNewIndexMap 对象中
          keyToNewIndexMap.set(nextChild.key, i)
        }
      }

      // 5.2 循环 oldChildren ，并尝试进行 patch（打补丁）或 unmount（删除）旧节点
      let j
      // 记录已经修复的新节点数量
      let patched = 0
      // 新节点待修补的数量 = e2 - newChildrenStart + 1
      const toBePatched = e2 - newStartIndex + 1
      // 标记位：节点是否需要移动
      let moved = false
      // 配合 moved 进行使用，它始终保存当前最大的 index 值
      let maxNewIndexSoFar = 0
      // 创建一个 Array 的对象，用来确定最长递增子序列。它的下标表示：《新节点的下标（newIndex），不计算已处理的节点。即：n-c 被认为是 0》，元素表示：《对应旧节点的下标（oldIndex），永远 +1》
      // 但是，需要特别注意的是：oldIndex 的值应该永远 +1 （ 因为 0 代表了特殊含义，他表示《新节点没有找到对应的旧节点，此时需要新增新节点》）。即：旧节点下标为 0， 但是记录时会被记录为 1
      const newIndexToOldIndexMap = new Array(toBePatched)
      // 遍历 toBePatched ，为 newIndexToOldIndexMap 进行初始化，初始化时，所有的元素为 0
      for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0
      // 遍历 oldChildren（s1 = oldChildrenStart; e1 = e1），获取旧节点，如果当前 已经处理的节点数量 > 待处理的节点数量，那么就证明：《所有的节点都已经更新完成，剩余的旧节点全部删除即可》
      for (i = oldStartIndex; i <= e1; i++) {
        // 获取旧节点
        const prevChild = oldChildren[i]
        // 如果当前 已经处理的节点数量 > 待处理的节点数量，那么就证明：《所有的节点都已经更新完成，剩余的旧节点全部删除即可》
        if (patched >= toBePatched) {
          // 所有的节点都已经更新完成，剩余的旧节点全部删除即可
          unmount(prevChild)
          continue
        }
        // 新节点需要存在的位置，需要根据旧节点来进行寻找（包含已处理的节点。即：n-c 被认为是 1）
        let newIndex
        // 旧节点的 key 存在时
        if (prevChild.key != null) {
          // 根据旧节点的 key，从 keyToNewIndexMap 中可以获取到新节点对应的位置
          newIndex = keyToNewIndexMap.get(prevChild.key)
        } else {
          // 旧节点的 key 不存在（无 key 节点）
          // 那么我们就遍历所有的新节点，找到《没有找到对应旧节点的新节点，并且该新节点可以和旧节点匹配》，如果能找到，那么 newIndex = 该新节点索引
          for (j = newStartIndex; j <= e2; j++) {
            // 找到《没有找到对应旧节点的新节点，并且该新节点可以和旧节点匹配》
            if (
              newIndexToOldIndexMap[j - newStartIndex] === 0 &&
              isSameVNode(prevChild, newChildren[j])
            ) {
              // 如果能找到，那么 newIndex = 该新节点索引
              newIndex = j
              break
            }
          }
        }
        // 最终没有找到新节点的索引，则证明：当前旧节点没有对应的新节点
        if (newIndex === undefined) {
          // 此时，直接删除即可
          unmount(prevChild)
        }
        // 没有进入 if，则表示：当前旧节点找到了对应的新节点，那么接下来就是要判断对于该新节点而言，是要 patch（打补丁）还是 move（移动）
        else {
          // 为 newIndexToOldIndexMap 填充值：下标表示：《新节点的下标（newIndex），不计算已处理的节点。即：n-c 被认为是 0》，元素表示：《对应旧节点的下标（oldIndex），永远 +1》
          // 因为 newIndex 包含已处理的节点，所以需要减去 s2（s2 = newChildrenStart）表示：不计算已处理的节点
          newIndexToOldIndexMap[newIndex - newStartIndex] = i + 1
          // maxNewIndexSoFar 会存储当前最大的 newIndex，它应该是一个递增的，如果没有递增，则证明有节点需要移动
          if (newIndex >= maxNewIndexSoFar) {
            // 持续递增
            maxNewIndexSoFar = newIndex
          } else {
            // 没有递增，则需要移动，moved = true
            moved = true
          }
          // 打补丁
          patch(prevChild, newChildren[newIndex], container, null)
          // 自增已处理的节点数量
          patched++
        }
      }

      // 5.3 针对移动和挂载的处理
      // 仅当节点需要移动的时候，我们才需要生成最长递增子序列，否则只需要有一个空数组即可
      const increasingNewIndexSequence = moved
        ? getSequence(newIndexToOldIndexMap)
        : []
      // j >= 0 表示：初始值为 最长递增子序列的最后下标
      // j < 0 表示：《不存在》最长递增子序列。
      j = increasingNewIndexSequence.length - 1
      // 倒序循环，以便我们可以使用最后修补的节点作为锚点
      for (i = toBePatched - 1; i >= 0; i--) {
        // nextIndex（需要更新的新节点下标） = newChildrenStart + i
        const nextIndex = newStartIndex + i
        // 根据 nextIndex 拿到要处理的 新节点
        const nextChild = newChildren[nextIndex]
        // 获取锚点（是否超过了最长长度）
        const anchor =
          nextIndex + 1 < newChildren.length
            ? newChildren[nextIndex + 1].el
            : parentAnchor
        // 如果 newIndexToOldIndexMap 中保存的 value = 0，则表示：新节点没有用对应的旧节点，此时需要挂载新节点
        if (newIndexToOldIndexMap[i] === 0) {
          // 挂载新节点
          patch(null, nextChild, container, anchor)
        }
        // moved 为 true，表示需要移动
        else if (moved) {
          // j < 0 表示：不存在 最长递增子序列
          // i !== increasingNewIndexSequence[j] 表示：当前节点不在最后位置
          // 那么此时就需要 move （移动）
          if (j < 0 || i !== increasingNewIndexSequence[j]) {
            move(nextChild, container, anchor)
          } else {
            // j 随着循环递减
            j--
          }
        }
      }
    }
  }

  const move = (vnode, container, anchor) => {
    const { el } = vnode
    hostInsert(el!, container, anchor)
  }

  const patchProps = (el: Element, newVNode, oldProps, newProps) => {
    if (oldProps === newProps) return
    //如果旧的props和新的props不相等,则更新props
    for (const key in newProps) {
      const prev = oldProps[key]
      const next = newProps[key]
      if (prev !== next) {
        hostPatchProp(el, key, prev, next)
      }
    }
    //如果旧的props有新的props没有的属性,则删除旧的props
    if (oldProps) {
      for (const key in oldProps) {
        if (!(key in newProps)) {
          hostPatchProp(el, key, oldProps[key], null)
        }
      }
    }
  }

  const processText = (oldVNode, newVNode, container, anchor) => {
    //如果旧的节点不存在,则挂载新的节点
    if (oldVNode == null) {
      newVNode.el = hostCreateText(newVNode.children)
      hostInsert(newVNode.el, container, anchor)
    } else {
      //如果旧的节点存在,则更新新的节点
      const el = (newVNode.el = oldVNode.el!)
      if (newVNode.children !== oldVNode.children) {
        hostSetText(el, newVNode.children)
      }
    }
  }
  const processComment = (oldVNode, newVNode, container, anchor) => {
    if (oldVNode == null) {
      newVNode.el = hostCreateComment(newVNode.children)
      hostInsert(newVNode.el, container, anchor)
    } else {
      newVNode.el = oldVNode.el
    }
  }
  const processFragment = (oldVNode, newVNode, container, anchor) => {
    // 如果旧节点不存在，则直接挂载新节点的 children
    if (oldVNode == null) {
      mountChildren(newVNode.children, container, anchor)
    } else {
      // 如果旧节点存在，则需要更新 children
      patchChildren(oldVNode, newVNode, container, anchor)
    }
  }

  // 遍历子节点，并调用 patch 函数进行挂载
  // 这里的 children 是一个数组，包含了所有的子节点
  // container 是父容器，anchor 是参考节点，用于确定插入位置
  const mountChildren = (children, container, anchor) => {
    // 如果子节点是数组，则遍历每个子节点进行挂载
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        // 对每个子节点调用 patch 进行挂载
        // 由于是首次挂载，所以 oldVNode 为 null
        patch(null, child, container, anchor)
      }
    }
  }
  // 设置组件的渲染效果(真正的渲染组件, 将组件的渲染结果挂载到组件的实例上)
  function setupRenderEffect(instance, vnode, container, anchor) {
    const componentUpdateFn = () => {
      if (!instance.isMounted) {
        const { bm, m } = instance
        if (bm) {
          bm()
        }
        //组件首次挂载
        const subTree = (instance.subTree = renderComponentRoot(instance))
        //挂载组件
        patch(null, subTree, container, anchor)

        vnode.el = subTree.el

        if (m) {
          m()
        }

        instance.isMounted = true
      } else {
        //组件更新
        let { next, vnode } = instance
        if (!next) {
          next = vnode
        }

        const nextTree = renderComponentRoot(instance)
        const prevTree = instance.subTree // 旧的虚拟节点
        instance.subTree = nextTree
        //打补丁, 更新组件
        patch(prevTree, nextTree, container, anchor)
        next.el = nextTree.el
      }
    }

    const effect = (instance.effect = new ReactiveEffect(componentUpdateFn, () =>
      queuePreFlushCb(instance.update)
    ))

    const update = (instance.update = effect.run.bind(effect))

    update()
  }
  //挂载组件
  const mountComponent = (vnode, container, anchor) => {
    //1.创建组件实例(包含uid,vnode,type,subTree,effect,update,render等属性的实例)
    const instance = createComponentInstance(vnode)
    //2.设置组件实例
    setupComponent(instance)
    //3.设置组件的渲染效果(真正的渲染组件, 将组件的渲染结果挂载到组件的实例上)
    setupRenderEffect(instance, vnode, container, anchor)
  }

  //更新组件
  const updateComponent = (oldVNode, newVNode) => {
    // 复用旧组件实例
    const instance = (newVNode.component = oldVNode.component)
    // 更新组件的虚拟节点
    instance.vnode = newVNode
    // 触发组件的更新
    instance.update() //这里的更新逻辑是在setupRenderEffect中将其与effect的run函数绑定得以执行
  }
  //解析组件
  const processComponent = (oldVNode, newVNode, container, anchor) => {
    if (oldVNode == null) {
      //没有旧节点, 说明是首次挂载
      mountComponent(newVNode, container, anchor)
    } else {
      //有旧节点, 说明是更新(本质上是一个卸载和挂载的逻辑)
      updateComponent(oldVNode, newVNode)
    }
  }
  //patch函数, 用于比较新旧节点, 并进行更新
  const patch = (oldVNode, newVNode, container, anchor = null) => {
    if (oldVNode === newVNode) return

    // 检查节点是否相同
    if (oldVNode && !isSameVNode(oldVNode, newVNode)) {
      unmount(oldVNode)
      oldVNode = null
    }

    const { type, shapeFlag } = newVNode
    switch (type) {
      case Text:
        processText(oldVNode, newVNode, container, anchor)
        break
      case Comment:
        processComment(oldVNode, newVNode, container, anchor)
        break
      case Fragment:
        processFragment(oldVNode, newVNode, container, anchor)
        break
      default:
        if (shapeFlag & ShapeFlags.ELEMENT) {
          processElement(oldVNode, newVNode, container, anchor)
        } else if (shapeFlag & ShapeFlags.COMPONENT) {
          processComponent(oldVNode, newVNode, container, anchor)
        }
    }
  }
  //卸载(当vnode不存在时，调用unmount函数来卸载vnode)
  const unmount = vnode => {
    hostRemove(vnode.el)
  }
  const render = (vnode, container) => {
    if (vnode) {
      // 如果vnode存在，则调用patch函数来更新vnode
      patch(container._vnode || null, vnode, container)
      // 保存当前vnode，供下次更新时进行对比
      container._vnode = vnode
    } else {
      // 如果vnode不存在，则调用unmount函数来卸载container中的所有子节点
    }
  }

  return {
    render,
  }
}
function getSequence(arr) {
  // 获取一个数组浅拷贝。注意 p 的元素改变并不会影响 arr
  // p 是一个最终的回溯数组，它会在最终的 result 回溯中被使用
  // 它会在每次 result 发生变化时，记录 result 更新前最后一个索引的值
  const p = arr.slice()
  // 定义返回值（最长递增子序列下标），因为下标从 0 开始，所以它的初始值为 0
  const result = [0]
  let i, j, u, v, c
  // 当前数组的长度
  const len = arr.length
  // 对数组中所有的元素进行 for 循环处理，i = 下标
  for (i = 0; i < len; i++) {
    // 根据下标获取当前对应元素
    const arrI = arr[i]
    //
    if (arrI !== 0) {
      // 获取 result 中的最后一个元素，即：当前 result 中保存的最大值的下标
      j = result[result.length - 1]
      // arr[j] = 当前 result 中所保存的最大值
      // arrI = 当前值
      // 如果 arr[j] < arrI 。那么就证明，当前存在更大的序列，那么该下标就需要被放入到 result 的最后位置
      if (arr[j] < arrI) {
        p[i] = j
        // 把当前的下标 i 放入到 result 的最后位置
        result.push(i)
        continue
      }
      // 不满足 arr[j] < arrI 的条件，就证明目前 result 中的最后位置保存着更大的数值的下标。
      // 但是这个下标并不一定是一个递增的序列，比如： [1, 3] 和 [1, 2]
      // 所以我们还需要确定当前的序列是递增的。
      // 计算方式就是通过：二分查找来进行的

      // 初始下标
      u = 0
      // 最终下标
      v = result.length - 1
      // 只有初始下标 < 最终下标时才需要计算
      while (u < v) {
        // (u + v) 转化为 32 位 2 进制，右移 1 位 === 取中间位置（向下取整）例如：8 >> 1 = 4;  9 >> 1 = 4; 5 >> 1 = 2
        // https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Right_shift
        // c 表示中间位。即：初始下标 + 最终下标 / 2 （向下取整）
        c = (u + v) >> 1
        // 从 result 中根据 c（中间位），取出中间位的下标。
        // 然后利用中间位的下标，从 arr 中取出对应的值。
        // 即：arr[result[c]] = result 中间位的值
        // 如果：result 中间位的值 < arrI，则 u（初始下标）= 中间位 + 1。即：从中间向右移动一位，作为初始下标。 （下次直接从中间开始，往后计算即可）
        if (arr[result[c]] < arrI) {
          u = c + 1
        } else {
          // 否则，则 v（最终下标） = 中间位。即：下次直接从 0 开始，计算到中间位置 即可。
          v = c
        }
      }
      // 最终，经过 while 的二分运算可以计算出：目标下标位 u
      // 利用 u 从 result 中获取下标，然后拿到 arr 中对应的值：arr[result[u]]
      // 如果：arr[result[u]] > arrI 的，则证明当前  result 中存在的下标 《不是》 递增序列，则需要进行替换
      if (arrI < arr[result[u]]) {
        if (u > 0) {
          p[i] = result[u - 1]
        }
        // 进行替换，替换为递增序列
        result[u] = i
      }
    }
  }
  // 重新定义 u。此时：u = result 的长度
  u = result.length
  // 重新定义 v。此时 v = result 的最后一个元素
  v = result[u - 1]
  // 自后向前处理 result，利用 p 中所保存的索引值，进行最后的一次回溯
  while (u-- > 0) {
    result[u] = v
    v = p[v]
  }
  return result
}

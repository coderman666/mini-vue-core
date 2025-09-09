import { isObject } from "packages/shared"
import { createVNode, isVNode, VNode } from "./vnode"
/**
 * 
 * @param type 节点类型
 * @param props 属性对象
 * @param children 子节点（可选，可能是字符串、VNode、数组）
 * @returns 
 */
export function h(type: string, props?: any, children?: any): VNode {
  const length = arguments.length

  // 只有 2 个参数时，需要判断第二个是 props 还是 children
  if (length === 2) {
    // 当传入的第二个参数是对象且不是数组时，
    // 它可能是 props，也有可能是单个 VNode 作为 children
    if (isObject(props) && !Array.isArray(props)) {
      // 如果它本身已经是一个 VNode，则当成单个子节点
      if (isVNode(props)) {
        return createVNode(type, null, [props])
      }
      // 否则当成 props 传入，children 默认为空
      return createVNode(type, props)
    } else {
      // 传入的第二个参数不是对象（字符串、VNode、数组…），当作 children
      return createVNode(type, null, props)
    }
  } else {
    // 多于 2 个参数时，把第三及以后的参数都当成子节点
    if (length > 3) {
      children = Array.prototype.slice.call(arguments, 2)
    } else if (length === 3 && isVNode(children)) {
      // 参数正好 3 个，且第三个已经是 VNode，把它包成数组
      children = [children]
    }
    // 其余情况，直接把 props、children 传给 createVNode
    return createVNode(type, props, children)
  }
}
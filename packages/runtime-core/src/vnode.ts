import { isObject, isString } from 'packages/shared'
import { ShapeFlags } from '../../shared/shapeFlags'
import { normalizeClass } from 'packages/shared/normalizeProp'

export const Fragment = Symbol('Fragment')
export const Text = Symbol('Text')
export const Comment = Symbol('Comment')

export interface VNode {
  type: any // 元素类型
  props: any // 属性
  children: any // 子节点
  __v_isVNode: true // 标识
  shapeFlag: number // 节点类型
  key: string | number | null
}

export function isVNode(value: any): value is VNode {
  return value ? value.__v_isVNode : false
}

export function createVNode(type: any, props?: any, children?: any): VNode {
  let shapeFlag = isString(type)
    ? ShapeFlags.ELEMENT
    : isObject(type)
    ? ShapeFlags.STATEFUL_COMPONENT
    : 0

  // 处理 children 类型，补充 shapeFlag
  if (isString(children)) {
    shapeFlag |= ShapeFlags.TEXT_CHILDREN
  } else if (Array.isArray(children)) {
    shapeFlag |= ShapeFlags.ARRAY_CHILDREN
  }
  if (props) {
    let { class: klass, style } = props
    if (klass && !isString(klass)) {
      props.class = normalizeClass(klass)
    }
  }

  return createBaseVNode(type, props, children, shapeFlag)
}
/**
 *
 * @param type 元素类型
 * @param props 属性
 * @param children  子节点
 * @param shapeFlag  节点类型
 * @returns
 */
function createBaseVNode(type: any, props: any, children: any, shapeFlag: number): VNode {
  const vnode = {
    type,
    key: props?.key || null,
    props,
    children,
    shapeFlag,
    __v_isVNode: true,
  } as VNode
  console.log(vnode)
  return vnode
}

export function normalizeVNode(vnode: VNode, child: any): any {
  let type = 0
  const { shapeFlag } = vnode
  if (child == null) {
    child = null
  } else if (Array.isArray(child)) {
    type = ShapeFlags.ARRAY_CHILDREN
  } else if (isObject(child)) {

  } else if (typeof child === 'function') {
    
  } else {
    child = String(child)
    type = ShapeFlags.TEXT_CHILDREN
  }

  vnode.children = child
  vnode.shapeFlag |= type // 按位或运算
}


export function isSameVNode(n1: VNode, n2: VNode) {
  return n1.type === n2.type && n1.key === n2.key
}

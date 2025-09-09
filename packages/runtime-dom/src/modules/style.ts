import { isString } from "packages/shared"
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

export function patchStyle(el: Element, preValue: any, nextValue: any) {
  const style = (el as HTMLElement).style
  //如果nextValue是对象，则遍历对象，设置样式
  if(nextValue && !isString(nextValue)) {
    for(const key in nextValue) {
      setStyle(style, key, nextValue[key])
    }
    //如果prevValue是对象，则遍历prevValue，删除样式(nextValue中没有的样式)
    if(preValue && !isString(preValue)) {
      for(const key in preValue) {
        if(nextValue[key] == null) {
          setStyle(style, key, '')
        }
      }
    }
  }
}

function setStyle(style: CSSStyleDeclaration, key: string, value: any) {
  style[key] = value
}
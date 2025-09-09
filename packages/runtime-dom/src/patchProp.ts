import { isOn } from "packages/shared"
import { patchClass } from "./modules/class"
import { patchDOMProp } from "./modules/props"
import { patchAttr } from "./modules/attr"
import { patchStyle } from "./modules/style"
import { patchEvent } from "./modules/event"

/**
 * patchProp 函数的作用是为 DOM 元素的属性（如 class、style、事件等）打补丁，实现属性的新增、更新或删除。
 * 它会根据属性的类型（比如 class、style、事件、普通属性）分别做不同的处理。
 * 该函数通常在虚拟 DOM 渲染和更新过程中被调用，用于将虚拟节点上的属性同步到真实 DOM 元素上。
 * 例如，当 class 发生变化时，会调用 patchClass 进行处理；当是事件时，会做事件绑定或解绑等。
 */
export const patchProp = (el: Element, key: string, preValue, nextValue) => {
  if (key === 'class') {
    patchClass(el, nextValue)
  } else if (key === 'style') {
    patchStyle(el, preValue, nextValue)
  } else if (isOn(key)) {
    patchEvent(el, key, preValue, nextValue)
  } else if(shouldSetAsProp(el, key)) {
    patchDOMProp(el, key, nextValue)
  } else {
    patchAttr(el, key, nextValue)
  }
}

//js中的属性可以通过.或者setAttribute设置，但是有些属性只能通过setAttribute设置，比如form
function shouldSetAsProp(el: Element, key: string) {
  if(key === 'form') return false
  if(key === 'list' && el.tagName === 'INPUT') return false
  if(key === 'type' && el.tagName === 'TEXTAREA') return false
  if(key === 'tagName') return false
  return key in el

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
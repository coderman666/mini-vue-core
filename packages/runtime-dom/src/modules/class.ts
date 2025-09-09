/**
 * 为 DOM 元素设置 class 属性
 */
export function patchClass(el: Element, value: string | null) {
  if (value == null) {
    el.removeAttribute('class');
  } else {
    el.className = value;
  }
}
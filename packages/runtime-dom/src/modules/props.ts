export function patchDOMProp(el: Element, key: string, value: any) {
  el[key] = value
}
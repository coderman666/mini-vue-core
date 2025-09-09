export function patchEvent(el: Element & { _vei?: Object}, key: string, preValue: any, nextValue: any) {
  // 获取事件的回调函数
  const invokers = el._vei || (el._vei = {})
  //获取存在的回调函数  
  const existingInvoker = invokers[key]
  //如果存在，则删除
  if(nextValue && existingInvoker) {
    existingInvoker.value = nextValue
  } else {
    //如果不存在, 则创建新的回调函数
    const name = parseName(key)
    if(nextValue) {
      const invoker = (invokers[key] = createInvoker(nextValue))
      el.addEventListener(name, invoker)
    } else if(existingInvoker) {
      el.removeEventListener(name, existingInvoker)
      invokers[key] = undefined // 删除回调函数
    }
  }

}
//解析事件名称(当事件名称以on开头时，解析事件名称)
function parseName(name: string) {
  return name.slice(2).toLowerCase()
}
//创建invoker回调函数(通过.value的形式,将回调函数存储在invoker中, 避免了每次都通过addEventListener添加事件和removeEventListener删除事件, 提高了性能)
function createInvoker(value: any) {
  const invoker = (e: Event) => {
    invoker.value && invoker.value()
  }
  invoker.value = value
  return invoker
}
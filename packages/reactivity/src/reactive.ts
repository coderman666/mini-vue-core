import { reactiveHandlers } from './reactive-handles'
import { isObject } from '../../shared/index'

const reactiveMap = new WeakMap<object, any>()

  export function reactive(target: object) {
    return createReactiveObject(target, reactiveHandlers, reactiveMap)
  }

function createReactiveObject(
  target: object,
  baseHandlers: ProxyHandler<any>,
  proxyMap: WeakMap<object, any>
) {
  const existingProxy = proxyMap.get(target)
  if (existingProxy) {
    return existingProxy
  }
  const proxy = new Proxy(target, baseHandlers)
  proxyMap.set(target, proxy)

  return proxy
}


//将value转换为reactive
export function toReactive(value: any) {
  return isObject(value) ? reactive(value) : value
}
import { ComputedRefImpl } from './computed'

export type Dep = Set<ReactiveEffect>
export type EffectScheduler = (...args: any[]) => any

export interface ReactiveEffectOptions {
  lazy?: boolean
  scheduler?: EffectScheduler
}

//创建收集effect实例的map
export type KeyToDepMap = Map<any, Dep>
export const targetMap = new WeakMap<object, KeyToDepMap>()

//创建effect函数（将普通函数封装成自动收集和自动触发的函数）
export function effect<T extends any>(fn: () => T, options?: ReactiveEffectOptions) {
  const effect = new ReactiveEffect(fn) as ReactiveEffect<T>
  //当options存在时，将options的属性赋值给effect实例
  if (options) {
    Object.assign(effect, options)
  }
  if (!options || !options.lazy) {
    effect.run()
  }
}

//创建当前激活的effect，方便后续正确追踪当前响应式数据
export let activeEffect: ReactiveEffect
export class ReactiveEffect<T = any> {
  computed?: ComputedRefImpl<T>
  constructor(public fn: () => T, public scheduler: EffectScheduler | null = null) {
    this.fn = fn
  }
  run() {
    activeEffect = this //将当前effect实例赋值给全局变量
    return this.fn()
  }
}

/**
 * 收集依赖
 * 根本目的就是通过target找到对应的响应式对象(Map)
 * 通过key找到对应的effect实例集合(Set)
 */

export function track(target: object, key: unknown) {
  if (!activeEffect) return
  let depMap = targetMap.get(target)
  if (!depMap) {
    targetMap.set(target, (depMap = new Map()))
  }
  let dep = depMap.get(key)
  if (!dep) {
    depMap.set(key, (dep = new Set<ReactiveEffect>()))
  }
  dep.add(activeEffect)
}
/**
 * 触发依赖
 * 根本目的是使用targetMap获取对应target的map对象，
 * 使用map通过key获取对应的effect实例并执行其run函数
 * @param target
 * @param key
 * @returns
 */
export function trigger(target: object, key: unknown) {
  const depMap = targetMap.get(target)
  if (!depMap) return
  const dep: Dep | undefined = depMap.get(key)
  if (!dep) return
  const effects = [...dep]
  effects.forEach(effect => {
    effect.run()
  })
}
export function trackEffects(dep: Dep) {
  // activeEffect! ： 断言 activeEffect 不为 null
  dep.add(activeEffect!)
}
export function triggerEffects(dep: Dep) {
  const effects = [...dep]
  //computed的缓存属性：在effect实例中每次.value的时候都会触发triggerRefValue函数，而triggerRefValue函数中会触发triggerEffects函数，而triggerEffects函数中会触发triggerEffect函数，而triggerEffect函数中会触发triggerRefValue函数，从而形成死循环
  // 解决办法：在triggerEffects函数中先触发computed的effect，再触发普通的effect
  effects.forEach(effect => {
    if (effect.computed) {
      triggerEffect(effect)
    }
  })
  effects.forEach(effect => {
    if (!effect.computed) {
      triggerEffect(effect)
    }
  })
}
export function triggerEffect(effect: ReactiveEffect) {
  if (effect.scheduler) {
    effect.scheduler()
  } else {
    effect.run()
  }
}

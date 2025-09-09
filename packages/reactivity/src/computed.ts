import { Dep, ReactiveEffect } from "./effect"
import { trackRefValue, triggerRefValue } from "./ref"

export function computed(getterOrOptions: () => any) {
  let getter
  if(typeof getterOrOptions === 'function') {
    getter = getterOrOptions
  }
  const cRef = new ComputedRefImpl(getter)
  return cRef
}

export class ComputedRefImpl<T> {
  public dep?: Dep //存放computed中的响应式数据依赖
  public effect: ReactiveEffect<T> //本质上是effect实例，用来执行getter函数
  public _value!: T //存放getter函数的返回值
  public __v_isRef = true //标识当前实例是一个ref对象
  public _dirty = true //标识当前值是否需要重新计算
  constructor(getter: () => T) {
    this.effect = new ReactiveEffect(getter, () => {
      if(!this._dirty) {
        this._dirty = true
        triggerRefValue(this)
      }
    })
    this.effect.computed = this
  }

  get value() {
    // 依赖收集
    trackRefValue(this)
    if(this._dirty) {
      this._dirty = false
      this._value = this.effect.run()
    }
    this._value = this.effect.run()
    return this._value
  }
}
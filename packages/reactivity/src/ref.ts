import { hasChanged } from 'packages/shared'
import { createDep } from './dep'
import { activeEffect, trackEffects, triggerEffects } from './effect'
import { toReactive } from './reactive'

export function ref(value: unknown) {
  return createRef(value, false)
}

export function createRef(value: unknown, shallow: boolean) {
  if (isRef(value)) {
    return value
  }
  return new RefImpl(value, shallow)
}

class RefImpl<T = any> {
  private _value: T
  private _rawValue: T
  public dep
  public __v_isRef = true
  constructor(value: T, shallow: boolean) {
    this._value = shallow ? value : toReactive(value)
    this._rawValue = value
  }

  get value() {
    trackRefValue(this)
    return this._value
  }

  set value(newVal) {
    if (hasChanged(newVal, this._rawValue)) {
      this._rawValue = newVal
      this._value = toReactive(newVal)
      triggerRefValue(this)
    }
  }
}
export function trackRefValue(ref: any) {
  if (activeEffect) {
    trackEffects(ref.dep || (ref.dep = createDep()))
  }
}

export function triggerRefValue(ref: any) {
  if (ref.dep) {
    triggerEffects(ref.dep)
  }
}

// 判断是否是ref
export function isRef(value: any) {
  return !!(value && value.__v_isRef)
}

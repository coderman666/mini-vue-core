export function isObject(value: any) {
  return value !== null && typeof value === 'object'
}

export function hasChanged(newValue: any, oldValue: any) {
  return !Object.is(newValue, oldValue)
}

export function isString(value: any) {
  return value !== null && typeof value === 'string'
}

export function isFunction(value: any) {
  return value !== null && typeof value === 'function'
}

export function isArray(value: any) {
  return Array.isArray(value)
}
const onRE = /^on[A-Z]/
export const isOn = (key: string) => onRE.test(key)

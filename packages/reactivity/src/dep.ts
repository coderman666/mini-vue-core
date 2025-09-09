import { ReactiveEffect } from "./effect"
import { Dep } from "./effect"

export const createDep = (effects?: ReactiveEffect[]): Dep => {
  return new Set<ReactiveEffect>(effects) as Dep
}
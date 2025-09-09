import { createRenderer } from "packages/runtime-core/src/renderer"
import { nodeOps } from "./nodeOptions"
import { patchProp } from "./patchProp"

const rendererOptions = Object.assign({ patchProp }, nodeOps)

let renderer
function ensureRender() {
  return renderer || (renderer = createRenderer(rendererOptions))
}

export const render = (...args) => {
  ensureRender().render(...args)
}
import { reactive } from '@vue/reactivity'
import { isFunction, isObject } from 'packages/shared'
import { onBeforeMount, onMounted } from './apiLifecycle'

export const enum LifecycleHooks {
  BEFORE_CREATE = 'bc',
  CREATED = 'c',
  BEFORE_MOUNT = 'bm',
  MOUNTED = 'm',
}

let uid = 0
export function createComponentInstance(vnode) {
  const instance = {
    uid: uid++,
    vnode,
    type: vnode.type,
    subTree: null,
    effect: null,
    update: null,
    render: null,
    data: null,
    setupState: null,
    isMounted: false,
    bc: null,
    c: null,
    bm: null,
    m: null,
  }

  return instance
}
//设置组件实例
export function setupComponent(instance) {
  const { setup } = instance.type
  if(setup) {
    const setupResult = setup()
    handleSetupResult(instance, setupResult)
  } else {
    finishComponentSetup(instance)
  }
}

function handleSetupResult(instance, setupResult) {
  if(isFunction(setupResult)) {
    instance.render = setupResult
  }
  finishComponentSetup(instance)
}

export function finishComponentSetup(instance) {
  const Component = instance.type
  if (!instance.render) {
    instance.render = Component.render
  }
  //
  applyOptions(instance)
}
//
function applyOptions(instance: any) {
  const { data: dataOptions, beforeCreate, created, beforeMount, mounted } = instance.type

  if (beforeCreate) {
    callHook(beforeCreate, instance.data)
  }

  if (dataOptions) {
    const data = dataOptions()
    if (isObject(data)) {
      instance.data = reactive(data)
    }
  }

  if (created) {
    callHook(created, instance.data)
  }

  function registerLifecycleHook(register: Function, hook: Function) {
    register(hook?.bind(instance.data), instance)
  }

  registerLifecycleHook(onBeforeMount, beforeMount)
  registerLifecycleHook(onMounted, mounted)
}


function callHook(hook: Function, proxy: any) {
  hook.bind(proxy)()
}

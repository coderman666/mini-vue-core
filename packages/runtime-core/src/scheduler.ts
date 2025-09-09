let isFlushPending = false
const pendingPreFlushCbs: Function[] = []
let currentPromise: Promise<any> | null
export function queuePreFlushCb(cb: Function) {
  queueCb(cb, pendingPreFlushCbs)
}

export function queueCb(cb: Function, pendingQueue?: Function[]) {
  pendingQueue?.push(cb)
  queueFlush()
}

export function queueFlush() {
  if (!isFlushPending) {
    isFlushPending = true
    currentPromise = Promise.resolve().then(flushJobs)
  }
}

function flushJobs() {
  isFlushPending = false
  flushPreFlushCbs()
}

export function flushPreFlushCbs() {
  if (pendingPreFlushCbs.length) {
    let activePreFlushCbs = [...new Set(pendingPreFlushCbs)]
    pendingPreFlushCbs.length = 0

    // 执行
    for (let i = 0; i < activePreFlushCbs.length; i++) {
      activePreFlushCbs[i]()
    }
  }
}

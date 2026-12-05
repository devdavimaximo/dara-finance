import { useSyncExternalStore } from 'react'

/**
 * Atualização do app instalado. A cada deploy o sw.js muda (VERSION); o navegador baixa o novo,
 * que fica "em espera" (sem skipWaiting automático) até a pessoa tocar em Atualizar.
 * Aí ele assume (SKIP_WAITING), o `controllerchange` dispara e a página recarrega na versão nova.
 */
let waiting: ServiceWorker | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function track(reg: ServiceWorkerRegistration) {
  const set = (sw: ServiceWorker | null) => { waiting = sw; emit() }
  if (reg.waiting && navigator.serviceWorker.controller) set(reg.waiting)
  reg.addEventListener('updatefound', () => {
    const sw = reg.installing
    sw?.addEventListener('statechange', () => {
      // Sem controller = primeira instalação: não há versão velha para trocar.
      if (sw.state === 'installed' && navigator.serviceWorker.controller) set(sw)
    })
  })
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    location.reload()
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      track(reg)
      // App instalado fica aberto por dias: procura versão nova ao voltar para ele e de hora em hora.
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}) }
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
      setInterval(check, 60 * 60 * 1000)
    }).catch(() => {})
  })
}

export function applyUpdate() {
  waiting?.postMessage({ type: 'SKIP_WAITING' })
}

export function useUpdateAvailable() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => waiting !== null,
  )
}

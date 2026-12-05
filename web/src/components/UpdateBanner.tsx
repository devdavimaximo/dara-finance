import { useMutationState } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { applyUpdate, useUpdateAvailable } from '../lib/update'

/** "Nova versão disponível": some sozinha depois que a página recarrega na versão nova. */
export function UpdateBanner() {
  const available = useUpdateAvailable()
  const [busy, setBusy] = useState(false)
  // Não recarrega com alterações ainda indo para o servidor.
  const pending = useMutationState({ filters: { mutationKey: ['entries'], status: 'pending' } }).length
  if (!available) return null
  return (
    <div role="status" className="fade-in mb-4 flex items-center gap-3 rounded-2xl bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] px-4 py-2.5 text-sm font-semibold text-accent-text">
      <Sparkles size={17} className="shrink-0" />
      <span className="min-w-0 flex-1">Nova versão do dara disponível.</span>
      <button
        disabled={busy || pending > 0}
        onClick={() => { setBusy(true); applyUpdate() }}
        className="h-9 shrink-0 rounded-xl bg-accent px-4 font-bold text-accent-ink transition hover:brightness-95 disabled:opacity-50"
      >
        {busy ? 'Atualizando…' : 'Atualizar'}
      </button>
    </div>
  )
}

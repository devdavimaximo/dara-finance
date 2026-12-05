import { useState } from 'react'
import { balanceAdjustment, cashAt } from '../lib/analytics'
import { useEntries, useEntryMutations } from '../lib/api'
import { todayISO } from '../lib/dates'
import { money, parseMoney } from '../lib/format'
import { useSession } from '../lib/session'
import { Button, Spinner } from './ui'

/**
 * Ajuste de saldo: a pessoa diz quanto há no banco hoje e o app lança a diferença como um lançamento
 * pago hoje, sem pote ("sem origem"). Funciona offline pela fila normal de lançamentos.
 */
export function AdjustForm({ onDone }: { onDone: () => void }) {
  const { workspace } = useSession()
  const today = todayISO()
  const q = useEntries(workspace.id, today, today)
  const m = useEntryMutations(workspace.id)
  const [amount, setAmount] = useState('')
  if (!q.data) return <Spinner />

  const appCash = cashAt(q.data.items, q.data.balanceBefore, today, today, q.data.flows)
  const negative = amount.trim().startsWith('-')
  const bank = amount.trim() ? (negative ? -1 : 1) * parseMoney(amount.replace('-', '')) : null
  const adj = bank === null ? null : balanceAdjustment(appCash, bank)

  const save = () => {
    if (!adj || bank === null) return
    m.create({
      kind: adj.kind, amountCents: adj.amountCents, dueDate: today, paid: true, paidDate: today, paidAmountCents: null,
      description: adj.kind === 'Income' ? 'Ajuste de saldo (entrada sem origem)' : 'Ajuste de saldo (saída sem origem)',
      notes: `Correção: o app mostrava ${money(appCash)} e o banco tinha ${money(bank)}.`,
      categoryId: null, counterparty: null, method: null, offCash: false, offCashSource: null, repeat: null, goalId: null,
    })
    onDone()
  }

  return (
    <div className="space-y-5 pt-1">
      <p className="text-sm text-muted">
        Esqueceu de lançar alguma coisa? Informe quanto há na conta hoje e a diferença entra como um ajuste,
        sem pote, sem precisar achar cada movimento no extrato.
      </p>
      <div className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">Saldo no app hoje: <b className="num">{money(appCash)}</b></div>
      <div><label className="label">Saldo real no banco</label><input className="field num" inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></div>
      {bank !== null && (
        <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">
          {adj
            ? <>Lança uma <b>{adj.kind === 'Income' ? 'entrada' : 'saída'} sem origem</b> de <b className="num">{money(adj.amountCents)}</b>, paga hoje.</>
            : 'O saldo já bate. Nada a ajustar.'}
        </p>
      )}
      <Button size="lg" className="w-full" disabled={!adj} onClick={save}>Ajustar saldo</Button>
    </div>
  )
}

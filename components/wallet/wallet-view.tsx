'use client'

import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CircleAlert, Coins, Download, ReceiptText, RotateCcw, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CreditAmount, EmptyState, PageHeader, StatCard, TransactionBadge } from '@/components/shared'
import { calculateWalletBalance, getMemberTransactions } from '@/lib/engine'
import { formatDateTime } from '@/lib/format'
import { useAppState } from '@/lib/store'
import type { TransactionType } from '@/lib/types'

type Filter = 'all' | TransactionType

function csvEscape(value: string | number) {
  const s = String(value)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function WalletView() {
  const { state, currentMember } = useAppState()
  const [filter, setFilter] = useState<Filter>('all')

  const transactions = useMemo(() => getMemberTransactions(state, currentMember.id), [state, currentMember.id])
  const ledgerSum = transactions.reduce((acc, t) => acc + t.amount, 0)
  const derived = calculateWalletBalance(state, currentMember.id)
  const reconciled = derived === currentMember.balance

  const earned = transactions.filter((t) => t.type === 'Earning').reduce((a, t) => a + t.amount, 0)
  const spent = transactions.filter((t) => t.type === 'Booking').reduce((a, t) => a + Math.abs(t.amount), 0)
  const refunded = transactions.filter((t) => t.type === 'Refund').reduce((a, t) => a + t.amount, 0)

  const visible = filter === 'all' ? transactions : transactions.filter((t) => t.type === filter)

  const exportCsv = () => {
    const header = ['Transaction ID', 'Type', 'Amount', 'Balance After', 'Date (ISO)', 'Session ID', 'Description']
    const lines = [...transactions]
      .reverse()
      .map((t) => [t.id, t.type, t.amount, t.balanceAfter, t.createdAt, t.sessionId, t.description].map(csvEscape).join(','))
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `skillswap-ledger-${currentMember.name.toLowerCase().replace(/\s+/g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Ledger exported as CSV')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Credit Wallet"
        description={`${currentMember.name}'s time-credit balance and complete transaction ledger.`}
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={transactions.length === 0}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Current balance" value={currentMember.balance} hint="credits available" icon={Coins} tone="primary" />
        <StatCard label="Total earned" value={earned} hint="from completed teaching" icon={ArrowDownLeft} tone="success" />
        <StatCard label="Total spent" value={spent} hint="on session bookings" icon={ArrowUpRight} />
        <StatCard label="Total refunded" value={refunded} hint="from cancellations" icon={RotateCcw} />
      </div>

      <section
        aria-label="Ledger reconciliation"
        className={
          reconciled
            ? 'flex flex-col gap-2 rounded-xl border border-success/30 bg-success/5 p-4 sm:flex-row sm:items-center sm:justify-between'
            : 'flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between'
        }
      >
        <div className="flex items-center gap-2">
          {reconciled ? (
            <ShieldCheck className="size-5 text-success" aria-hidden="true" />
          ) : (
            <CircleAlert className="size-5 text-destructive" aria-hidden="true" />
          )}
          <span className="font-semibold">{reconciled ? 'Ledger reconciled' : 'Ledger mismatch detected'}</span>
        </div>
        <p className="font-mono text-sm tabular-nums">
          {currentMember.startingCredits} starting {ledgerSum >= 0 ? '+' : '−'} {Math.abs(ledgerSum)} ledger ={' '}
          <span className="font-semibold">{derived}</span>
          {reconciled ? ' = wallet balance' : ` ≠ wallet balance ${currentMember.balance}`}
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs md:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold">Transaction history</h2>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="Booking">Booking</TabsTrigger>
              <TabsTrigger value="Refund">Refund</TabsTrigger>
              <TabsTrigger value="Earning">Earning</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Book a session in the marketplace or complete one as a mentor, and every credit movement will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">Transaction</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Type</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Description</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Session</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Date & time</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Amount</th>
                  <th scope="col" className="py-2 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="py-3 pr-3 font-mono text-xs">{t.id}</td>
                    <td className="py-3 pr-3">
                      <TransactionBadge type={t.type} />
                    </td>
                    <td className="py-3 pr-3">{t.description}</td>
                    <td className="py-3 pr-3 font-mono text-xs text-muted-foreground">{t.sessionId}</td>
                    <td className="py-3 pr-3 whitespace-nowrap text-muted-foreground">{formatDateTime(t.createdAt)}</td>
                    <td className="py-3 pr-3 text-right">
                      <CreditAmount amount={t.amount} signed />
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">{t.balanceAfter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

import type { LucideIcon } from 'lucide-react'
import { Coins, Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { BookingStatus, TransactionType } from '@/lib/types'

export function MemberAvatar({
  initials,
  name,
  size = 'md',
  className,
}: {
  initials: string
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/20',
        size === 'sm' && 'size-7 text-xs',
        size === 'md' && 'size-9 text-sm',
        size === 'lg' && 'size-12 text-base',
        className,
      )}
    >
      {initials}
    </span>
  )
}

const STATUS_STYLES: Record<BookingStatus, string> = {
  Booked: 'bg-primary/10 text-primary border-primary/20',
  Completed: 'bg-success/10 text-success border-success/25',
  Cancelled: 'bg-destructive/10 text-destructive border-destructive/25',
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge variant="outline" className={cn('font-medium', STATUS_STYLES[status])}>
      {status}
    </Badge>
  )
}

const TX_STYLES: Record<TransactionType, string> = {
  Booking: 'bg-destructive/10 text-destructive border-destructive/25',
  Refund: 'bg-primary/10 text-primary border-primary/20',
  Earning: 'bg-success/10 text-success border-success/25',
}

export function TransactionBadge({ type }: { type: TransactionType }) {
  return (
    <Badge variant="outline" className={cn('font-medium', TX_STYLES[type])}>
      {type}
    </Badge>
  )
}

export function CreditAmount({ amount, signed = false, className }: { amount: number; signed?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono font-semibold tabular-nums',
        signed && amount > 0 && 'text-success',
        signed && amount < 0 && 'text-destructive',
        className,
      )}
    >
      {signed && amount > 0 ? '+' : ''}
      {amount}
    </span>
  )
}

export function CostPill({ cost }: { cost: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
      <Coins className="size-3.5" aria-hidden="true" />
      {cost} credit{cost === 1 ? '' : 's'}
    </span>
  )
}

export function RatingDisplay({ value, count }: { value: number; count: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-current text-primary" aria-hidden="true" />
      <span className="font-semibold">{count > 0 ? value.toFixed(1) : 'New'}</span>
      <span className="text-muted-foreground">({count})</span>
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{title}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {actions}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: React.ReactNode
  hint?: string
  icon: LucideIcon
  tone?: 'default' | 'success' | 'primary'
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span
          className={cn(
            'flex size-8 items-center justify-center rounded-lg',
            tone === 'default' && 'bg-muted text-muted-foreground',
            tone === 'primary' && 'bg-primary/10 text-primary',
            tone === 'success' && 'bg-success/10 text-success',
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-2xl font-semibold tabular-nums">{value}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
    </div>
  )
}

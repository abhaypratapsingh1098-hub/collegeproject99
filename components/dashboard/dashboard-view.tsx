'use client'

import Link from 'next/link'
import { ArrowRight, CalendarCheck, CalendarX2, CheckCircle2, Coins, ShieldCheck, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CostPill, EmptyState, RatingDisplay, StatCard } from '@/components/shared'
import { RollNumberBadge } from '@/components/app-shell'
import { FULL_REFUND_WINDOW_MS, MAX_ACTIVE_BOOKINGS, STARTING_CREDITS } from '@/lib/config'
import { calculateWalletBalance, getAvailableSlots, getAverageRating } from '@/lib/engine'
import { formatDate, formatRelative, formatTime } from '@/lib/format'
import { useAppState } from '@/lib/store'
import { useNow } from '@/hooks/use-now'

const RULES = [
  `Every member starts with ${STARTING_CREDITS} credits.`,
  'Booking deducts the offer cost immediately.',
  'Mentors earn the credits only when they mark the session completed.',
  `Cancel ${FULL_REFUND_WINDOW_MS / 3600000}+ hours before start for a full refund; later cancellations refund 50%, rounded down.`,
  `Learners can hold at most ${MAX_ACTIVE_BOOKINGS} active bookings, with no overlapping times.`,
]

export function DashboardView() {
  const { state, currentMember } = useAppState()
  const now = useNow()

  const mine = state.bookings.filter((b) => b.learnerId === currentMember.id)
  const upcoming = mine.filter((b) => b.status === 'Booked').sort((a, b) => a.start.localeCompare(b.start))
  const completedLearning = mine.filter((b) => b.status === 'Completed').length
  const earned = state.transactions
    .filter((t) => t.memberId === currentMember.id && t.type === 'Earning')
    .reduce((a, t) => a + t.amount, 0)
  const reconciled = calculateWalletBalance(state, currentMember.id) === currentMember.balance

  const recommended = state.offers
    .filter((o) => o.mentorId !== currentMember.id)
    .map((o) => ({ offer: o, rating: getAverageRating(o), open: getAvailableSlots(state, o, now).length }))
    .filter((r) => r.open > 0 && r.offer.cost <= currentMember.balance)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3)

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-primary">Welcome back</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{currentMember.name}</h1>
          <p className="max-w-xl leading-relaxed text-muted-foreground text-pretty">
            Teach one hour. Learn one hour. Every credit you spend or earn is recorded in your ledger.
          </p>
        </div>
        <RollNumberBadge className="self-start lg:hidden" />
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Wallet balance" value={currentMember.balance} hint="credits available" icon={Coins} tone="primary" />
        <StatCard
          label="Active bookings"
          value={`${upcoming.length}/${MAX_ACTIVE_BOOKINGS}`}
          hint="booking limit"
          icon={CalendarCheck}
        />
        <StatCard label="Sessions learned" value={completedLearning} hint="completed" icon={CheckCircle2} />
        <StatCard label="Credits earned" value={earned} hint="by teaching" icon={TrendingUp} tone="success" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className="flex flex-col gap-3 xl:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Upcoming sessions</h2>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/sessions" />}>
              View all
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarX2}
              title="No upcoming sessions"
              description="Book a session from the marketplace to start learning."
              action={<Button nativeButton={false} render={<Link href="/marketplace" />}>Explore skills</Button>}
            />
          ) : (
            <ul className="flex flex-col divide-y rounded-xl border bg-card shadow-xs">
              {upcoming.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-medium">{b.skillTitle}</span>
                    <span className="text-sm text-muted-foreground">
                      with {b.mentorName} · {formatDate(b.start)}, {formatTime(b.start)}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-primary">{formatRelative(b.start, now)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between pt-3">
            <h2 className="text-lg font-semibold">Recommended for you</h2>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/marketplace" />}>
              Marketplace
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          {recommended.length === 0 ? (
            <p className="text-sm text-muted-foreground">No affordable open offers right now.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {recommended.map(({ offer, rating }) => (
                <Link
                  key={offer.id}
                  href="/marketplace"
                  className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40"
                >
                  <span className="text-xs text-muted-foreground">{offer.category}</span>
                  <span className="font-medium leading-snug">{offer.title}</span>
                  <span className="text-sm text-muted-foreground">{offer.mentorName}</span>
                  <div className="mt-auto flex items-center justify-between pt-1">
                    <RatingDisplay value={rating} count={offer.ratings.length} />
                    <CostPill cost={offer.cost} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4 xl:col-span-2">
          <section className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-xs">
            <h2 className="font-semibold">How credits work</h2>
            <ol className="flex flex-col gap-2.5 text-sm leading-relaxed">
              {RULES.map((rule, i) => (
                <li key={rule} className="flex gap-3">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-muted-foreground">{rule}</span>
                </li>
              ))}
            </ol>
          </section>
          <Link
            href="/wallet"
            className={
              reconciled
                ? 'flex items-center gap-3 rounded-xl border border-success/30 bg-success/5 p-4 text-sm'
                : 'flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm'
            }
          >
            <ShieldCheck className={reconciled ? 'size-5 text-success' : 'size-5 text-destructive'} aria-hidden="true" />
            <span>
              <span className="font-semibold">{reconciled ? 'Ledger reconciled.' : 'Ledger mismatch.'}</span>{' '}
              <span className="text-muted-foreground">Starting credits plus every transaction equals your balance.</span>
            </span>
          </Link>
        </aside>
      </div>
    </div>
  )
}

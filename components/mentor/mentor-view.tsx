'use client'

import { useMemo } from 'react'
import { BookOpen, CheckCircle2, Coins, Hourglass, Presentation } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CostPill, EmptyState, PageHeader, RatingDisplay, StatCard } from '@/components/shared'
import { SessionCard } from '@/components/sessions/session-card'
import { getAvailableSlots, getAverageRating } from '@/lib/engine'
import { formatRelative } from '@/lib/format'
import { useAppState } from '@/lib/store'
import { useNow } from '@/hooks/use-now'
import { CreateOfferDialog } from './create-offer-dialog'

export function MentorView() {
  const { state, currentMember, completeSession } = useAppState()
  const now = useNow(15000)

  const teaching = useMemo(
    () => state.bookings.filter((b) => b.mentorId === currentMember.id && b.status !== 'Cancelled'),
    [state.bookings, currentMember.id],
  )
  const pending = teaching.filter((b) => b.status === 'Booked').sort((a, b) => a.start.localeCompare(b.start))
  const completed = teaching.filter((b) => b.status === 'Completed').sort((a, b) => b.start.localeCompare(a.start))
  const offers = state.offers.filter((o) => o.mentorId === currentMember.id)
  const earned = state.transactions
    .filter((t) => t.memberId === currentMember.id && t.type === 'Earning')
    .reduce((a, t) => a + t.amount, 0)

  const handleComplete = (bookingId: string) => {
    const result = completeSession(bookingId)
    if (!result.ok) {
      toast.error('Cannot complete session', { description: result.error })
      return
    }
    toast.success(`Session completed · +${result.booking.cost} credits`, {
      description: `Your balance is now ${result.balance} credits.`,
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Mentor Desk"
        description={`Teach as ${currentMember.name}: publish offers, then mark sessions completed to earn their credits.`}
        actions={<CreateOfferDialog />}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Credits earned" value={earned} hint="from completed sessions" icon={Coins} tone="success" />
        <StatCard label="Awaiting completion" value={pending.length} hint="booked by learners" icon={Hourglass} tone="primary" />
        <StatCard label="Sessions taught" value={completed.length} hint="completed" icon={CheckCircle2} />
        <StatCard label="Active offers" value={offers.length} hint="in the marketplace" icon={BookOpen} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sessions to teach</h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={Presentation}
            title="No booked sessions"
            description="When a learner books one of your offers, it appears here so you can mark it completed after it starts."
          />
        ) : (
          pending.map((b) => {
            const started = new Date(b.start).getTime() <= now
            return (
              <SessionCard
                key={b.id}
                booking={b}
                now={now}
                counterpartLabel="Learner"
                counterpartName={b.learnerName}
                actions={
                  <Button size="sm" disabled={!started} onClick={() => handleComplete(b.id)}>
                    <CheckCircle2 aria-hidden="true" />
                    Mark completed
                  </Button>
                }
                note={
                  started
                    ? `Completing transfers ${b.cost} credit${b.cost === 1 ? '' : 's'} to your wallet.`
                    : `Not started yet — can be completed after it starts (${formatRelative(b.start, now)}).`
                }
              />
            )
          })
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">My offers</h2>
        {offers.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="You have no offers yet"
            description="Create a skill offer with a few time slots and learners can start booking you."
            action={<CreateOfferDialog />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {offers.map((o) => {
              const open = getAvailableSlots(state, o, now).length
              return (
                <div key={o.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold leading-snug">{o.title}</h3>
                      <span className="font-mono text-xs text-muted-foreground">{o.id}</span>
                    </div>
                    {open === 0 ? (
                      <Badge variant="destructive">FULLY BOOKED</Badge>
                    ) : (
                      <Badge variant="outline" className="border-success/30 text-success">
                        {open} open
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <Badge variant="secondary">{o.category}</Badge>
                    <span className="text-muted-foreground">
                      {o.level} · {o.duration} min
                    </span>
                    <RatingDisplay value={getAverageRating(o)} count={o.ratings.length} />
                    <CostPill cost={o.cost} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {completed.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Completed teaching</h2>
          {completed.map((b) => (
            <SessionCard key={b.id} booking={b} now={now} counterpartLabel="Learner" counterpartName={b.learnerName} />
          ))}
        </section>
      )}
    </div>
  )
}

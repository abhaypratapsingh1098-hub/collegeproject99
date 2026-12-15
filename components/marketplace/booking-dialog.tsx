'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Clock, Coins } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CostPill, MemberAvatar, RatingDisplay, StatusBadge } from '@/components/shared'
import { getAverageRating, getMember, getOffer, isSlotTaken, validateBooking } from '@/lib/engine'
import { formatDate, formatTime } from '@/lib/format'
import { useAppState } from '@/lib/store'
import type { Booking } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useNow } from '@/hooks/use-now'

export function BookingDialog({ offerId, onClose }: { offerId: string | null; onClose: () => void }) {
  return (
    <Dialog open={offerId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {offerId && <BookingFlow key={offerId} offerId={offerId} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function BookingFlow({ offerId, onClose }: { offerId: string; onClose: () => void }) {
  const { state, currentMember, bookSession } = useAppState()
  const now = useNow(15000)
  const [slotId, setSlotId] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<{ booking: Booking; balance: number } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const offer = getOffer(state, offerId)
  if (!offer) return null

  if (confirmed) {
    const b = confirmed.booking
    return (
      <>
        <DialogHeader>
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 className="size-6" aria-hidden="true" />
            <DialogTitle className="text-lg">Session booked</DialogTitle>
          </div>
          <DialogDescription>Your credits were deducted and the slot is now reserved for you.</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-muted/40 p-4 text-sm">
          <dt className="text-muted-foreground">Booking ID</dt>
          <dd className="font-mono font-semibold">{b.id}</dd>
          <dt className="text-muted-foreground">Skill</dt>
          <dd className="font-medium">{b.skillTitle}</dd>
          <dt className="text-muted-foreground">Mentor</dt>
          <dd>{b.mentorName}</dd>
          <dt className="text-muted-foreground">Date</dt>
          <dd>{formatDate(b.start)}</dd>
          <dt className="text-muted-foreground">Time</dt>
          <dd>{formatTime(b.start)}</dd>
          <dt className="text-muted-foreground">Duration</dt>
          <dd>{b.duration} minutes</dd>
          <dt className="text-muted-foreground">Credits deducted</dt>
          <dd className="font-mono font-semibold text-destructive">-{b.cost}</dd>
          <dt className="text-muted-foreground">Updated balance</dt>
          <dd className="font-mono font-semibold text-success">{confirmed.balance} credits</dd>
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <StatusBadge status={b.status} />
          </dd>
        </dl>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Keep browsing
          </Button>
          <Button nativeButton={false} render={<Link href="/sessions" />} onClick={onClose}>
            Go to My Sessions
          </Button>
        </DialogFooter>
      </>
    )
  }

  const mentor = getMember(state, offer.mentorId)
  const futureSlots = offer.slots
    .filter((s) => new Date(s.start).getTime() > now)
    .sort((a, b) => a.start.localeCompare(b.start))
  const isOwn = offer.mentorId === currentMember.id

  const validation = slotId ? validateBooking(state, currentMember.id, offer.id, slotId, now) : null
  const blockingError = isOwn
    ? 'You cannot book your own skill offer.'
    : validation && !validation.ok
      ? validation.error
      : null

  const handleConfirm = () => {
    if (!slotId) return
    setSubmitting(true)
    const result = bookSession(offer.id, slotId)
    setSubmitting(false)
    if (!result.ok) {
      toast.error('Booking blocked', { description: result.error })
      return
    }
    toast.success(`Booked ${result.booking.skillTitle}`, {
      description: `${result.booking.cost} credits deducted · Booking ID ${result.booking.id}`,
    })
    setConfirmed({ booking: result.booking, balance: result.balance })
  }

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{offer.category}</Badge>
          <Badge variant="outline">{offer.level}</Badge>
          <span className="font-mono text-[11px] text-muted-foreground">{offer.id}</span>
        </div>
        <DialogTitle className="text-xl text-balance">{offer.title}</DialogTitle>
        <DialogDescription className="leading-relaxed">{offer.description}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
        <div className="flex items-center gap-2.5">
          <MemberAvatar initials={mentor?.initials ?? '?'} name={offer.mentorName} />
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{offer.mentorName}</span>
            <RatingDisplay value={getAverageRating(offer)} count={offer.ratings.length} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden="true" />
            {offer.duration} min
          </span>
          <CostPill cost={offer.cost} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Choose a time slot</legend>
        {futureSlots.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming slots for this offer.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {futureSlots.map((slot) => {
              const taken = isSlotTaken(state, offer.id, slot.id)
              const selected = slot.id === slotId
              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={isOwn}
                  onClick={() => setSlotId(slot.id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                    selected ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'hover:bg-muted',
                    taken && 'bg-muted/60',
                  )}
                >
                  <span className="flex flex-col">
                    <span className={cn('font-medium', taken && 'text-muted-foreground line-through')}>
                      {formatDate(slot.start)}
                    </span>
                    <span className="text-muted-foreground">{formatTime(slot.start)}</span>
                  </span>
                  {taken ? (
                    <Badge variant="destructive">Taken</Badge>
                  ) : (
                    <Badge variant="outline" className="border-success/30 text-success">
                      Open
                    </Badge>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </fieldset>

      {blockingError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{blockingError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Coins className="size-4" aria-hidden="true" />
          Your balance
        </span>
        <span className="font-mono font-semibold">
          {currentMember.balance}
          {slotId && !blockingError && (
            <span className="text-muted-foreground">
              {' → '}
              {currentMember.balance - offer.cost}
            </span>
          )}
        </span>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button onClick={handleConfirm} disabled={!slotId || !!blockingError || submitting}>
          {submitting ? 'Booking…' : `Confirm booking · ${offer.cost} credit${offer.cost === 1 ? '' : 's'}`}
        </Button>
      </DialogFooter>
    </>
  )
}

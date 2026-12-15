'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarX2, Star, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, PageHeader } from '@/components/shared'
import { MAX_ACTIVE_BOOKINGS } from '@/lib/config'
import { useAppState } from '@/lib/store'
import type { Booking, BookingStatus } from '@/lib/types'
import { useNow } from '@/hooks/use-now'
import { CancelDialog } from './cancel-dialog'
import { RatingDialog } from './rating-dialog'
import { SessionCard } from './session-card'

type Filter = 'all' | BookingStatus

export function SessionsView() {
  const { state, currentMember } = useAppState()
  const now = useNow()
  const [filter, setFilter] = useState<Filter>('Booked')
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [rateId, setRateId] = useState<string | null>(null)

  const mine = useMemo(
    () =>
      state.bookings
        .filter((b) => b.learnerId === currentMember.id)
        .sort((a, b) =>
          a.status === 'Booked' && b.status === 'Booked' ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start),
        ),
    [state.bookings, currentMember.id],
  )
  const counts = {
    all: mine.length,
    Booked: mine.filter((b) => b.status === 'Booked').length,
    Completed: mine.filter((b) => b.status === 'Completed').length,
    Cancelled: mine.filter((b) => b.status === 'Cancelled').length,
  }
  const visible = filter === 'all' ? mine : mine.filter((b) => b.status === filter)
  const findBooking = (id: string | null): Booking | null => (id ? (state.bookings.find((b) => b.id === id) ?? null) : null)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Sessions"
        description={`Sessions ${currentMember.name} booked as a learner. Active bookings: ${counts.Booked} of ${MAX_ACTIVE_BOOKINGS}.`}
        actions={<Button nativeButton={false} render={<Link href="/marketplace" />}>Book a session</Button>}
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="Booked">Upcoming ({counts.Booked})</TabsTrigger>
          <TabsTrigger value="Completed">Completed ({counts.Completed})</TabsTrigger>
          <TabsTrigger value="Cancelled">Cancelled ({counts.Cancelled})</TabsTrigger>
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title={filter === 'Booked' ? 'No upcoming sessions' : 'Nothing here yet'}
          description="Browse the marketplace to book a session with a peer mentor using your time credits."
          action={
            <Button variant="outline" nativeButton={false} render={<Link href="/marketplace" />}>
              Explore the marketplace
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((b) => {
            let actions: React.ReactNode = null
            let note: React.ReactNode = null
            if (b.status === 'Booked') {
              actions = (
                <Button variant="outline" size="sm" onClick={() => setCancelId(b.id)}>
                  <XCircle aria-hidden="true" />
                  Cancel
                </Button>
              )
              note = 'Full refund if cancelled 2+ hours before start, otherwise 50%.'
            } else if (b.status === 'Completed') {
              actions = (
                <>
                  <Button variant="outline" size="sm" disabled aria-describedby={`note-${b.id}`}>
                    <XCircle aria-hidden="true" />
                    Cancel
                  </Button>
                  <Button size="sm" disabled={b.rating !== undefined} onClick={() => setRateId(b.id)}>
                    <Star aria-hidden="true" />
                    {b.rating !== undefined ? 'Rated' : 'Rate session'}
                  </Button>
                </>
              )
              note = (
                <span id={`note-${b.id}`}>
                  Completed sessions cannot be cancelled.
                  {b.rating !== undefined && ' You have already rated this session.'}
                </span>
              )
            }
            return (
              <SessionCard
                key={b.id}
                booking={b}
                now={now}
                counterpartLabel="Mentor"
                counterpartName={b.mentorName}
                actions={actions}
                note={note}
              />
            )
          })}
        </div>
      )}

      <CancelDialog booking={findBooking(cancelId)} onClose={() => setCancelId(null)} />
      <RatingDialog booking={findBooking(rateId)} onClose={() => setRateId(null)} />
    </div>
  )
}

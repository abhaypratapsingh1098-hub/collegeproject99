'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAppState } from '@/lib/store'
import type { Booking } from '@/lib/types'
import { cn } from '@/lib/utils'

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

export function RatingDialog({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  return (
    <Dialog open={booking !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {booking && <RatingForm key={booking.id} booking={booking} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function RatingForm({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const { submitRating } = useAppState()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const shown = hover || rating

  const submit = () => {
    const result = submitRating(booking.id, rating)
    if (!result.ok) {
      toast.error('Rating not saved', { description: result.error })
      return
    }
    toast.success(`Rated ${booking.skillTitle} ${rating}/5`, {
      description: `New average rating: ${result.average.toFixed(1)}`,
    })
    onClose()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Rate your session</DialogTitle>
        <DialogDescription>
          How was {booking.skillTitle} with {booking.mentorName}? Each session can be rated once.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col items-center gap-2 py-2">
        <div role="radiogroup" aria-label="Rating from 1 to 5" className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="rounded-md p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Star
                className={cn('size-9 transition-colors', n <= shown ? 'fill-primary text-primary' : 'text-muted-foreground/40')}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
        <p className="h-5 text-sm font-medium text-muted-foreground">{LABELS[shown]}</p>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Not now
        </Button>
        <Button onClick={submit} disabled={rating === 0}>
          Submit rating
        </Button>
      </DialogFooter>
    </>
  )
}

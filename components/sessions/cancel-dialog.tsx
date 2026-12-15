'use client'

import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { calculateRefund } from '@/lib/engine'
import { formatDate, formatRelative, formatTime } from '@/lib/format'
import { useAppState } from '@/lib/store'
import type { Booking } from '@/lib/types'
import { useNow } from '@/hooks/use-now'

export function CancelDialog({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { cancelSession } = useAppState()
  const now = useNow(10000)
  const preview = booking ? calculateRefund(booking.cost, booking.start, now) : null

  const handleCancel = () => {
    if (!booking) return
    const result = cancelSession(booking.id)
    if (!result.ok) {
      toast.error('Cancellation blocked', { description: result.error })
      onClose()
      return
    }
    toast.success(`Cancelled ${booking.skillTitle}`, {
      description: `Refunded ${result.refund} of ${booking.cost} credits. New balance: ${result.balance}.`,
    })
    onClose()
  }

  return (
    <AlertDialog open={booking !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        {booking && preview && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this session?</AlertDialogTitle>
              <AlertDialogDescription>
                {booking.skillTitle} with {booking.mentorName} on {formatDate(booking.start)} at{' '}
                {formatTime(booking.start)} (starts {formatRelative(booking.start, now)}).
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Credits paid</span>
                <span className="font-mono font-semibold">{booking.cost}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Refund</span>
                <span className={`font-mono font-semibold ${preview.isFull ? 'text-success' : 'text-destructive'}`}>
                  {preview.refund} ({preview.isFull ? '100%' : '50%'})
                </span>
              </div>
              <p className="border-t pt-2 text-xs leading-relaxed text-muted-foreground">{preview.reason}</p>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep session</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleCancel}>
                Cancel & refund {preview.refund}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

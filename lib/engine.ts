import {
  FULL_REFUND_WINDOW_MS,
  MAX_ACTIVE_BOOKINGS,
} from './config'
import {
  CATEGORIES,
  DURATIONS,
  SKILL_LEVELS,
  type AppState,
  type Booking,
  type Category,
  type Duration,
  type Member,
  type Offer,
  type Result,
  type SkillLevel,
  type Slot,
  type Transaction,
  type TransactionType,
} from './types'

const MINUTE = 60 * 1000

export function generateId(prefix: string, existing: Iterable<string> = []): string {
  const taken = new Set(existing)
  for (;;) {
    const raw =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`
    const id = `${prefix}-${raw.replace(/-/g, '').slice(0, 8).toUpperCase()}`
    if (!taken.has(id)) return id
  }
}

export function getMember(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId)
}

export function getOffer(state: AppState, offerId: string): Offer | undefined {
  return state.offers.find((o) => o.id === offerId)
}

export function sessionEnd(start: string, duration: number): number {
  return new Date(start).getTime() + duration * MINUTE
}

export function detectTimeOverlap(
  aStart: string,
  aDuration: number,
  bStart: string,
  bDuration: number,
): boolean {
  const a0 = new Date(aStart).getTime()
  const b0 = new Date(bStart).getTime()
  return a0 < b0 + bDuration * MINUTE && b0 < a0 + aDuration * MINUTE
}

/** A slot is held by any booking that has not been cancelled. */
export function isSlotTaken(state: AppState, offerId: string, slotId: string): boolean {
  return state.bookings.some(
    (b) => b.offerId === offerId && b.slotId === slotId && b.status !== 'Cancelled',
  )
}

export function getAvailableSlots(state: AppState, offer: Offer, now: number): Slot[] {
  return offer.slots
    .filter((s) => new Date(s.start).getTime() > now && !isSlotTaken(state, offer.id, s.id))
    .sort((a, b) => a.start.localeCompare(b.start))
}

export function getAverageRating(offer: Offer): number {
  if (offer.ratings.length === 0) return 0
  const sum = offer.ratings.reduce((acc, r) => acc + r, 0)
  return Math.round((sum / offer.ratings.length) * 10) / 10
}

export function getActiveBookings(state: AppState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked')
}

export function getMemberTransactions(state: AppState, memberId: string): Transaction[] {
  return state.transactions
    .filter((t) => t.memberId === memberId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Wallet balance derived purely from the ledger: starting credits + sum of all entries. */
export function calculateWalletBalance(state: AppState, memberId: string): number {
  const member = getMember(state, memberId)
  if (!member) return 0
  return state.transactions
    .filter((t) => t.memberId === memberId)
    .reduce((acc, t) => acc + t.amount, member.startingCredits)
}

export function isLedgerReconciled(state: AppState, memberId: string): boolean {
  const member = getMember(state, memberId)
  return !!member && member.balance === calculateWalletBalance(state, memberId)
}

/** The only function allowed to change a wallet balance. Balance and ledger move together. */
export function addLedgerTransaction(
  state: AppState,
  input: {
    memberId: string
    type: TransactionType
    amount: number
    sessionId: string
    description: string
    now: number
  },
): Result<{ transaction: Transaction }> {
  if (!Number.isInteger(input.amount)) {
    return { ok: false, error: 'Credit amounts must be whole numbers.' }
  }
  const member = getMember(state, input.memberId)
  if (!member) return { ok: false, error: 'Member not found.' }

  const balanceAfter = member.balance + input.amount
  if (balanceAfter < 0) {
    return { ok: false, error: 'This transaction would make the wallet balance negative.' }
  }

  const transaction: Transaction = {
    id: generateId('TX', state.transactions.map((t) => t.id)),
    memberId: member.id,
    type: input.type,
    amount: input.amount,
    balanceAfter,
    createdAt: new Date(input.now).toISOString(),
    sessionId: input.sessionId,
    description: input.description,
  }

  return {
    ok: true,
    transaction,
    state: {
      ...state,
      members: state.members.map((m) => (m.id === member.id ? { ...m, balance: balanceAfter } : m)),
      transactions: [...state.transactions, transaction],
    },
  }
}

export function validateBooking(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: number,
): { ok: true } | { ok: false; error: string } {
  const learner = getMember(state, learnerId)
  if (!learner) return { ok: false, error: 'Select a valid member before booking.' }

  const offer = getOffer(state, offerId)
  if (!offer) return { ok: false, error: 'This skill offer no longer exists.' }

  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own skill offer.' }
  }

  const slot = offer.slots.find((s) => s.id === slotId)
  if (!slot) return { ok: false, error: 'Please choose a time slot for this session.' }

  if (new Date(slot.start).getTime() <= now) {
    return { ok: false, error: 'This slot is in the past and can no longer be booked.' }
  }

  if (isSlotTaken(state, offerId, slotId)) {
    return { ok: false, error: 'This slot has already been booked by another learner.' }
  }

  if (learner.balance < offer.cost) {
    return {
      ok: false,
      error: `Insufficient credits: this session costs ${offer.cost} credit${offer.cost === 1 ? '' : 's'} but your balance is ${learner.balance}.`,
    }
  }

  const active = getActiveBookings(state, learnerId)
  if (active.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings. Cancel or complete one first.`,
    }
  }

  const clash = active.find((b) => detectTimeOverlap(slot.start, offer.duration, b.start, b.duration))
  if (clash) {
    return {
      ok: false,
      error: `Time conflict: this slot overlaps your booked session "${clash.skillTitle}" (${clash.id}).`,
    }
  }

  return { ok: true }
}

export function bookSession(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: number,
  createdAt: number = now,
): Result<{ booking: Booking; balance: number }> {
  const check = validateBooking(state, learnerId, offerId, slotId, now)
  if (!check.ok) return check

  const learner = getMember(state, learnerId)!
  const offer = getOffer(state, offerId)!
  const slot = offer.slots.find((s) => s.id === slotId)!

  const booking: Booking = {
    id: generateId('BK', state.bookings.map((b) => b.id)),
    offerId: offer.id,
    slotId: slot.id,
    learnerId: learner.id,
    learnerName: learner.name,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    skillTitle: offer.title,
    category: offer.category,
    start: slot.start,
    duration: offer.duration,
    cost: offer.cost,
    status: 'Booked',
    createdAt: new Date(createdAt).toISOString(),
  }

  const withBooking: AppState = { ...state, bookings: [...state.bookings, booking] }
  const ledger = addLedgerTransaction(withBooking, {
    memberId: learner.id,
    type: 'Booking',
    amount: -offer.cost,
    sessionId: booking.id,
    description: `Booked "${offer.title}" with ${offer.mentorName}`,
    now: createdAt,
  })
  if (!ledger.ok) return ledger

  return { ok: true, state: ledger.state, booking, balance: ledger.transaction.balanceAfter }
}

export function calculateRefund(
  cost: number,
  sessionStart: string,
  now: number,
): { refund: number; isFull: boolean; reason: string } {
  const msUntilStart = new Date(sessionStart).getTime() - now
  if (msUntilStart >= FULL_REFUND_WINDOW_MS) {
    return {
      refund: cost,
      isFull: true,
      reason: 'Cancelled at least 2 hours before the start time — 100% refund.',
    }
  }
  return {
    refund: Math.floor(cost / 2),
    isFull: false,
    reason: 'Cancelled less than 2 hours before the start time — 50% refund (rounded down).',
  }
}

export function cancelSession(
  state: AppState,
  bookingId: string,
  actorId: string,
  now: number,
): Result<{ booking: Booking; refund: number; reason: string; balance: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, error: 'Booking not found.' }
  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' }
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'Completed sessions cannot be cancelled.' }
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'This session has already been cancelled.' }
  }

  const { refund, reason } = calculateRefund(booking.cost, booking.start, now)
  const updated: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: new Date(now).toISOString(),
    refundAmount: refund,
  }

  const withCancel: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updated : b)),
  }
  const ledger = addLedgerTransaction(withCancel, {
    memberId: booking.learnerId,
    type: 'Refund',
    amount: refund,
    sessionId: booking.id,
    description: `Refund for "${booking.skillTitle}" (${refund}/${booking.cost} credits)`,
    now,
  })
  if (!ledger.ok) return ledger

  return {
    ok: true,
    state: ledger.state,
    booking: updated,
    refund,
    reason,
    balance: ledger.transaction.balanceAfter,
  }
}

export function completeSession(
  state: AppState,
  bookingId: string,
  actorId: string,
  now: number,
): Result<{ booking: Booking; balance: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, error: 'Booking not found.' }
  if (booking.mentorId !== actorId) {
    return { ok: false, error: 'Only the mentor who owns this offer can complete the session.' }
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be completed.' }
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already completed. Credits were already earned.' }
  }
  if (now < new Date(booking.start).getTime()) {
    return {
      ok: false,
      error: 'This session has not started yet. You can mark it completed once the start time has passed.',
    }
  }

  const updated: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: new Date(now).toISOString(),
  }
  const withComplete: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updated : b)),
  }
  const ledger = addLedgerTransaction(withComplete, {
    memberId: booking.mentorId,
    type: 'Earning',
    amount: booking.cost,
    sessionId: booking.id,
    description: `Earned for teaching "${booking.skillTitle}" to ${booking.learnerName}`,
    now,
  })
  if (!ledger.ok) return ledger

  return { ok: true, state: ledger.state, booking: updated, balance: ledger.transaction.balanceAfter }
}

export function submitRating(
  state: AppState,
  bookingId: string,
  actorId: string,
  rating: number,
  now: number,
): Result<{ booking: Booking; average: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, error: 'Booking not found.' }
  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner of this session can rate it.' }
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'You can only rate sessions that have been completed.' }
  }
  if (booking.rating !== undefined) {
    return { ok: false, error: 'You have already rated this session. Each session can be rated once.' }
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Ratings must be a whole number from 1 to 5.' }
  }
  const offer = getOffer(state, booking.offerId)
  if (!offer) return { ok: false, error: 'The offer for this session no longer exists.' }

  const updatedOffer: Offer = { ...offer, ratings: [...offer.ratings, rating] }
  const updated: Booking = { ...booking, rating, ratedAt: new Date(now).toISOString() }

  return {
    ok: true,
    booking: updated,
    average: getAverageRating(updatedOffer),
    state: {
      ...state,
      offers: state.offers.map((o) => (o.id === offer.id ? updatedOffer : o)),
      bookings: state.bookings.map((b) => (b.id === bookingId ? updated : b)),
    },
  }
}

export interface OfferInput {
  title: string
  description: string
  category: string
  level: string
  duration: number
  cost: number
  slots: string[]
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: OfferInput,
  now: number,
): Result<{ offer: Offer }> {
  const mentor = getMember(state, mentorId)
  if (!mentor) return { ok: false, error: 'Select a valid member before creating an offer.' }

  const fieldErrors: Record<string, string> = {}
  const title = input.title.trim()
  if (!title) fieldErrors.title = 'Skill title is required.'
  else if (title.length < 3) fieldErrors.title = 'Skill title must be at least 3 characters.'
  else if (title.length > 80) fieldErrors.title = 'Skill title must be 80 characters or fewer.'

  if (input.description.trim().length > 240) {
    fieldErrors.description = 'Description must be 240 characters or fewer.'
  }
  if (!CATEGORIES.includes(input.category as Category)) {
    fieldErrors.category = 'Please choose a category.'
  }
  if (!SKILL_LEVELS.includes(input.level as SkillLevel)) {
    fieldErrors.level = 'Skill level must be Beginner, Intermediate, or Advanced.'
  }
  if (!DURATIONS.includes(input.duration as Duration)) {
    fieldErrors.duration = 'Duration must be 30 or 60 minutes.'
  }
  if (!Number.isInteger(input.cost) || input.cost < 1 || input.cost > 5) {
    fieldErrors.cost = 'Credit cost must be a whole number from 1 to 5.'
  }

  const filled = input.slots.map((s) => s.trim()).filter(Boolean)
  const parsed = filled.map((s) => new Date(s))
  if (filled.length === 0) {
    fieldErrors.slots = 'Add at least one available time slot.'
  } else if (parsed.some((d) => Number.isNaN(d.getTime()))) {
    fieldErrors.slots = 'One or more time slots are not valid dates.'
  } else if (parsed.some((d) => d.getTime() <= now)) {
    fieldErrors.slots = 'All time slots must be in the future.'
  } else {
    const isos = parsed.map((d) => d.toISOString()).sort()
    const dur = DURATIONS.includes(input.duration as Duration) ? input.duration : 30
    for (let i = 1; i < isos.length; i++) {
      if (detectTimeOverlap(isos[i - 1], dur, isos[i], dur)) {
        fieldErrors.slots = 'Time slots must not duplicate or overlap each other.'
        break
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please fix the highlighted fields.', fieldErrors }
  }

  const slotIds: string[] = []
  const slots: Slot[] = parsed
    .map((d) => d.toISOString())
    .sort()
    .map((start) => {
      const id = generateId('SL', slotIds)
      slotIds.push(id)
      return { id, start }
    })

  const offer: Offer = {
    id: generateId('OF', state.offers.map((o) => o.id)),
    title,
    description: input.description.trim(),
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category as Category,
    level: input.level as SkillLevel,
    duration: input.duration as Duration,
    cost: input.cost,
    ratings: [],
    slots,
    createdAt: new Date(now).toISOString(),
  }

  return { ok: true, offer, state: { ...state, offers: [...state.offers, offer] } }
}

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const
export type SkillLevel = (typeof SKILL_LEVELS)[number]

export const DURATIONS = [30, 60] as const
export type Duration = (typeof DURATIONS)[number]

export const CATEGORIES = [
  'Programming',
  'Web Development',
  'AI & Machine Learning',
  'Design',
  'Languages',
  'Mathematics',
  'Music',
  'Communication',
  'Photography',
] as const
export type Category = (typeof CATEGORIES)[number]

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled'
export type TransactionType = 'Booking' | 'Refund' | 'Earning'

export interface Member {
  id: string
  name: string
  initials: string
  headline: string
  startingCredits: number
  balance: number
}

export interface Slot {
  id: string
  start: string
}

export interface Offer {
  id: string
  title: string
  description: string
  mentorId: string
  mentorName: string
  category: Category
  level: SkillLevel
  duration: Duration
  cost: number
  ratings: number[]
  slots: Slot[]
  createdAt: string
}

export interface Booking {
  id: string
  offerId: string
  slotId: string
  learnerId: string
  learnerName: string
  mentorId: string
  mentorName: string
  skillTitle: string
  category: Category
  start: string
  duration: Duration
  cost: number
  status: BookingStatus
  createdAt: string
  cancelledAt?: string
  refundAmount?: number
  completedAt?: string
  rating?: number
  ratedAt?: string
}

export interface Transaction {
  id: string
  memberId: string
  type: TransactionType
  amount: number
  balanceAfter: number
  createdAt: string
  sessionId: string
  description: string
}

export interface AppState {
  version: 1
  members: Member[]
  offers: Offer[]
  bookings: Booking[]
  transactions: Transaction[]
  currentMemberId: string
}

export type Result<T = object> =
  | ({ ok: true; state: AppState } & T)
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

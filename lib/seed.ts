import { STARTING_CREDITS } from './config'
import { bookSession, cancelSession, completeSession, submitRating } from './engine'
import type { AppState, Category, Duration, Member, Offer, Result, SkillLevel, Slot } from './types'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const SLOT_HOURS = [9, 11, 14, 16, 18, 20]

const MEMBERS: Array<Omit<Member, 'balance' | 'startingCredits'>> = [
  { id: 'M-ADITI', name: 'Aditi Sharma', initials: 'AS', headline: 'Frontend engineer & design nerd' },
  { id: 'M-RAHUL', name: 'Rahul Verma', initials: 'RV', headline: 'Data science student, weekend guitarist' },
  { id: 'M-PRIYA', name: 'Priya Singh', initials: 'PS', headline: 'Maths tutor and portrait photographer' },
  { id: 'M-ARJUN', name: 'Arjun Mehta', initials: 'AM', headline: 'Competitive programmer, full-stack dev' },
  { id: 'M-NEHA', name: 'Neha Gupta', initials: 'NG', headline: 'Polyglot and communication coach' },
]

interface OfferSeed {
  key: string
  title: string
  description: string
  mentorId: string
  category: Category
  level: SkillLevel
  duration: Duration
  cost: number
  ratings: number[]
  slotCount?: number
}

const OFFERS: OfferSeed[] = [
  { key: 'react', title: 'React Hooks in Practice', description: 'useState, useEffect, custom hooks and the patterns that keep components clean.', mentorId: 'M-ADITI', category: 'Web Development', level: 'Intermediate', duration: 60, cost: 3, ratings: [5, 5, 4, 5, 4, 5] },
  { key: 'figma', title: 'UI Design Fundamentals in Figma', description: 'Layout grids, auto-layout and components for your first real interface.', mentorId: 'M-ADITI', category: 'Design', level: 'Beginner', duration: 60, cost: 2, ratings: [4, 5, 4, 4] },
  { key: 'speaking', title: 'Public Speaking Warm-ups', description: 'Short drills to beat stage fright before presentations and vivas.', mentorId: 'M-ADITI', category: 'Communication', level: 'Beginner', duration: 30, cost: 1, ratings: [5, 4, 4] },
  { key: 'python', title: 'Python for Data Analysis', description: 'Pandas fundamentals: loading, cleaning and summarising real datasets.', mentorId: 'M-RAHUL', category: 'Programming', level: 'Beginner', duration: 60, cost: 3, ratings: [5, 4, 5, 5, 5] },
  { key: 'nn', title: 'Intro to Neural Networks', description: 'Build intuition for backpropagation and train a small network from scratch.', mentorId: 'M-RAHUL', category: 'AI & Machine Learning', level: 'Advanced', duration: 60, cost: 5, ratings: [5, 5, 4, 5] },
  { key: 'guitar', title: 'Guitar Chords for Beginners', description: 'Open chords, strumming patterns and your first full song.', mentorId: 'M-RAHUL', category: 'Music', level: 'Beginner', duration: 30, cost: 2, ratings: [4, 4, 3, 5] },
  { key: 'calculus', title: 'Calculus Problem Solving', description: 'Limits, derivatives and integration techniques with exam-style problems.', mentorId: 'M-PRIYA', category: 'Mathematics', level: 'Intermediate', duration: 60, cost: 2, ratings: [5, 4, 5] },
  { key: 'spanish', title: 'Conversational Spanish', description: 'Everyday phrases, pronunciation and a relaxed speaking practice.', mentorId: 'M-PRIYA', category: 'Languages', level: 'Beginner', duration: 30, cost: 2, ratings: [4, 5, 4, 4, 5] },
  { key: 'portrait', title: 'Portrait Photography Basics', description: 'Natural light, posing and framing for flattering portraits.', mentorId: 'M-PRIYA', category: 'Photography', level: 'Intermediate', duration: 60, cost: 4, ratings: [5, 5, 4] },
  { key: 'dsa', title: 'Data Structures & Algorithms', description: 'Arrays to graphs, with a focus on solving interview-style problems.', mentorId: 'M-ARJUN', category: 'Programming', level: 'Advanced', duration: 60, cost: 3, ratings: [5, 5, 5, 4, 5, 4] },
  { key: 'nextjs', title: 'Next.js Full-Stack Apps', description: 'App Router, server actions and deploying a real project to Vercel.', mentorId: 'M-ARJUN', category: 'Web Development', level: 'Advanced', duration: 60, cost: 5, ratings: [5, 4, 5] },
  { key: 'prompt', title: 'Prompt Engineering Essentials', description: 'Write prompts that get reliable, structured answers from LLMs.', mentorId: 'M-ARJUN', category: 'AI & Machine Learning', level: 'Intermediate', duration: 30, cost: 2, ratings: [4, 4, 5] },
  { key: 'hindi', title: 'Hindi Conversation Practice', description: 'Friendly conversation practice for beginners, from greetings onwards.', mentorId: 'M-NEHA', category: 'Languages', level: 'Beginner', duration: 30, cost: 1, ratings: [5, 5, 4, 5], slotCount: 2 },
  { key: 'stats', title: 'Statistics for Exams', description: 'Probability, distributions and hypothesis testing made approachable.', mentorId: 'M-NEHA', category: 'Mathematics', level: 'Beginner', duration: 30, cost: 2, ratings: [4, 3, 4, 4] },
  { key: 'mobilephoto', title: 'Mobile Photo Editing', description: 'Edit phone photos like a pro using free apps and simple presets.', mentorId: 'M-NEHA', category: 'Photography', level: 'Beginner', duration: 30, cost: 1, ratings: [4, 5, 3] },
  { key: 'interview', title: 'Interview Communication Skills', description: 'Structure answers with STAR and practise a mock interview.', mentorId: 'M-NEHA', category: 'Communication', level: 'Intermediate', duration: 60, cost: 3, ratings: [5, 4, 4, 5] },
]

function atLocalHour(now: number, dayOffset: number, hour: number): string {
  const d = new Date(now)
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

function roundTo5Min(ms: number): string {
  const step = 5 * MINUTE
  return new Date(Math.floor(ms / step) * step).toISOString()
}

function unwrap<T>(result: Result<T>, label: string): AppState {
  if (!result.ok) throw new Error(`[seed] ${label} failed: ${result.error}`)
  return result.state
}

export function createSeedState(now: number = Date.now()): AppState {
  const members: Member[] = MEMBERS.map((m) => ({
    ...m,
    startingCredits: STARTING_CREDITS,
    balance: STARTING_CREDITS,
  }))
  const nameOf = (id: string) => members.find((m) => m.id === id)!.name

  const offers: Offer[] = OFFERS.map((seed, i) => {
    const count = seed.slotCount ?? 4
    const slots: Slot[] = Array.from({ length: count }, (_, j) => ({
      id: `SL-${seed.key.toUpperCase()}-${j + 1}`,
      start: atLocalHour(now, 1 + ((i + j * 2) % 6), SLOT_HOURS[(i + j * 3) % SLOT_HOURS.length]),
    }))
    return {
      id: `OF-${seed.key.toUpperCase()}`,
      title: seed.title,
      description: seed.description,
      mentorId: seed.mentorId,
      mentorName: nameOf(seed.mentorId),
      category: seed.category,
      level: seed.level,
      duration: seed.duration,
      cost: seed.cost,
      ratings: seed.ratings,
      slots,
      createdAt: new Date(now - 7 * DAY).toISOString(),
    }
  })

  const pastReact = roundTo5Min(now - 30 * MINUTE)
  const pastCalculus = atLocalHour(now - 2 * DAY, 0, 16)
  const pastPrompt = atLocalHour(now - 3 * DAY, 0, 11)
  const soonDsa = roundTo5Min(now + 75 * MINUTE)
  const addSlot = (offerId: string, slot: Slot) => {
    const offer = offers.find((o) => o.id === offerId)!
    offer.slots = [...offer.slots, slot].sort((a, b) => a.start.localeCompare(b.start))
  }
  addSlot('OF-REACT', { id: 'SL-REACT-LIVE', start: pastReact })
  addSlot('OF-CALCULUS', { id: 'SL-CALCULUS-PAST', start: pastCalculus })
  addSlot('OF-PROMPT', { id: 'SL-PROMPT-PAST', start: pastPrompt })
  addSlot('OF-DSA', { id: 'SL-DSA-SOON', start: soonDsa })

  let state: AppState = {
    version: 1,
    members,
    offers,
    bookings: [],
    transactions: [],
    currentMemberId: 'M-ADITI',
  }

  const t = (iso: string) => new Date(iso).getTime()

  // Rahul: live session with Aditi (started 30 min ago) — Aditi can complete it.
  state = unwrap(bookSession(state, 'M-RAHUL', 'OF-REACT', 'SL-REACT-LIVE', now - DAY), 'rahul-react')

  // Rahul: completed calculus session with Priya — not yet rated.
  state = unwrap(bookSession(state, 'M-RAHUL', 'OF-CALCULUS', 'SL-CALCULUS-PAST', t(pastCalculus) - DAY), 'rahul-calc')
  const calc = state.bookings.find((b) => b.slotId === 'SL-CALCULUS-PAST')!
  state = unwrap(completeSession(state, calc.id, 'M-PRIYA', t(pastCalculus) + HOUR), 'priya-complete')

  // Rahul: DSA session with Arjun starting in ~75 minutes.
  state = unwrap(bookSession(state, 'M-RAHUL', 'OF-DSA', 'SL-DSA-SOON', now - DAY), 'rahul-dsa')

  // Neha booked Aditi's React slot and cancelled early (full refund, slot released).
  state = unwrap(bookSession(state, 'M-NEHA', 'OF-REACT', 'SL-REACT-1', now - DAY), 'neha-react')
  const nehaReact = state.bookings.find((b) => b.learnerId === 'M-NEHA' && b.offerId === 'OF-REACT')!
  state = unwrap(cancelSession(state, nehaReact.id, 'M-NEHA', now - 3 * HOUR), 'neha-cancel')

  // Hindi Conversation is fully booked by Arjun and Priya.
  state = unwrap(bookSession(state, 'M-ARJUN', 'OF-HINDI', 'SL-HINDI-1', now - 2 * HOUR), 'arjun-hindi')
  state = unwrap(bookSession(state, 'M-PRIYA', 'OF-HINDI', 'SL-HINDI-2', now - HOUR), 'priya-hindi')

  // Priya completed and rated Arjun's prompt engineering session.
  state = unwrap(bookSession(state, 'M-PRIYA', 'OF-PROMPT', 'SL-PROMPT-PAST', t(pastPrompt) - DAY), 'priya-prompt')
  const prompt = state.bookings.find((b) => b.slotId === 'SL-PROMPT-PAST')!
  state = unwrap(completeSession(state, prompt.id, 'M-ARJUN', t(pastPrompt) + 40 * MINUTE), 'arjun-complete')
  state = unwrap(submitRating(state, prompt.id, 'M-PRIYA', 5, t(pastPrompt) + 2 * HOUR), 'priya-rate')

  return state
}

export function isValidState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false
  const s = value as Partial<AppState>
  return (
    s.version === 1 &&
    Array.isArray(s.members) &&
    s.members.length > 0 &&
    Array.isArray(s.offers) &&
    Array.isArray(s.bookings) &&
    Array.isArray(s.transactions) &&
    typeof s.currentMemberId === 'string'
  )
}

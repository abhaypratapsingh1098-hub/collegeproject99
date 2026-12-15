'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { STORAGE_KEY } from './config'
import * as engine from './engine'
import { createSeedState, isValidState } from './seed'
import type { AppState, Booking, Member, Offer, Result } from './types'

type Failure = { ok: false; error: string; fieldErrors?: Record<string, string> }
type Success<T> = { ok: true } & T

function readStorage(): AppState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isValidState(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeStorage(state: AppState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage may be full or disabled; in-memory state stays authoritative.
  }
}

interface StoreValue {
  hydrated: boolean
  state: AppState | null
  currentMember: Member | null
  switchMember: (memberId: string) => void
  bookSession: (offerId: string, slotId: string) => Failure | Success<{ booking: Booking; balance: number }>
  cancelSession: (bookingId: string) => Failure | Success<{ refund: number; reason: string; balance: number; booking: Booking }>
  completeSession: (bookingId: string) => Failure | Success<{ booking: Booking; balance: number }>
  submitRating: (bookingId: string, rating: number) => Failure | Success<{ average: number; booking: Booking }>
  createOffer: (input: engine.OfferInput) => Failure | Success<{ offer: Offer }>
  resetDemoData: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function resetDemoData(): AppState {
  return createSeedState(Date.now())
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null)
  const stateRef = useRef<AppState | null>(null)

  useEffect(() => {
    const initial = readStorage() ?? resetDemoData()
    stateRef.current = initial
    writeStorage(initial)
    setState(initial)

    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const next = readStorage()
      if (next) {
        stateRef.current = next
        setState(next)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /**
   * Applies an engine operation to the freshest persisted state.
   * The engine returns a whole new state on success and nothing on failure,
   * so a rejected operation can never partially change wallets, slots or bookings.
   */
  const commit = useCallback(<T,>(run: (current: AppState) => Result<T>): Failure | Success<T> => {
    const base = readStorage() ?? stateRef.current
    if (!base) return { ok: false, error: 'Data is still loading. Please try again.' }
    const result = run(base)
    if (!result.ok) return result
    const { state: next, ...rest } = result as { ok: true; state: AppState } & T
    stateRef.current = next
    writeStorage(next)
    setState(next)
    return rest as Success<T>
  }, [])

  const actorId = () => (readStorage() ?? stateRef.current)?.currentMemberId ?? ''

  const value = useMemo<StoreValue>(
    () => ({
      hydrated: state !== null,
      state,
      currentMember: state ? (engine.getMember(state, state.currentMemberId) ?? null) : null,
      switchMember: (memberId) => {
        commit((s) =>
          engine.getMember(s, memberId)
            ? { ok: true, state: { ...s, currentMemberId: memberId } }
            : { ok: false, error: 'Unknown member.' },
        )
      },
      bookSession: (offerId, slotId) =>
        commit((s) => engine.bookSession(s, actorId(), offerId, slotId, Date.now())),
      cancelSession: (bookingId) =>
        commit((s) => engine.cancelSession(s, bookingId, actorId(), Date.now())),
      completeSession: (bookingId) =>
        commit((s) => engine.completeSession(s, bookingId, actorId(), Date.now())),
      submitRating: (bookingId, rating) =>
        commit((s) => engine.submitRating(s, bookingId, actorId(), rating, Date.now())),
      createOffer: (input) => commit((s) => engine.createOffer(s, actorId(), input, Date.now())),
      resetDemoData: () => {
        const fresh = resetDemoData()
        stateRef.current = fresh
        writeStorage(fresh)
        setState(fresh)
      },
    }),
    [state, commit],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

/** For components rendered only after hydration. */
export function useAppState() {
  const store = useStore()
  if (!store.state || !store.currentMember) {
    throw new Error('useAppState called before the store hydrated')
  }
  return { ...store, state: store.state, currentMember: store.currentMember }
}

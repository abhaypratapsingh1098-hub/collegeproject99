'use client'

import { useMemo, useState } from 'react'
import { Search, SearchX, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState, PageHeader } from '@/components/shared'
import { getAvailableSlots, getAverageRating, getMember } from '@/lib/engine'
import { useAppState } from '@/lib/store'
import { CATEGORIES, SKILL_LEVELS } from '@/lib/types'
import { useNow } from '@/hooks/use-now'
import { BookingDialog } from './booking-dialog'
import { OfferCard } from './offer-card'

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'cost-asc', label: 'Cost: low to high' },
  { value: 'cost-desc', label: 'Cost: high to low' },
  { value: 'rating-desc', label: 'Rating: highest first' },
  { value: 'rating-asc', label: 'Rating: lowest first' },
] as const
type SortKey = (typeof SORTS)[number]['value']

const CATEGORY_ITEMS = [{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]
const LEVEL_ITEMS = [{ value: 'all', label: 'All levels' }, ...SKILL_LEVELS.map((l) => ({ value: l, label: l }))]

export function MarketplaceView() {
  const { state, currentMember } = useAppState()
  const now = useNow()
  const [titleQuery, setTitleQuery] = useState('')
  const [mentorQuery, setMentorQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [level, setLevel] = useState('all')
  const [sort, setSort] = useState<SortKey>('featured')
  const [openOfferId, setOpenOfferId] = useState<string | null>(null)

  const rows = useMemo(() => {
    const t = titleQuery.trim().toLowerCase()
    const m = mentorQuery.trim().toLowerCase()
    const filtered = state.offers
      .filter((o) => !t || o.title.toLowerCase().includes(t))
      .filter((o) => !m || o.mentorName.toLowerCase().includes(m))
      .filter((o) => category === 'all' || o.category === category)
      .filter((o) => level === 'all' || o.level === level)
      .map((offer) => ({
        offer,
        rating: getAverageRating(offer),
        openSlots: getAvailableSlots(state, offer, now).length,
      }))

    const sorted = [...filtered]
    if (sort === 'cost-asc') sorted.sort((a, b) => a.offer.cost - b.offer.cost)
    if (sort === 'cost-desc') sorted.sort((a, b) => b.offer.cost - a.offer.cost)
    if (sort === 'rating-desc') sorted.sort((a, b) => b.rating - a.rating)
    if (sort === 'rating-asc') sorted.sort((a, b) => a.rating - b.rating)
    return sorted
  }, [state, titleQuery, mentorQuery, category, level, sort, now])

  const hasFilters = titleQuery || mentorQuery || category !== 'all' || level !== 'all' || sort !== 'featured'
  const clearFilters = () => {
    setTitleQuery('')
    setMentorQuery('')
    setCategory('all')
    setLevel('all')
    setSort('featured')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Skill Marketplace"
        description="Find a peer mentor, pick a slot, and pay with time credits. Credits only reach the mentor once the session is completed."
      />

      <section aria-label="Search and filters" className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 shadow-xs md:grid-cols-2 xl:grid-cols-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-title">Skill title</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="search-title"
              placeholder="e.g. React"
              value={titleQuery}
              onChange={(e) => setTitleQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-mentor">Mentor name</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="search-mentor"
              placeholder="e.g. Priya"
              value={mentorQuery}
              onChange={(e) => setMentorQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select items={CATEGORY_ITEMS} value={category} onValueChange={(v) => setCategory((v as string) ?? 'all')}>
            <SelectTrigger className="w-full" aria-label="Category filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_ITEMS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Skill level</Label>
          <Select items={LEVEL_ITEMS} value={level} onValueChange={(v) => setLevel((v as string) ?? 'all')}>
            <SelectTrigger className="w-full" aria-label="Skill level filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVEL_ITEMS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Sort by</Label>
          <Select items={[...SORTS]} value={sort} onValueChange={(v) => setSort((v as SortKey) ?? 'featured')}>
            <SelectTrigger className="w-full" aria-label="Sort offers">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <p aria-live="polite">
          Showing <span className="font-semibold text-foreground">{rows.length}</span> of {state.offers.length} offers
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No offers match your filters"
          description="Try a different search term, or clear the category and level filters."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map(({ offer, openSlots }) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              mentor={getMember(state, offer.mentorId)}
              openSlots={openSlots}
              isOwn={offer.mentorId === currentMember.id}
              onOpen={() => setOpenOfferId(offer.id)}
            />
          ))}
        </div>
      )}

      <BookingDialog offerId={openOfferId} onClose={() => setOpenOfferId(null)} />
    </div>
  )
}

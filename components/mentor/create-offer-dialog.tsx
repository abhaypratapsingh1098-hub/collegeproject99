'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toLocalInputValue } from '@/lib/format'
import { useAppState } from '@/lib/store'
import { CATEGORIES, SKILL_LEVELS } from '@/lib/types'

const CATEGORY_ITEMS = CATEGORIES.map((c) => ({ value: c, label: c }))
const LEVEL_ITEMS = SKILL_LEVELS.map((l) => ({ value: l, label: l }))
const DURATION_ITEMS = [
  { value: '30', label: '30 minutes' },
  { value: '60', label: '60 minutes' },
]

function defaultSlot(daysAhead: number) {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  d.setHours(17, 0, 0, 0)
  return toLocalInputValue(d)
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-xs font-medium text-destructive">
      {message}
    </p>
  )
}

export function CreateOfferDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus aria-hidden="true" />
        Create skill offer
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {open && <CreateOfferForm onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CreateOfferForm({ onDone }: { onDone: () => void }) {
  const { createOffer, currentMember } = useAppState()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const [duration, setDuration] = useState('60')
  const [cost, setCost] = useState('2')
  const [slots, setSlots] = useState<string[]>([defaultSlot(2), defaultSlot(4)])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const result = createOffer({
      title,
      description,
      category,
      level,
      duration: Number(duration),
      cost: Number(cost),
      slots,
    })
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {})
      toast.error('Offer not created', { description: result.error })
      return
    }
    toast.success(`Published "${result.offer.title}"`, { description: `Offer ID ${result.offer.id}` })
    onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Create a skill offer</DialogTitle>
        <DialogDescription>Publish a skill you can teach as {currentMember.name}. Learners pay in time credits.</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="offer-title">Skill title</Label>
        <Input
          id="offer-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Intro to TypeScript"
          aria-invalid={!!errors.title}
          aria-describedby="offer-title-error"
          maxLength={80}
        />
        <FieldError id="offer-title-error" message={errors.title} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="offer-description">Description (optional)</Label>
        <Textarea
          id="offer-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What will learners take away?"
          aria-invalid={!!errors.description}
          aria-describedby="offer-description-error"
          rows={3}
        />
        <FieldError id="offer-description-error" message={errors.description} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select items={CATEGORY_ITEMS} value={category || null} onValueChange={(v) => setCategory((v as string) ?? '')}>
            <SelectTrigger className="w-full" aria-label="Category" aria-invalid={!!errors.category}>
              <SelectValue placeholder="Choose category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_ITEMS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id="offer-category-error" message={errors.category} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Skill level</Label>
          <Select items={LEVEL_ITEMS} value={level || null} onValueChange={(v) => setLevel((v as string) ?? '')}>
            <SelectTrigger className="w-full" aria-label="Skill level" aria-invalid={!!errors.level}>
              <SelectValue placeholder="Choose level" />
            </SelectTrigger>
            <SelectContent>
              {LEVEL_ITEMS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id="offer-level-error" message={errors.level} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Session duration</Label>
          <Select items={DURATION_ITEMS} value={duration} onValueChange={(v) => setDuration((v as string) ?? '60')}>
            <SelectTrigger className="w-full" aria-label="Session duration">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DURATION_ITEMS.map((d) => (
                <SelectItem key={d.value} value={d.value}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id="offer-duration-error" message={errors.duration} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="offer-cost">Credit cost (1–5)</Label>
          <Input
            id="offer-cost"
            type="number"
            inputMode="numeric"
            min={1}
            max={5}
            step={1}
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            aria-invalid={!!errors.cost}
            aria-describedby="offer-cost-error"
          />
          <FieldError id="offer-cost-error" message={errors.cost} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Available time slots</legend>
        {slots.map((slot, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              type="datetime-local"
              value={slot}
              aria-label={`Time slot ${i + 1}`}
              aria-invalid={!!errors.slots}
              onChange={(e) => setSlots((prev) => prev.map((s, j) => (j === i ? e.target.value : s)))}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove time slot ${i + 1}`}
              disabled={slots.length === 1}
              onClick={() => setSlots((prev) => prev.filter((_, j) => j !== i))}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}
        <FieldError id="offer-slots-error" message={errors.slots} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          disabled={slots.length >= 8}
          onClick={() => setSlots((prev) => [...prev, defaultSlot(prev.length + 2)])}
        >
          <Plus aria-hidden="true" />
          Add slot
        </Button>
      </fieldset>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Publish offer</Button>
      </DialogFooter>
    </form>
  )
}

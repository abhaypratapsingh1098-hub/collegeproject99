'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useTheme } from 'next-themes'
import {
  ArrowLeftRight,
  CalendarCheck,
  Coins,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Moon,
  RotateCcw,
  Store,
  Sun,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { MemberAvatar } from '@/components/shared'
import { APP_NAME, APP_TAGLINE, ROLL_NUMBER } from '@/lib/config'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/marketplace', label: 'Skill Marketplace', short: 'Market', icon: Store },
  { href: '/wallet', label: 'Credit Wallet', short: 'Wallet', icon: Wallet },
  { href: '/sessions', label: 'My Sessions', short: 'Sessions', icon: CalendarCheck },
  { href: '/mentor', label: 'Mentor Desk', short: 'Mentor', icon: GraduationCap },
]

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${APP_NAME} home`}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <ArrowLeftRight className="size-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
    </Link>
  )
}

export function RollNumberBadge({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-lg border border-primary/25 bg-primary/5 px-3 py-2', className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Roll Number</p>
      <p className="font-mono text-sm font-semibold break-all">{ROLL_NUMBER}</p>
    </div>
  )
}

function MemberSwitcher() {
  const { state, switchMember } = useStore()
  if (!state) return null
  const items = state.members.map((m) => ({ value: m.id, label: m.name }))
  return (
    <Select
      items={items}
      value={state.currentMemberId}
      onValueChange={(value) => {
        if (typeof value === 'string' && value !== state.currentMemberId) {
          switchMember(value)
          const name = state.members.find((m) => m.id === value)?.name
          toast.info(`Now acting as ${name}`)
        }
      }}
    >
      <SelectTrigger className="w-40 sm:w-48" aria-label="Current demo member">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {state.members.map((m) => (
          <SelectItem key={m.id} value={m.id}>
            {m.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function ResetDemoButton() {
  const { resetDemoData } = useStore()
  const [open, setOpen] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" />}>
        <RotateCcw aria-hidden="true" />
        <span className="hidden sm:inline">Reset demo</span>
        <span className="sr-only sm:hidden">Reset demo data</span>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all demo data?</AlertDialogTitle>
          <AlertDialogDescription>
            This restores the original five members with their 10-credit starting balances, all seeded offers, slots,
            bookings and ledger entries. Any changes you made will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep my data</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              resetDemoData()
              setOpen(false)
              toast.success('Demo data has been reset.')
            }}
          >
            Reset demo data
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle dark mode"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Moon className="dark:hidden" aria-hidden="true" />
      <Sun className="hidden dark:block" aria-hidden="true" />
    </Button>
  )
}

function BalanceChip() {
  const { currentMember } = useStore()
  if (!currentMember) return null
  return (
    <Link
      href="/wallet"
      className="flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-sm font-semibold text-success ring-1 ring-success/25 hover:bg-success/15"
      aria-label={`Wallet balance: ${currentMember.balance} credits`}
    >
      <Coins className="size-4" aria-hidden="true" />
      <span className="font-mono tabular-nums">{currentMember.balance}</span>
      <span className="hidden sm:inline">credits</span>
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { hydrated, currentMember } = useStore()

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <div className="flex flex-col gap-1 px-2 pt-2">
          <Brand />
          <p className="text-xs leading-relaxed text-muted-foreground">{APP_TAGLINE}</p>
        </div>
        <RollNumberBadge />
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Link>
            )
          })}
        </nav>
        {currentMember && (
          <div className="mt-auto flex items-center gap-3 rounded-xl border bg-card p-3">
            <MemberAvatar initials={currentMember.initials} name={currentMember.name} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold">{currentMember.name}</span>
              <span className="truncate text-xs text-muted-foreground">{currentMember.headline}</span>
            </div>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur md:px-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
            {currentMember && (
              <>
                <MemberAvatar initials={currentMember.initials} name={currentMember.name} size="sm" />
                <span>
                  Acting as <span className="font-semibold text-foreground">{currentMember.name}</span>
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <BalanceChip />
            <MemberSwitcher />
            <ResetDemoButton />
            <ThemeToggle />
          </div>
        </header>

        <div className="border-b bg-primary/5 px-4 py-2 lg:hidden">
          <p className="text-xs">
            <span className="font-semibold uppercase tracking-wider text-primary">Roll Number: </span>
            <span className="font-mono font-semibold">{ROLL_NUMBER}</span>
          </p>
        </div>

        <main className="flex-1 px-4 pt-6 pb-28 md:px-8 lg:pb-10">
          {hydrated ? (
            children
          ) : (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-muted-foreground" role="status">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              Loading your SkillSwap data…
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Main mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-background/95 backdrop-blur lg:hidden"
      >
        {NAV.map(({ href, label, short, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {short ?? label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

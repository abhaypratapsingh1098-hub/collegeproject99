import type { Metadata } from 'next'
import { MentorView } from '@/components/mentor/mentor-view'

export const metadata: Metadata = { title: 'Mentor Desk · SkillSwap' }

export default function MentorPage() {
  return <MentorView />
}

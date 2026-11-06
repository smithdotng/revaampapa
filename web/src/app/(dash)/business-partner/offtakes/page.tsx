import type { Metadata } from 'next'
import { EarnOfftakes } from '@/components/earn/Offtakes'

export const metadata: Metadata = { title: 'Room off-takes' }

export default function Page() {
  return <EarnOfftakes role="business_partner" />
}

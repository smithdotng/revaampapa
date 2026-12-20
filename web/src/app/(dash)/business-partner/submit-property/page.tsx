import type { Metadata } from 'next'
import { EarnIntroduce } from '@/components/earn/Introduce'

export const metadata: Metadata = { title: 'List a property' }

export default async function Page({ searchParams }: { searchParams: Promise<{ option?: string }> }) {
  const { option } = await searchParams
  return <EarnIntroduce role="business_partner" kind="property" option={option} />
}

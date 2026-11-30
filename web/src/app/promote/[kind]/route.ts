import { getCurrentUser } from '@/lib/session'

// Home page "Promote a property / hotel" buttons: send each visitor to the right place
const PAGES: Record<string, string> = { property: 'properties', hotel: 'hotels' }
const BASES: Record<string, string> = { promoter: '/promoter', business_partner: '/business-partner' }

const go = (to: string) => new Response(null, { status: 303, headers: { Location: to } })

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params
  const page = PAGES[kind]
  if (!page) return go('/join')
  const user = await getCurrentUser()
  if (!user) return go(`/login?next=${encodeURIComponent(`/promote/${kind}`)}`)
  const base = BASES[user.type]
  return go(base ? `${base}/${page}` : '/join#promoter')
}

import { Outlet, redirect } from 'react-router'
import { isValidRealmSlug } from '@/lib/realms'

type LoaderArgs = { params: { realm?: string } }

export async function loader({ params }: LoaderArgs) {
  const { realm } = params
  if (!realm || !isValidRealmSlug(realm)) {
    return redirect('/realm-picker')
  }
  return null
}

export default function RealmLayout() {
  return <Outlet />
}

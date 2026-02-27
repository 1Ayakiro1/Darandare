import { Navigate, useParams } from 'react-router'
export default function RealmCommunityExploreRedirect() {
  const { realm } = useParams<{ realm: string }>()
  return <Navigate to={realm ? `/${realm}/community/articles/explore` : '/realm-picker'} replace />
}

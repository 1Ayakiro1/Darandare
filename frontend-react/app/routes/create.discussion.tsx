import { Navigate } from 'react-router'
export default function CreateDiscussionRedirect() {
  return <Navigate to="/community/discussions/create" replace />
}

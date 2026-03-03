import { Navigate } from 'react-router'

/** Redirect legacy /:realm/community/reading-list to /:realm/community/bookmarks */
export default function ReadingListRedirect() {
  return <Navigate to="../bookmarks" replace />
}

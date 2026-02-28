import { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router'

/** Redirect old /community/channels and children to /community/blogs */
export default function ChannelsRedirectLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => {
    const path = location.pathname.replace(/\/community\/channels(\/|$)/, '/community/blogs$1')
    if (path !== location.pathname) navigate(path, { replace: true })
  }, [location.pathname, navigate])
  return null
}

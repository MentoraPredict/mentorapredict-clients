import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/auth/authContext'
import { LoadingSessionPage } from './SessionPages'

export function CallbackPage() {
  const { completeSignIn } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    // replace: the authorization code does not stay in the history.
    void completeSignIn().then((returnTo) => navigate(returnTo, { replace: true }))
  }, [completeSignIn, navigate])

  return <LoadingSessionPage />
}

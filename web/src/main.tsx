import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/index.css'

// Provisional: the real entry point arrives with the pages and the routes of the application.
createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode />)

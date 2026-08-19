if (typeof window !== 'undefined' && typeof (window as any).global === 'undefined') {
  ;(window as any).global = window
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Apply saved theme immediately before React mounts to avoid flash
const savedTheme = (() => {
  try {
    const raw = localStorage.getItem('forumx-theme')
    if (raw) {
      const parsed = JSON.parse(raw)
      return parsed?.state?.theme ?? 'dark'
    }
  } catch {
    // ignore
  }
  return 'dark'
})()

document.documentElement.classList.add(savedTheme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { startAuthSession } from './stores/authStore'

// The session is restored from localStorage when the store loads; this starts renewing it
// and follows sign-ins and sign-outs in other tabs.
startAuthSession()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

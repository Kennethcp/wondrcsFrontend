import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { restoreWorkspaceSession } from './lib/workspaceSession'

// Also sets the access token for API calls and starts renewing it.
const initialSession = restoreWorkspaceSession()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App initialSession={initialSession} />
    </BrowserRouter>
  </StrictMode>,
)

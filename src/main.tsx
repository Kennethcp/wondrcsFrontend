import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { setAuthToken } from './api/http'
import { restoreWorkspaceSession } from './lib/workspaceSession'

const initialSession = restoreWorkspaceSession()
setAuthToken(initialSession?.token ?? null)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App initialSession={initialSession} />
    </BrowserRouter>
  </StrictMode>,
)

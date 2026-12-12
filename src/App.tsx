import { useState } from 'react'
import { AgentConsolePage } from './pages/AgentConsolePage'
import { LoginPage } from './pages/LoginPage'

function App() {
  // TODO: replace with the Staff JWT login call to the auth service.
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  if (!isLoggedIn) {
    return <LoginPage onLogin={() => setIsLoggedIn(true)} />
  }

  return <AgentConsolePage />
}

export default App

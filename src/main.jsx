import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import { isSupabaseConfigured } from './lib/supabase.js'
import SetupNotice from './pages/SetupNotice.jsx'
import ThemeProvider from './theme/ThemeProvider.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      {isSupabaseConfigured ? (
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      ) : (
        <SetupNotice />
      )}
    </ThemeProvider>
  </StrictMode>,
)

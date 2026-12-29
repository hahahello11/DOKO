import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant/400.css'
import '@fontsource/cormorant/400-italic.css'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/400-italic.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/500.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/700.css'
import './index.css'
import App from './App.jsx'
import { CrashGuard } from './components/Fallbacks'
import { AuthProvider, ContentProvider } from './lib/store'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CrashGuard>
      <ContentProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ContentProvider>
    </CrashGuard>
  </StrictMode>,
)

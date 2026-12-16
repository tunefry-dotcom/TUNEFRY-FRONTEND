import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/index.css'
import App from './App.jsx'

const container = document.getElementById('root')
const initialData = window.__INITIAL_DATA__ || null

const app = (
  <StrictMode>
    <BrowserRouter>
      <App initialData={initialData} />
    </BrowserRouter>
  </StrictMode>
)

// Server-rendered and prerendered pages arrive with markup inside #root and are
// hydrated. The logged-in app is served as an empty shell and rendered fresh.
if (container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}

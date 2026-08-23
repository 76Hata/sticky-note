import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AboutPage } from '@/features/about/AboutPage'
import { App } from './App'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) {
  throw new Error('root element is missing')
}

const page = new URLSearchParams(window.location.search).get('page')

createRoot(root).render(
  <StrictMode>
    {page === 'about' ? <AboutPage /> : <App />}
  </StrictMode>
)

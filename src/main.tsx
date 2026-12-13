import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import '@fontsource-variable/inter'
import './index.css'
import { DARK_KEY, readJson } from '@/lib/store'

// Set the theme before the first render, so the glass reads the page's theme as it mounts.
const dark = readJson<boolean>(DARK_KEY, false)
const root = document.documentElement
root.classList.toggle('dark', dark)
root.style.colorScheme = dark ? 'dark' : 'light'

const container = document.getElementById('root')
if (container) createRoot(container).render(<App />)

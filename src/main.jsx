import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { startAnalytics } from './analytics'
import './styles.css'

startAnalytics()
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

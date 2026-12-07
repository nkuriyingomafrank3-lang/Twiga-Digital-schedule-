import React from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from './i18n'
import { AuthProvider } from './auth'
import { ToastProvider } from './components/ui'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider><AuthProvider><ToastProvider><App /></ToastProvider></AuthProvider></I18nProvider>
  </React.StrictMode>
)

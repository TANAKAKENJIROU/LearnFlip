import React from 'react'
import ReactDOM from 'react-dom/client'
import './i18n'
import './index.css'
import MainPage from './pages/MainPage'
import PresentationPage from './pages/PresentationPage'

function Root() {
  const isPresentation = window.location.hash.includes('presentation')
  return isPresentation ? <PresentationPage /> : <MainPage />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)

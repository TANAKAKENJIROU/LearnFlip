import React from 'react'
import ReactDOM from 'react-dom/client'
import './i18n'
import './index.css'
import MainPage from './pages/MainPage'
import PresentationPage from './pages/PresentationPage'

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-gray-50">
          <div className="max-w-lg w-full bg-white border rounded-2xl p-6 shadow-sm space-y-3">
            <h1 className="text-lg font-bold text-gray-900">LearnFlip</h1>
            <p className="text-sm text-red-600">{this.state.error.message}</p>
            <p className="text-xs text-gray-500">
              Restart the app. If this persists, reinstall LearnFlip 1.0.4 or later.
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function Bootstrap() {
  if (!window.learnflip) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-gray-50">
        <div className="max-w-lg w-full bg-white border rounded-2xl p-6 shadow-sm space-y-3">
          <h1 className="text-lg font-bold text-gray-900">LearnFlip</h1>
          <p className="text-sm text-gray-700">
            Desktop bridge failed to load. The app cannot access local data.
          </p>
          <p className="text-xs text-gray-500">Please restart or reinstall LearnFlip 1.0.4.</p>
        </div>
      </div>
    )
  }

  const isPresentation = window.location.hash.includes('presentation')
  return isPresentation ? <PresentationPage /> : <MainPage />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Bootstrap />
    </ErrorBoundary>
  </React.StrictMode>,
)

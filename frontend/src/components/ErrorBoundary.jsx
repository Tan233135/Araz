import { Component } from 'react'

/*
  Catches render-time errors anywhere below it so a single bad component (or a
  malformed API response) shows a recoverable message instead of unmounting the
  whole app to a blank white screen.
*/
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Surface it in the console for debugging; wire to a logger later if needed.
    console.error('Uncaught render error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen grid place-items-center bg-mist px-6 text-center">
          <div className="max-w-md">
            <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate">
              The page hit an unexpected error. Try reloading — if it keeps
              happening, the backend may be unreachable.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-full bg-ink px-6 py-2.5 font-medium text-paper transition hover:opacity-90"
            >
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

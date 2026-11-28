import React from 'react'

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-surface grid-bg">
          <div className="card p-10 max-w-md w-full text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h1 className="font-display font-black text-2xl text-white mb-2">Something went wrong</h1>
            <p className="text-muted text-sm mb-6 leading-relaxed">
              An unexpected error occurred. Please reload to try again.
            </p>
            <button
              onClick={this.handleReload}
              className="px-6 py-3 rounded-xl gradient-btn-pink text-white font-bold text-sm border-none cursor-pointer hover:opacity-90 transition-opacity"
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

export default ErrorBoundary

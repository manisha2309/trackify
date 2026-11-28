import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-20">
      <div className="card p-12 max-w-md w-full text-center relative overflow-hidden">
        <div className="font-display font-black text-7xl gradient-text mb-3">404</div>
        <h1 className="font-display font-bold text-2xl text-white mb-2">Page Not Found</h1>
        <p className="text-muted text-sm leading-relaxed mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-block px-8 py-3.5 rounded-xl gradient-btn text-white font-bold text-sm no-underline hover:opacity-90 transition-opacity"
        >
          Go Home
        </Link>
      </div>
    </div>
  )
}

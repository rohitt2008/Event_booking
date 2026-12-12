import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'}`

export default function NavBar() {
  const { user, isAdmin, logout } = useAuth()

  return (
    <header className="bg-ink text-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6" aria-label="Main">
        <NavLink to="/" className="mr-2 font-display text-2xl font-extrabold [font-stretch:75%]">
          Stubs
        </NavLink>
        <NavLink to="/" end className={linkClass}>
          Events
        </NavLink>
        <NavLink to="/bookings" className={linkClass}>
          My bookings
        </NavLink>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="hidden text-white/80 sm:inline">
            {user?.name}
            {isAdmin && <span className="ml-2 rounded-md bg-comedy px-1.5 py-0.5 text-xs font-bold text-ink">Admin</span>}
          </span>
          <button type="button" onClick={logout} className="rounded-lg px-3 py-2 font-semibold text-white/75 hover:text-white">
            Sign out
          </button>
        </div>
      </nav>
    </header>
  )
}

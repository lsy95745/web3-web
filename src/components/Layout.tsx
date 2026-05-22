import { NavLink, Outlet } from 'react-router-dom'
import './Layout.css'

export default function Layout() {
  return (
    <div className="layout">
      <nav className="nav">
        <span className="nav-brand">web3-web</span>
        <NavLink
          to="/home"
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          Home
        </NavLink>
      </nav>
      <Outlet />
    </div>
  )
}

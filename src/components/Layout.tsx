import { AppKitButton } from '@reown/appkit/react'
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
        <NavLink
          to="/token-bank"
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          TokenBank
        </NavLink>
        <div className="nav-wallet">
          <AppKitButton />
        </div>
      </nav>
      <Outlet />
    </div>
  )
}

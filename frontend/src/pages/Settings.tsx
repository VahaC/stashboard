import { useState, type JSX } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { settingsNavItems } from '@/lib/settings-nav-items'
import '@/styles/settings-page.css'

export function Settings() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="settings-layout">
      {/* Mobile header bar */}
      <div className="settings-mobile-bar">
        <button
          className="settings-mobile-toggle"
          onClick={() => setMobileNavOpen(v => !v)}
        >
          {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>Settings menu</span>
        </button>
      </div>

      {/* Mobile nav overlay */}
      {mobileNavOpen && (
        <div className="settings-overlay" onClick={() => setMobileNavOpen(false)}>
          <nav className="settings-mobile-nav" onClick={e => e.stopPropagation()}>
            {settingsNavItems.reduce((acc, { to, label, group, icon: Icon }, index) => {
              const prevGroup = index > 0 ? settingsNavItems[index - 1].group : null
              if (prevGroup !== group) {
                acc.push(<div key={`group-${group}`} className='settings-nav-link-group'>{group}</div>)
              }
              acc.push(
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    cn('settings-nav-link', isActive && 'settings-nav-link-active')
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </NavLink>
              )
              return acc
            }, [] as JSX.Element[])}
          </nav>
        </div>
      )}

      {/* Desktop sidebar */}
      <nav className="settings-sidebar">
        {settingsNavItems.reduce((acc, { to, label, group, icon: Icon }, index) => {
          const prevGroup = index > 0 ? settingsNavItems[index - 1].group : null
          if (prevGroup !== group) {
            acc.push(<div key={`group-${group}`} className='settings-nav-link-group'>{group}</div>)
          }
          acc.push(
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => cn('settings-nav-link', isActive && 'settings-nav-link-active')}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          )
          return acc
        }, [] as JSX.Element[])}
      </nav>

      {/* Content */}
      <div className="settings-content">
        <Outlet />
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
  HomeIcon, 
  ClockIcon, 
  FolderIcon, 
  UsersIcon, 
  ChartBarIcon,
  BuildingOfficeIcon,
  Cog6ToothIcon,
  BriefcaseIcon,
  WrenchScrewdriverIcon,
  CurrencyDollarIcon,
  CubeIcon,
  CubeTransparentIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline'

const navigation = [
  { name: 'Dashboard', href: '/', icon: HomeIcon },
  {
    name: 'Timesheets', icon: ClockIcon,
    children: [
      { name: 'Contractor Timesheets', href: '/timesheets' },
      { name: 'Asset Timesheets', href: '/asset-timesheets' },
    ]
  },
  { name: 'Projects', href: '/projects', icon: FolderIcon },
  { name: 'Employees', href: '/employees', icon: UsersIcon },
  { name: 'Contractors', href: '/contractors', icon: UsersIcon },
  { name: 'Companies', href: '/companies', icon: BuildingOfficeIcon },
  { name: 'Pay Classes', href: '/pay-classes', icon: BriefcaseIcon },
  { name: 'Trade Classes', href: '/trade-classes', icon: WrenchScrewdriverIcon },
  { name: 'Trade Rates', href: '/trade-rates', icon: CurrencyDollarIcon },
  { name: 'Assets', href: '/assets', icon: CubeIcon },
  { name: 'Reports', href: '/reports', icon: ChartBarIcon },
]

function Layout({ children }) {
  const location = useLocation()

  // Track which groups are expanded — Timesheets always open
  const [expanded, setExpanded] = useState({
    Timesheets: true,
  })

  const toggleGroup = (name) => setExpanded(prev => ({ ...prev, [name]: !prev[name] }))

  const isActiveLink = (href) => {
    if (href === '/') return location.pathname === '/'
    return location.pathname === href || location.pathname.startsWith(`${href}/`)
  }

  const isGroupActive = (item) => {
    if (item.children) return item.children.some(child => isActiveLink(child.href))
    return false
  }

  // Find current page name for header
  const currentPageName = (() => {
    for (const item of navigation) {
      if (item.children) {
        for (const child of item.children) {
          if (isActiveLink(child.href)) return child.name
        }
      } else if (isActiveLink(item.href)) return item.name
    }
    return 'ANCHours'
  })()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center px-6 border-b border-gray-200">
            <h1 className="text-xl font-bold text-primary-600">ANCHours</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {navigation.map((item) => {
              if (item.children) {
                const groupActive = isGroupActive(item)
                const isOpen = expanded[item.name] || groupActive
                return (
                  <div key={item.name}>
                    <button
                      onClick={() => toggleGroup(item.name)}
                      className={`
                        w-full group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                        ${groupActive
                          ? 'text-primary-700'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                        }
                      `}
                    >
                      <item.icon
                        className={`mr-3 h-5 w-5 flex-shrink-0 ${groupActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'}`}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-left">{item.name}</span>
                      {isOpen
                        ? <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                        : <ChevronRightIcon className="h-4 w-4 text-gray-400" />
                      }
                    </button>
                    {isOpen && (
                      <div className="ml-8 mt-1 space-y-1">
                        {item.children.map((child) => {
                          const childActive = isActiveLink(child.href)
                          return (
                            <Link
                              key={child.name}
                              to={child.href}
                              className={`
                                block px-3 py-1.5 text-sm rounded-md transition-colors
                                ${childActive
                                  ? 'bg-primary-100 text-primary-700 font-medium border-r-2 border-primary-700'
                                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                }
                              `}
                            >
                              {child.name}
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              }

              const isActive = isActiveLink(item.href)
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`
                    group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${isActive
                      ? 'bg-primary-100 text-primary-700 border-r-2 border-primary-700'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }
                  `}
                >
                  <item.icon
                    className={`
                      mr-3 h-5 w-5 flex-shrink-0
                      ${isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'}
                    `}
                    aria-hidden="true"
                  />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* Settings */}
          <div className="border-t border-gray-200 p-3">
            <Link
              to="/settings"
              className="group flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 hover:text-gray-900"
            >
              <Cog6ToothIcon className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500" />
              Settings
            </Link>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64">
        {/* Top bar */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {currentPageName}
              </h2>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-500">
                  {new Date().toLocaleDateString()}
                </span>
                <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
                  <span className="text-sm font-medium text-white">U</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

export default Layout

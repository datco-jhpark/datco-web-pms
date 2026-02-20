/**
 * Mobile Menu Component
 * 모바일 디바이스를 위한 햄버거 메뉴
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface MobileMenuProps {
  user?: any
  onLogout: () => void
}

export default function MobileMenu({ user, onLogout }: MobileMenuProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)

  // 메뉴가 열려있을 때 body 스크롤 방지
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const menuItems = [
    { label: '대시보드', path: '/dashboard', icon: '📊' },
    { label: '프로젝트', path: '/projects', icon: '📋' },
    { label: '알림 설정', path: '/notifications/settings', icon: '🔔' },
  ]

  // Admin only menu
  if (user?.role === 'admin') {
    menuItems.push({ label: '사용자 관리', path: '/admin/users', icon: '👥' })
    menuItems.push({ label: '클레임/AS', path: '/claims', icon: '⚠️' })
  }

  const handleNavigation = (path: string) => {
    router.push(path)
    setIsOpen(false)
  }

  const getRoleLabel = (role: string) => {
    const roleMap: any = {
      admin: '관리자',
      client: '발주사',
      supplier: '공급사',
    }
    return roleMap[role] || role
  }

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden p-2 text-white hover:bg-gray-700 rounded-md transition-colors"
        aria-label="메뉴"
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />

          {/* Menu Panel */}
          <div className="fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white z-50 shadow-2xl animate-slide-in-right md:hidden">
            {/* Menu Header */}
            <div className="bg-datco-dark p-6 border-b-2 border-primary-500">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">메뉴</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-white hover:bg-gray-700 p-2 rounded-md"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* User Info */}
              {user && (
                <div className="text-white">
                  <div className="text-sm font-semibold">{user.name || user.email}</div>
                  <div className="text-xs text-gray-300 mt-1">{getRoleLabel(user.role)}</div>
                </div>
              )}
            </div>

            {/* Menu Items */}
            <nav className="p-4">
              <ul className="space-y-2">
                {menuItems.map((item) => (
                  <li key={item.path}>
                    <button
                      onClick={() => handleNavigation(item.path)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <span className="text-xl">{item.icon}</span>
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Logout Button */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    onLogout()
                    setIsOpen(false)
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-semibold transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  로그아웃
                </button>
              </div>
            </nav>
          </div>
        </>
      )}
    </>
  )
}

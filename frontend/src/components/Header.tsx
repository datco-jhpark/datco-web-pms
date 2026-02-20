/**
 * Header Component
 * 모든 페이지에서 공통으로 사용되는 반응형 헤더
 */

'use client'

import { useRouter } from 'next/navigation'
import NotificationBell from './NotificationBell'
import SearchBar from './SearchBar'
import MobileMenu from './MobileMenu'
import { useBreakpoint } from '@/hooks/useMediaQuery'

interface HeaderProps {
  user?: any
  onLogout: () => void
  showSearch?: boolean
}

export default function Header({ user, onLogout, showSearch = true }: HeaderProps) {
  const router = useRouter()
  const { isMobileOrTablet } = useBreakpoint()

  const getRoleLabel = (role: string) => {
    const roleMap: any = {
      admin: '관리자',
      client: '발주사',
      supplier: '공급사',
    }
    return roleMap[role] || role
  }

  return (
    <header
      style={{
        background: '#212020',
        borderBottom: '2px solid #3f6ab5',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex justify-between items-center gap-4">
          {/* Logo */}
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2 hover:opacity-80 flex-shrink-0"
          >
            <img src="/images/DATCO.png" alt="DATCO" className="h-8 md:h-10" />
            <div
              style={{
                borderLeft: '2px solid #3f6ab5',
                height: '25px',
                marginLeft: '4px',
                marginRight: '4px',
              }}
            />
            <h1 className="text-lg md:text-xl font-bold text-white">PMS</h1>
          </button>

          {/* Search Bar - Desktop Only */}
          {showSearch && !isMobileOrTablet && (
            <div style={{ flex: 1, maxWidth: '500px' }}>
              <SearchBar />
            </div>
          )}

          {/* Right Side Actions */}
          <div className="flex items-center gap-2 md:gap-4">
            {/* Notification Bell */}
            <NotificationBell />

            {/* Desktop: User Info + Logout */}
            {!isMobileOrTablet && user && (
              <>
                <div className="hidden md:block text-right">
                  <div className="text-sm font-semibold text-white">
                    {user.name || user.email}
                  </div>
                  <div className="text-xs text-gray-300">{getRoleLabel(user.role)}</div>
                </div>
                <button
                  onClick={onLogout}
                  className="hidden md:block px-5 py-2 bg-primary-500 text-white rounded-md hover:bg-primary-600 transition-colors text-sm font-semibold"
                >
                  로그아웃
                </button>
              </>
            )}

            {/* Mobile: Hamburger Menu */}
            <MobileMenu user={user} onLogout={onLogout} />
          </div>
        </div>

        {/* Mobile Search Bar */}
        {showSearch && isMobileOrTablet && (
          <div className="mt-3">
            <SearchBar />
          </div>
        )}
      </div>
    </header>
  )
}

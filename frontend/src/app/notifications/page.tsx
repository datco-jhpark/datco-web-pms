'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  link: string | null
  is_read: boolean
  created_at: string
}

export default function NotificationsPage() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const data = await api.getNotifications({
        unread_only: filter === 'unread',
        limit: 100
      })
      setNotifications(data || [])
    } catch (error) {
      console.error('Failed to load notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadNotifications()
  }, [router, filter])

  const handleNotificationClick = async (notification: Notification) => {
    // 읽음 처리
    if (!notification.is_read) {
      try {
        await api.markNotificationAsRead(notification.id)
        await loadNotifications()
      } catch (error) {
        console.error('Failed to mark as read:', error)
      }
    }

    // 링크가 있으면 이동
    if (notification.link) {
      router.push(notification.link)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await api.markAllNotificationsAsRead()
      await loadNotifications()
    } catch (error) {
      console.error('Failed to mark all as read:', error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/login')
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return '방금 전'
    if (minutes < 60) return `${minutes}분 전`
    if (hours < 24) return `${hours}시간 전`
    if (days < 7) return `${days}일 전`

    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="min-h-screen" style={{ background: '#f9fafb' }}>
      {/* Header */}
      <header style={{
        background: '#fff',
        borderBottom: '1px solid #e5e7eb',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="text-2xl font-bold hover:opacity-70"
              style={{ color: '#0c4a6e' }}
            >
              DATCO PMS
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-lg transition"
            style={{ background: '#e21e2b', color: '#fff' }}
            onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div style={{ marginBottom: '32px' }}>
          <h1 className="text-3xl font-bold" style={{ color: '#1f2937', marginBottom: '8px' }}>
            알림
          </h1>
          <p style={{ color: '#6b7280' }}>
            {unreadCount > 0 ? `${unreadCount}개의 읽지 않은 알림이 있습니다` : '모든 알림을 확인했습니다'}
          </p>
        </div>

        {/* 필터 및 액션 버튼 */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setFilter('all')}
              style={{
                padding: '8px 16px',
                background: filter === 'all' ? '#0c4a6e' : '#fff',
                color: filter === 'all' ? '#fff' : '#1f2937',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              전체
            </button>
            <button
              onClick={() => setFilter('unread')}
              style={{
                padding: '8px 16px',
                background: filter === 'unread' ? '#0c4a6e' : '#fff',
                color: filter === 'unread' ? '#fff' : '#1f2937',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              읽지 않음 {unreadCount > 0 && `(${unreadCount})`}
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              style={{
                padding: '8px 16px',
                background: '#fff',
                color: '#0c4a6e',
                border: '1px solid #0c4a6e',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#eff6ff'}
              onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
            >
              모두 읽음으로 표시
            </button>
          )}
        </div>

        {/* 알림 목록 */}
        {loading ? (
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '80px 20px',
            textAlign: 'center',
            color: '#9ca3af'
          }}>
            로딩 중...
          </div>
        ) : notifications.length === 0 ? (
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '80px 20px',
            textAlign: 'center',
            color: '#9ca3af'
          }}>
            {filter === 'unread' ? '읽지 않은 알림이 없습니다' : '알림이 없습니다'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                style={{
                  background: notification.is_read ? '#fff' : '#eff6ff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '20px',
                  cursor: notification.link ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                  position: 'relative'
                }}
                onMouseOver={(e) => {
                  if (notification.link) {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                {!notification.is_read && (
                  <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: '#0c4a6e'
                  }}></div>
                )}

                <h3 style={{
                  margin: '0 0 8px 0',
                  fontSize: '16px',
                  fontWeight: notification.is_read ? '500' : '600',
                  color: '#1f2937'
                }}>
                  {notification.title}
                </h3>

                <p style={{
                  margin: '0 0 12px 0',
                  fontSize: '14px',
                  color: '#6b7280',
                  lineHeight: '1.6'
                }}>
                  {notification.message}
                </p>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <p style={{
                    margin: 0,
                    fontSize: '13px',
                    color: '#9ca3af'
                  }}>
                    {formatTime(notification.created_at)}
                  </p>

                  {notification.link && (
                    <span style={{
                      fontSize: '13px',
                      color: '#0c4a6e',
                      fontWeight: '500'
                    }}>
                      자세히 보기 →
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

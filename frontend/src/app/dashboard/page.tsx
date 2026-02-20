'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Header from '@/components/Header'
import { DatcoLoading } from '@/components/ui/Loading'
import dynamic from 'next/dynamic'

const MonthlyRevenueChart = dynamic(() => import('@/components/charts/MonthlyRevenueChart'), { ssr: false })
const ProjectStatusChart = dynamic(() => import('@/components/charts/ProjectStatusChart'), { ssr: false })
const SupplierPerformanceChart = dynamic(() => import('@/components/charts/SupplierPerformanceChart'), { ssr: false })

interface DashboardStats {
  total_projects: number
  active_projects: number
  completed_projects: number
  total_estimates: number
  pending_estimates: number
  confirmed_estimates: number
  total_contracts: number
  signed_contracts: number
  total_payments: number
  pending_payments: number
  paid_payments: number
  total_amount_pending: number
  total_amount_paid: number
  total_claims: number
  open_claims: number
  resolved_claims: number
  urgent_claims: number
  role_specific: any
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadUser()
    loadStats()
  }, [router])

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser()
      setUser(userData)
    } catch (error) {
      console.error('Failed to load user:', error)
      router.push('/login')
    }
  }

  const loadStats = async () => {
    try {
      setLoading(true)
      const data = await api.getDashboardStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/login')
  }

  if (loading) {
    return <DatcoLoading />
  }

  return (
    <div className="min-h-screen" style={{ background: '#f9fafb' }}>
      {/* Header */}
      <Header user={user} onLogout={handleLogout} showSearch={true} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        <div className="mb-6 md:mb-8">
          <h2 className="text-2xl md:text-3xl font-bold" style={{ color: '#1f2937', marginBottom: '8px' }}>대시보드</h2>
          <p className="text-sm md:text-base" style={{ color: '#6b7280' }}>
            환영합니다! {user?.name || user?.email}님
          </p>
        </div>

        {stats && (
          <>
            {/* 주요 통계 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6 mb-8">
              {/* 프로젝트 */}
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                border: '1px solid #D8D8D8',
                borderTop: '4px solid #3f6ab5'
              }}>
                <div style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: '600', color: '#666666', marginBottom: '8px' }}>전체 프로젝트</h3>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#3f6ab5', marginBottom: '4px' }}>
                    {stats.total_projects}
                  </p>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: '#666666' }}>진행중</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#3f6ab5' }}>
                      {stats.total_projects > 0 ? Math.round((stats.active_projects / stats.total_projects) * 100) : 0}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#EFEFEF', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${stats.total_projects > 0 ? (stats.active_projects / stats.total_projects) * 100 : 0}%`,
                      height: '100%',
                      background: '#3f6ab5',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#666666', marginTop: '6px' }}>
                    {stats.active_projects}개 진행 / {stats.completed_projects}개 완료
                  </p>
                </div>
              </div>

              {/* 견적 */}
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                border: '1px solid #D8D8D8',
                borderTop: '4px solid #f59e0b'
              }}>
                <div style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: '600', color: '#666666', marginBottom: '8px' }}>견적</h3>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#f59e0b', marginBottom: '4px' }}>
                    {stats.total_estimates}
                  </p>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: '#666666' }}>확정율</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#f59e0b' }}>
                      {stats.total_estimates > 0 ? Math.round((stats.confirmed_estimates / stats.total_estimates) * 100) : 0}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#EFEFEF', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${stats.total_estimates > 0 ? (stats.confirmed_estimates / stats.total_estimates) * 100 : 0}%`,
                      height: '100%',
                      background: '#f59e0b',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#666666', marginTop: '6px' }}>
                    {stats.confirmed_estimates}개 확정 / {stats.pending_estimates}개 대기
                  </p>
                </div>
              </div>

              {/* 계약 */}
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                border: '1px solid #D8D8D8',
                borderTop: '4px solid #10b981'
              }}>
                <div style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: '600', color: '#666666', marginBottom: '8px' }}>계약</h3>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#10b981', marginBottom: '4px' }}>
                    {stats.total_contracts}
                  </p>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: '#666666' }}>서명완료</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#10b981' }}>
                      {stats.total_contracts > 0 ? Math.round((stats.signed_contracts / stats.total_contracts) * 100) : 0}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#EFEFEF', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${stats.total_contracts > 0 ? (stats.signed_contracts / stats.total_contracts) * 100 : 0}%`,
                      height: '100%',
                      background: '#10b981',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#666666', marginTop: '6px' }}>
                    {stats.signed_contracts}개 완료
                  </p>
                </div>
              </div>

              {/* 결제 */}
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                border: '1px solid #D8D8D8',
                borderTop: '4px solid #8b5cf6'
              }}>
                <div style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: '600', color: '#666666', marginBottom: '8px' }}>결제</h3>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#8b5cf6', marginBottom: '4px' }}>
                    {stats.total_payments}
                  </p>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: '#666666' }}>완료율</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#8b5cf6' }}>
                      {stats.total_payments > 0 ? Math.round((stats.paid_payments / stats.total_payments) * 100) : 0}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#EFEFEF', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${stats.total_payments > 0 ? (stats.paid_payments / stats.total_payments) * 100 : 0}%`,
                      height: '100%',
                      background: '#8b5cf6',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#666666', marginTop: '6px' }}>
                    {stats.paid_payments}건 완료 / {stats.pending_payments}건 대기
                  </p>
                </div>
              </div>

              {/* 클레임/AS */}
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid #e5e7eb'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>클레임/AS</h3>
                  <span style={{ fontSize: '24px' }}>⚠️</span>
                </div>
                <p style={{ fontSize: '32px', fontWeight: '700', color: '#ef4444', marginBottom: '4px' }}>
                  {stats.total_claims}
                </p>
                <p style={{ fontSize: '13px', color: stats.urgent_claims > 0 ? '#ef4444' : '#10b981' }}>
                  {stats.urgent_claims > 0 ? `긴급 ${stats.urgent_claims}건` : `미해결 ${stats.open_claims}건`}
                </p>
              </div>
            </div>

            {/* 결제 금액 통계 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8">
              <div style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                padding: '24px',
                borderRadius: '12px',
                color: '#fff'
              }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', opacity: 0.9 }}>
                  대기중인 결제
                </h3>
                <p style={{ fontSize: '36px', fontWeight: '700', marginBottom: '4px' }}>
                  ₩{stats.total_amount_pending?.toLocaleString() || '0'}
                </p>
                <p style={{ fontSize: '13px', opacity: 0.8 }}>
                  {stats.pending_payments}건 대기중
                </p>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                padding: '24px',
                borderRadius: '12px',
                color: '#fff'
              }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', opacity: 0.9 }}>
                  완료된 결제
                </h3>
                <p style={{ fontSize: '36px', fontWeight: '700', marginBottom: '4px' }}>
                  ₩{stats.total_amount_paid?.toLocaleString() || '0'}
                </p>
                <p style={{ fontSize: '13px', opacity: 0.8 }}>
                  {stats.paid_payments}건 완료
                </p>
              </div>
            </div>

            {/* 클레임 상세 통계 */}
            <div style={{
              background: '#fff',
              padding: '24px',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              border: '1px solid #e5e7eb',
              marginBottom: '32px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                  클레임/AS 현황
                </h3>
                <button
                  onClick={() => router.push('/claims')}
                  style={{
                    padding: '8px 16px',
                    background: '#0c4a6e',
                    color: '#fff',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
                  onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
                >
                  전체 보기
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <div style={{ textAlign: 'center', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>전체 클레임</div>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>
                    {stats.total_claims}
                  </div>
                </div>

                <div style={{ textAlign: 'center', padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#92400e', marginBottom: '8px' }}>미해결</div>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#f59e0b' }}>
                    {stats.open_claims}
                  </div>
                </div>

                <div style={{ textAlign: 'center', padding: '16px', background: '#dcfce7', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#166534', marginBottom: '8px' }}>해결완료</div>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#10b981' }}>
                    {stats.resolved_claims}
                  </div>
                </div>

                <div style={{ textAlign: 'center', padding: '16px', background: stats.urgent_claims > 0 ? '#fee2e2' : '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: stats.urgent_claims > 0 ? '#991b1b' : '#6b7280', marginBottom: '8px' }}>긴급</div>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: stats.urgent_claims > 0 ? '#ef4444' : '#9ca3af' }}>
                    {stats.urgent_claims}
                  </div>
                </div>
              </div>

              {stats.urgent_claims > 0 && (
                <div style={{
                  marginTop: '16px',
                  padding: '12px',
                  background: '#fee2e2',
                  border: '1px solid #fecaca',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ fontSize: '20px' }}>⚠️</span>
                  <span style={{ fontSize: '14px', color: '#991b1b', fontWeight: '600' }}>
                    긴급 클레임 {stats.urgent_claims}건이 처리 대기 중입니다.
                  </span>
                </div>
              )}
            </div>

            {/* 역할별 추가 정보 */}
            {user?.role === 'admin' && stats.role_specific && (
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid #e5e7eb',
                marginBottom: '32px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                    시스템 통계
                  </h3>
                  <button
                    onClick={() => router.push('/admin/users')}
                    style={{
                      padding: '8px 16px',
                      background: '#3f6ab5',
                      color: '#fff',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
                    onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
                  >
                    사용자 관리
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>전체 사용자</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
                      {stats.role_specific.total_users}명
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>발주사</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#10b981' }}>
                      {stats.role_specific.total_clients}명
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>공급사</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#f59e0b' }}>
                      {stats.role_specific.total_suppliers}명
                    </div>
                  </div>
                </div>
              </div>
            )}

            {user?.role === 'supplier' && stats.role_specific && (
              <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid #e5e7eb',
                marginBottom: '32px'
              }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', color: '#1f2937' }}>
                  나의 성과
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>제출한 견적</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
                      {stats.role_specific.my_estimates}건
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>낙찰된 계약</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#10b981' }}>
                      {stats.role_specific.won_contracts}건
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>낙찰률</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#3b82f6' }}>
                      {stats.role_specific.win_rate}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Charts Section - Admin Only */}
        {user?.role === 'admin' && (
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '20px', color: '#1f2937' }}>
              📊 통계 및 분석
            </h2>

            {/* Monthly Revenue Chart */}
            <div style={{ marginBottom: '24px' }}>
              <MonthlyRevenueChart />
            </div>

            {/* Project Status and Supplier Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <ProjectStatusChart />
              <div></div>
            </div>

            {/* Supplier Performance - Full Width */}
            <SupplierPerformanceChart />
          </div>
        )}

        {/* Quick Actions */}
        <div style={{
          background: '#fff',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          padding: '24px',
          border: '1px solid #e5e7eb'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', color: '#1f2937' }}>
            빠른 작업
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(user?.role === 'admin' || user?.role === 'client') && (
              <button
                onClick={() => router.push('/projects/new')}
                style={{
                  padding: '16px',
                  border: '2px solid #0c4a6e',
                  color: '#0c4a6e',
                  borderRadius: '8px',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#eff6ff'}
                onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
              >
                + 새 프로젝트
              </button>
            )}
            <button
              onClick={() => router.push('/projects')}
              style={{
                padding: '16px',
                border: '2px solid #3b82f6',
                color: '#3b82f6',
                borderRadius: '8px',
                background: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#eff6ff'}
              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
            >
              📋 프로젝트 목록
            </button>
            <button
              onClick={() => router.push('/projects')}
              style={{
                padding: '16px',
                border: '2px solid #10b981',
                color: '#10b981',
                borderRadius: '8px',
                background: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#f0fdf4'}
              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
            >
              📝 계약 관리
            </button>
            <button
              onClick={() => router.push('/projects')}
              style={{
                padding: '16px',
                border: '2px solid #8b5cf6',
                color: '#8b5cf6',
                borderRadius: '8px',
                background: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#faf5ff'}
              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
            >
              💰 결제 관리
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

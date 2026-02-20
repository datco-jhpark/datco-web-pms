'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Header from '@/components/Header'

interface Claim {
  id: string
  claim_number: string
  project_id: string
  type: string
  priority: string
  status: string
  title: string
  description: string
  created_at: string
  updated_at: string
}

const typeLabels: Record<string, string> = {
  quality: '품질',
  delivery: '납기',
  specification: '사양',
  damage: '파손',
  other: '기타'
}

const statusLabels: Record<string, string> = {
  submitted: '제출됨',
  reviewing: '검토중',
  action_required: '조치필요',
  in_progress: '진행중',
  resolved: '해결됨',
  closed: '완료됨',
  rejected: '거절됨'
}

const priorityLabels: Record<string, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
  urgent: '긴급'
}

export default function ClaimsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [claims, setClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadUser()
    loadClaims()
  }, [router, statusFilter])

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser()
      setUser(userData)
    } catch (error) {
      console.error('Failed to load user:', error)
      router.push('/login')
    }
  }

  const loadClaims = async () => {
    try {
      setLoading(true)
      const params = statusFilter ? { status: statusFilter } : {}
      const data = await api.getClaims(params)
      setClaims(data || [])
    } catch (error) {
      console.error('Failed to load claims:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/login')
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return '#e21e2b'
      case 'high': return '#f59e0b'
      case 'medium': return '#3b82f6'
      case 'low': return '#6b7280'
      default: return '#6b7280'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return '#3b82f6'
      case 'reviewing': return '#f59e0b'
      case 'action_required': return '#e21e2b'
      case 'in_progress': return '#8b5cf6'
      case 'resolved': return '#10b981'
      case 'closed': return '#6b7280'
      case 'rejected': return '#ef4444'
      default: return '#6b7280'
    }
  }

  return (
    <div className="min-h-screen" style={{ background: '#f9fafb' }}>
      {/* Header */}
      <Header user={user} onLogout={handleLogout} showSearch={true} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        {/* Title and Button */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 md:mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold" style={{ color: '#1f2937', marginBottom: '8px' }}>
              클레임/AS 관리
            </h1>
            <p className="text-sm md:text-base" style={{ color: '#6b7280' }}>
              제품 문제 및 서비스 요청을 관리합니다
            </p>
          </div>
          <button
            onClick={() => router.push('/claims/new')}
            className="w-full sm:w-auto"
            style={{
              padding: '12px 24px',
              background: '#0c4a6e',
              color: '#fff',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              border: 'none'
            }}
            onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
          >
            + 새 클레임 등록
          </button>
        </div>

        {/* Filter */}
        <div className="bg-white p-4 rounded-lg mb-5 border border-gray-200">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="text-sm font-semibold text-gray-700">상태:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 sm:flex-initial px-3 py-2 border border-gray-300 rounded-md text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">전체</option>
              <option value="submitted">제출됨</option>
              <option value="reviewing">검토중</option>
              <option value="action_required">조치필요</option>
              <option value="in_progress">진행중</option>
              <option value="resolved">해결됨</option>
              <option value="closed">완료됨</option>
              <option value="rejected">거절됨</option>
            </select>
            <span className="text-sm text-gray-600 sm:ml-auto">
              총 {claims.length}건
            </span>
          </div>
        </div>

        {/* Claims List */}
        {loading ? (
          <div className="bg-white rounded-xl p-12 md:p-20 text-center text-gray-400">
            로딩 중...
          </div>
        ) : claims.length === 0 ? (
          <div className="bg-white rounded-xl p-12 md:p-20 text-center text-gray-400">
            클레임이 없습니다
          </div>
        ) : (
          <div className="flex flex-col gap-3 md:gap-4">
            {claims.map((claim) => (
              <div
                key={claim.id}
                onClick={() => router.push(`/claims/${claim.id}`)}
                className="bg-white border border-gray-200 rounded-lg md:rounded-xl p-4 md:p-5 cursor-pointer transition-all hover:shadow-md active:scale-[0.98]"
              >
                {/* Mobile-optimized layout */}
                <div className="flex flex-col gap-3">
                  {/* Title and Priority */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                        {claim.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-gray-600">
                        <span>{claim.claim_number}</span>
                        <span>·</span>
                        <span>{typeLabels[claim.type]}</span>
                        <span
                          className="inline-flex px-2 py-1 rounded text-xs font-medium text-white"
                          style={{ background: getPriorityColor(claim.priority) }}
                        >
                          {priorityLabels[claim.priority]}
                        </span>
                      </div>
                    </div>
                    <span
                      className="flex-shrink-0 px-2.5 md:px-3 py-1 md:py-1.5 rounded-md text-xs md:text-sm font-medium text-white whitespace-nowrap"
                      style={{ background: getStatusColor(claim.status) }}
                    >
                      {statusLabels[claim.status]}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                    {claim.description}
                  </p>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs md:text-sm">
                    <span className="text-gray-500">
                      {formatDate(claim.created_at)}
                    </span>
                    <span className="text-primary-600 font-medium hidden sm:inline">
                      자세히 보기 →
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

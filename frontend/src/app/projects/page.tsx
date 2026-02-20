'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Header from '@/components/Header'
import { DatcoLoading } from '@/components/ui/Loading'
import { NoProjectsFound, NoSearchResults } from '@/components/ui/EmptyState'
import './projects.css'

interface Project {
  id: string
  project_number: string
  title: string
  description: string | null
  status: string
  expected_completion_date: string | null
  created_at: string
}

const statusLabels: Record<string, string> = {
  preparing: '준비 중',
  estimating: '견적 중',
  contracted: '계약 완료',
  developing: '개발 중',
  shipping: '출하 중',
  completed: '완료',
  cancelled: '취소됨',
}

export default function ProjectsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadUser()
    loadProjects()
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

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = statusFilter ? { status: statusFilter } : {}
      const data = await api.getProjects(params)
      setProjects(data)
    } catch (err: any) {
      setError(err.message || '프로젝트를 불러오는데 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/login')
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '미정'
    const date = new Date(dateString)
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
  }

  const formatDateShort = (dateString: string | null) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return `${date.getMonth() + 1}.${date.getDate()}`
  }

  // 검색 필터링
  const filteredProjects = projects.filter(project => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      project.project_number.toLowerCase().includes(query) ||
      project.title.toLowerCase().includes(query) ||
      (project.description && project.description.toLowerCase().includes(query))
    )
  })

  // 페이지네이션 계산
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentProjects = filteredProjects.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 필터/검색 변경 시 페이지 1로 리셋
  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, searchQuery])

  if (loading && !user) {
    return <DatcoLoading />
  }

  return (
    <div className="min-h-screen" style={{ background: '#fff' }}>
      {/* Header */}
      <Header user={user} onLogout={handleLogout} showSearch={true} />

      {/* Title Section */}
      <div className="title">
        <img src="/img/title-img.png" alt="business segment" />
        <h1 className="board_title">견적목록</h1>
      </div>

      {/* Filter Section */}
      <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 16px' }}>
        <div className="bg-gray-50 p-4 rounded-lg mb-5 space-y-3">
          {/* Search Input */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2 sm:hidden">검색</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="프로젝트 번호, 제목 검색..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Status Filter */}
            <div className="w-full sm:w-48">
              <label className="block text-sm font-semibold text-gray-700 mb-2 sm:hidden">상태</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
              >
                <option value="">전체</option>
                <option value="preparing">준비 중</option>
                <option value="estimating">견적 중</option>
                <option value="contracted">계약 완료</option>
                <option value="developing">개발 중</option>
                <option value="shipping">출하 중</option>
                <option value="completed">완료</option>
                <option value="cancelled">취소됨</option>
              </select>
            </div>
          </div>

          {/* Results Count and New Project Button */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            {(searchQuery || statusFilter) && (
              <span className="text-sm text-gray-600">
                {filteredProjects.length}개 프로젝트
              </span>
            )}
            <button
              onClick={() => router.push('/projects/new')}
              className="w-full sm:w-auto px-5 py-2 bg-primary-600 text-white rounded-md text-sm font-semibold hover:bg-primary-700 transition-colors"
            >
              + 새 프로젝트
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 16px' }}>
          <div style={{
            padding: '16px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            marginBottom: '20px'
          }}>
            <p style={{ color: '#991b1b' }}>{error}</p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="container px-4" style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div className="text-center py-20">
            <div className="text-lg text-gray-500">프로젝트 로딩 중...</div>
          </div>
        </div>
      ) : (
        /* Projects Grid */
        <div className="estimate_list container eyoom-form">
          <ul>
            {filteredProjects.length === 0 && searchQuery ? (
              <li className="w-full" style={{ height: 'auto', padding: '80px 20px' }}>
                <NoSearchResults />
              </li>
            ) : projects.length === 0 ? (
              <li className="w-full" style={{ height: 'auto', padding: '80px 20px' }}>
                <NoProjectsFound onCreate={() => router.push('/projects/new')} />
              </li>
            ) : (
              currentProjects.map((project) => (
                <li key={project.id}>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      router.push(`/projects/${project.id}`)
                    }}
                  >
                    <p className="est_list_top">
                      <span>{project.title}</span>
                      <span>{formatDateShort(project.created_at)}</span>
                    </p>
                    <p className="est_num_box">
                      <span>{project.project_number}</span>
                      <span>{statusLabels[project.status] || project.status}</span>
                    </p>
                    <div className="est-img">
                      <img
                        src="/img/no_img.png"
                        alt=""
                        onError={(e) => {
                          e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjFmMSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+'
                        }}
                      />
                    </div>
                  </a>
                  <div className="overlay">
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        router.push(`/projects/${project.id}`)
                      }}
                    >
                      <span className="item_modal_span">
                        {project.description || '설명 없음'}
                      </span>
                      <span>상태 - {statusLabels[project.status] || project.status}</span>
                      <span>완료 예정일 - {formatDate(project.expected_completion_date)}</span>
                      <span>생성일 - {formatDate(project.created_at)}</span>
                    </a>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {/* Pagination */}
      {!loading && projects.length > 0 && totalPages > 1 && (
        <div className="eb-pagination-wrap">
          <ul className="eb-pagination">
            {/* 이전 버튼 */}
            <li>
              <a
                href="#"
                className={`prev ${currentPage === 1 ? 'disabled' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage > 1) handlePageChange(currentPage - 1)
                }}
                style={{ opacity: currentPage === 1 ? 0.5 : 1, cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}
              >
                <i className="fa fa-angle-left"></i>
              </a>
            </li>

            {/* 페이지 번호 */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              // 현재 페이지 근처만 표시 (1, 2, 3 ... 현재-1, 현재, 현재+1 ... 마지막-2, 마지막-1, 마지막)
              const showPage =
                page === 1 ||
                page === totalPages ||
                (page >= currentPage - 1 && page <= currentPage + 1)

              if (!showPage) {
                // ... 표시 (한 번만)
                if (page === currentPage - 2 || page === currentPage + 2) {
                  return (
                    <li key={page}>
                      <span style={{ padding: '0 8px', color: '#9ca3af' }}>...</span>
                    </li>
                  )
                }
                return null
              }

              return (
                <li key={page}>
                  <a
                    href="#"
                    className={currentPage === page ? 'active' : ''}
                    onClick={(e) => {
                      e.preventDefault()
                      handlePageChange(page)
                    }}
                  >
                    {page}
                  </a>
                </li>
              )
            })}

            {/* 다음 버튼 */}
            <li>
              <a
                href="#"
                className={`next ${currentPage === totalPages ? 'disabled' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage < totalPages) handlePageChange(currentPage + 1)
                }}
                style={{ opacity: currentPage === totalPages ? 0.5 : 1, cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}
              >
                <i className="fa fa-angle-right"></i>
              </a>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}

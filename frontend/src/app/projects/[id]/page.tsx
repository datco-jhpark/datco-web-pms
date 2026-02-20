'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { api } from '@/lib/api'
import ItemsTab from './ItemsTab'
import SpecificationsTab from './SpecificationsTab'
import EstimatesTab from './EstimatesTab'
import ContractsTab from './ContractsTab'
import PaymentsTab from './PaymentsTab'

interface Project {
  id: string
  project_number: string
  title: string
  description: string | null
  status: string
  expected_completion_date: string | null
  created_at: string
  updated_at: string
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

const statusColors: Record<string, string> = {
  preparing: '#6b7280',
  estimating: '#3b82f6',
  contracted: '#10b981',
  developing: '#f59e0b',
  shipping: '#8b5cf6',
  completed: '#059669',
  cancelled: '#ef4444',
}

export default function ProjectDetailPage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadProject()
  }, [projectId, router])

  const loadProject = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await api.getProject(projectId)
      setProject(data)
    } catch (err: any) {
      setError(err.message || '프로젝트를 불러오는데 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('정말 이 프로젝트를 삭제하시겠습니까?')) {
      return
    }

    try {
      await api.deleteProject(projectId)
      alert('프로젝트가 삭제되었습니다.')
      router.push('/projects')
    } catch (err: any) {
      alert(err.message || '삭제에 실패했습니다.')
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '미정'
    const date = new Date(dateString)
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div style={{ fontSize: '18px', color: '#64748b' }}>로딩 중...</div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div style={{
          padding: '24px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          maxWidth: '500px'
        }}>
          <p style={{ color: '#991b1b', marginBottom: '16px' }}>{error || '프로젝트를 찾을 수 없습니다.'}</p>
          <button
            onClick={() => router.push('/projects')}
            style={{
              padding: '8px 16px',
              background: '#0c4a6e',
              color: '#fff',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            목록으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  const tabs = ['개요', '아이템', '시방서', '견적', '계약', '결제']

  return (
    <div className="min-h-screen" style={{ background: '#fff' }}>
      {/* Header - Breadcrumb */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center gap-2 md:gap-4 overflow-x-auto">
            <button
              onClick={() => router.push('/dashboard')}
              className="text-lg md:text-2xl font-bold hover:opacity-70 whitespace-nowrap flex-shrink-0"
              style={{ color: '#0c4a6e' }}
            >
              DATCO PMS
            </button>
            <span className="text-gray-300 hidden sm:inline">/</span>
            <button
              onClick={() => router.push('/projects')}
              className="text-sm md:text-lg hover:opacity-70 whitespace-nowrap flex-shrink-0 hidden sm:inline"
              style={{ color: '#64748b' }}
            >
              프로젝트
            </button>
            <span className="text-gray-300 hidden sm:inline">/</span>
            <span className="text-sm md:text-lg text-gray-900 truncate">{project.project_number}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10">
        {/* Project Header */}
        <div className="bg-white border border-gray-200 rounded-lg md:rounded-xl p-4 md:p-8 mb-6 shadow-sm">
          {/* Title and Actions */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-3">
                <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-900 break-words">
                  {project.title}
                </h1>
                <span
                  className="inline-flex px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-semibold whitespace-nowrap"
                  style={{
                    background: statusColors[project.status] + '20',
                    color: statusColors[project.status]
                  }}
                >
                  {statusLabels[project.status]}
                </span>
              </div>
              <p className="text-sm md:text-base text-gray-600">
                프로젝트 번호: <span className="font-semibold text-gray-900">{project.project_number}</span>
              </p>
            </div>
            <button
              onClick={handleDelete}
              className="w-full sm:w-auto px-4 md:px-5 py-2 md:py-2.5 bg-white border border-red-200 rounded-md text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors"
            >
              삭제
            </button>
          </div>

          {/* Project Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 pt-6 border-t border-gray-200">
            <div>
              <p className="text-xs md:text-sm text-gray-600 mb-1.5 font-semibold">완료 예정일</p>
              <p className="text-sm md:text-base text-gray-900">{formatDate(project.expected_completion_date)}</p>
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-600 mb-1.5 font-semibold">생성일</p>
              <p className="text-sm md:text-base text-gray-900">{formatDateTime(project.created_at)}</p>
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-600 mb-1.5 font-semibold">최종 수정일</p>
              <p className="text-sm md:text-base text-gray-900">{formatDateTime(project.updated_at)}</p>
            </div>
          </div>

          {/* Description */}
          {project.description && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-xs md:text-sm text-gray-600 mb-2 font-semibold">프로젝트 설명</p>
              <p className="text-sm md:text-base text-gray-900 leading-relaxed">{project.description}</p>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white border border-gray-200 rounded-lg md:rounded-xl overflow-hidden shadow-sm">
          {/* Tab Navigation - Scrollable on mobile */}
          <div className="border-b border-gray-200 bg-gray-50 overflow-x-auto">
            <div className="flex min-w-max md:min-w-0">
              {tabs.map((tab, idx) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(idx)}
                  className={`flex-1 px-4 md:px-6 py-3 md:py-4 text-xs md:text-sm lg:text-base font-semibold transition-colors whitespace-nowrap ${
                    activeTab === idx
                      ? 'text-primary-700 bg-white border-b-2 border-primary-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  style={{ minWidth: activeTab === idx ? 'auto' : '80px' }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-4 md:p-6 lg:p-8">
            {activeTab === 0 && (
              <div className="text-center py-12 md:py-16 text-gray-400">
                <p className="text-base md:text-lg mb-2">프로젝트 개요</p>
                <p className="text-sm md:text-base">프로젝트 상세 정보가 표시됩니다.</p>
              </div>
            )}
            {activeTab === 1 && <ItemsTab projectId={projectId} />}
            {activeTab === 2 && <SpecificationsTab projectId={projectId} />}
            {activeTab === 3 && <EstimatesTab projectId={projectId} />}
            {activeTab === 4 && <ContractsTab projectId={projectId} />}
            {activeTab === 5 && <PaymentsTab projectId={projectId} />}
          </div>
        </div>
      </div>
    </div>
  )
}

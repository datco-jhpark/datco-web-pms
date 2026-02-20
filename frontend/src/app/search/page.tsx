'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Link from 'next/link'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'

interface SearchResults {
  projects: any[]
  items: any[]
  estimates: any[]
  contracts: any[]
  claims: any[]
  total_count: number
}

export default function SearchPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const query = searchParams.get('q') || ''

  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState(query)

  useEffect(() => {
    if (query) {
      performSearch(query)
    }
  }, [query])

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return

    setLoading(true)
    setError(null)

    try {
      const data = await api.globalSearch(searchQuery)
      setResults(data)
    } catch (err: any) {
      setError(err.message || '검색 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchInput.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchInput)}`)
    }
  }

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text

    const regex = new RegExp(`(${query})`, 'gi')
    const parts = text.split(regex)

    return (
      <>
        {parts.map((part, index) =>
          regex.test(part) ? (
            <mark key={index} className="bg-yellow-200 text-gray-900">
              {part}
            </mark>
          ) : (
            <span key={index}>{part}</span>
          )
        )}
      </>
    )
  }

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      preparing: 'bg-gray-100 text-gray-800',
      estimating: 'bg-blue-100 text-blue-800',
      contracted: 'bg-green-100 text-green-800',
      developing: 'bg-purple-100 text-purple-800',
      shipping: 'bg-indigo-100 text-indigo-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      draft: 'bg-gray-100 text-gray-800',
      pending: 'bg-yellow-100 text-yellow-800',
      signed: 'bg-green-100 text-green-800',
      active: 'bg-blue-100 text-blue-800',
      submitted: 'bg-blue-100 text-blue-800',
      reviewing: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800',
      '견적요청중': 'bg-yellow-100 text-yellow-800',
      '견적발송': 'bg-blue-100 text-blue-800',
      '확정': 'bg-green-100 text-green-800',
      '재요청': 'bg-red-100 text-red-800',
    }

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          statusColors[status] || 'bg-gray-100 text-gray-800'
        }`}
      >
        {status}
      </span>
    )
  }

  const getPriorityBadge = (priority: string) => {
    const priorityColors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800',
    }

    const priorityLabels: Record<string, string> = {
      low: '낮음',
      medium: '보통',
      high: '높음',
      urgent: '긴급',
    }

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          priorityColors[priority] || 'bg-gray-100 text-gray-800'
        }`}
      >
        {priorityLabels[priority] || priority}
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#212020] shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-white">검색</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="프로젝트, 아이템, 견적, 계약, 클레임 검색..."
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-[#3f6ab5] focus:border-[#3f6ab5] sm:text-sm"
            />
          </div>
        </form>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#3f6ab5]"></div>
            <p className="mt-2 text-sm text-gray-500">검색 중...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-md bg-red-50 p-4 mb-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Results */}
        {results && !loading && (
          <div className="space-y-8">
            {/* Summary */}
            <div className="text-sm text-gray-500">
              <span className="font-medium text-gray-900">{results.total_count}개</span>의
              검색 결과
            </div>

            {/* Projects */}
            {results.projects.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  프로젝트 ({results.projects.length})
                </h2>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {results.projects.map((project) => (
                      <li key={project.id}>
                        <Link
                          href={`/projects/${project.id}`}
                          className="block hover:bg-gray-50 transition"
                        >
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-[#3f6ab5] truncate">
                                {highlightText(project.project_number, query)}
                              </p>
                              <div className="ml-2 flex-shrink-0">
                                {getStatusBadge(project.status)}
                              </div>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm text-gray-900">
                                {highlightText(project.title, query)}
                              </p>
                              {project.description && (
                                <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                                  {highlightText(project.description, query)}
                                </p>
                              )}
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Items */}
            {results.items.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  아이템 ({results.items.length})
                </h2>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {results.items.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/projects/${item.project_id}`}
                          className="block hover:bg-gray-50 transition"
                        >
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-[#3f6ab5] truncate">
                                {highlightText(item.item_number, query)}
                              </p>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm text-gray-900">
                                {highlightText(item.item_name, query)}
                              </p>
                              <p className="mt-1 text-sm text-gray-500">
                                프로젝트: {item.project_title}
                                {item.material && ` • 재질: ${highlightText(item.material, query)}`}
                              </p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Estimates */}
            {results.estimates.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  견적 ({results.estimates.length})
                </h2>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {results.estimates.map((estimate) => (
                      <li key={estimate.id}>
                        <Link
                          href={`/projects/${estimate.project_id}`}
                          className="block hover:bg-gray-50 transition"
                        >
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-[#3f6ab5] truncate">
                                {highlightText(estimate.estimate_number, query)}
                              </p>
                              <div className="ml-2 flex-shrink-0">
                                {getStatusBadge(estimate.status)}
                              </div>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm text-gray-900">
                                공급사: {estimate.supplier_name}
                              </p>
                              <p className="mt-1 text-sm text-gray-500">
                                프로젝트: {estimate.project_title} • 금액:{' '}
                                {estimate.total_amount.toLocaleString()}원
                              </p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Contracts */}
            {results.contracts.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  계약 ({results.contracts.length})
                </h2>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {results.contracts.map((contract) => (
                      <li key={contract.id}>
                        <Link
                          href={`/projects/${contract.project_id}`}
                          className="block hover:bg-gray-50 transition"
                        >
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-[#3f6ab5] truncate">
                                {highlightText(contract.contract_number, query)}
                              </p>
                              <div className="ml-2 flex-shrink-0 flex items-center space-x-2">
                                {contract.client_signed && (
                                  <span className="text-xs text-green-600">발주사 서명</span>
                                )}
                                {contract.supplier_signed && (
                                  <span className="text-xs text-green-600">공급사 서명</span>
                                )}
                                {getStatusBadge(contract.status)}
                              </div>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm text-gray-900">
                                프로젝트: {contract.project_title}
                              </p>
                              <p className="mt-1 text-sm text-gray-500">
                                금액: {contract.total_amount.toLocaleString()}원
                              </p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Claims */}
            {results.claims.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  클레임 ({results.claims.length})
                </h2>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {results.claims.map((claim) => (
                      <li key={claim.id}>
                        <Link
                          href={`/claims/${claim.id}`}
                          className="block hover:bg-gray-50 transition"
                        >
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-[#3f6ab5] truncate">
                                {highlightText(claim.claim_number, query)}
                              </p>
                              <div className="ml-2 flex-shrink-0 flex items-center space-x-2">
                                {getPriorityBadge(claim.priority)}
                                {getStatusBadge(claim.status)}
                              </div>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm text-gray-900">
                                {highlightText(claim.title, query)}
                              </p>
                              <p className="mt-1 text-sm text-gray-500">
                                프로젝트: {claim.project_title} • 유형: {claim.type}
                              </p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* No Results */}
            {results.total_count === 0 && (
              <div className="text-center py-12">
                <MagnifyingGlassIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  검색 결과 없음
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  &ldquo;{query}&rdquo;에 대한 검색 결과가 없습니다.
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  다른 검색어를 입력해보세요.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Initial State */}
        {!query && !loading && (
          <div className="text-center py-12">
            <MagnifyingGlassIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">검색어를 입력하세요</h3>
            <p className="mt-1 text-sm text-gray-500">
              프로젝트, 아이템, 견적, 계약, 클레임을 검색할 수 있습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

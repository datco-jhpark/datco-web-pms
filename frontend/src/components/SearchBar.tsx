'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

interface SearchResult {
  projects: Array<{
    id: string
    project_number: string
    title: string
    status: string
  }>
  items: Array<{
    id: string
    item_number: string
    item_name: string
    project_id: string
    project_title: string
  }>
  estimates: Array<{
    id: string
    estimate_number: string
    project_id: string
    project_title: string
    supplier_name: string
  }>
  contracts: Array<{
    id: string
    contract_number: string
    project_id: string
    project_title: string
    status: string
  }>
  claims: Array<{
    id: string
    claim_number: string
    title: string
    project_id: string
    project_title: string
    priority: string
  }>
  total_count: number
}

export default function SearchBar() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  useEffect(() => {
    if (query.length < 2) {
      setResults(null)
      setIsOpen(false)
      return
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        setLoading(true)
        const data = await api.globalSearch(query)
        setResults(data)
        setIsOpen(true)
      } catch (error) {
        console.error('Search failed:', error)
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => clearTimeout(delayDebounceFn)
  }, [query])

  const handleResultClick = (
    type: 'project' | 'item' | 'estimate' | 'contract' | 'claim',
    id: string,
    projectId?: string
  ) => {
    setIsOpen(false)
    setQuery('')

    if (type === 'project') {
      router.push(`/projects/${id}`)
    } else if (type === 'item' && projectId) {
      router.push(`/projects/${projectId}?tab=items`)
    } else if (type === 'estimate' && projectId) {
      router.push(`/projects/${projectId}?tab=estimates`)
    } else if (type === 'contract' && projectId) {
      router.push(`/projects/${projectId}?tab=contracts`)
    } else if (type === 'claim') {
      router.push(`/claims/${id}`)
    }
  }

  const handleViewAllResults = () => {
    setIsOpen(false)
    router.push(`/search?q=${encodeURIComponent(query)}`)
  }

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '500px' }} ref={dropdownRef}>
      {/* 검색 입력 */}
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="프로젝트, 아이템, 견적, 계약, 클레임 검색..."
          style={{
            width: '100%',
            padding: '10px 40px 10px 16px',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '14px',
            outline: 'none',
            transition: 'all 0.2s'
          }}
          onFocus={() => {
            if (query.length >= 2 && results) {
              setIsOpen(true)
            }
          }}
        />
        <div style={{
          position: 'absolute',
          right: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          fontSize: '18px',
          color: '#9ca3af'
        }}>
          🔍
        </div>
      </div>

      {/* 검색 결과 드롭다운 */}
      {isOpen && results && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: '8px',
          background: '#fff',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          maxHeight: '500px',
          overflowY: 'auto',
          zIndex: 1000
        }}>
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
              검색 중...
            </div>
          ) : results.total_count === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
              검색 결과가 없습니다
            </div>
          ) : (
            <>
              {/* 프로젝트 결과 */}
              {results.projects.length > 0 && (
                <div>
                  <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase'
                  }}>
                    프로젝트 ({results.projects.length})
                  </div>
                  {results.projects.map((project) => (
                    <div
                      key={project.id}
                      onClick={() => handleResultClick('project', project.id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f3f4f6',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                        {project.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {project.project_number} · {project.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 아이템 결과 */}
              {results.items.length > 0 && (
                <div>
                  <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase'
                  }}>
                    아이템 ({results.items.length})
                  </div>
                  {results.items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleResultClick('item', item.id, item.project_id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f3f4f6',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                        {item.item_name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {item.item_number} · {item.project_title}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 견적 결과 */}
              {results.estimates.length > 0 && (
                <div>
                  <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase'
                  }}>
                    견적 ({results.estimates.length})
                  </div>
                  {results.estimates.map((estimate) => (
                    <div
                      key={estimate.id}
                      onClick={() => handleResultClick('estimate', estimate.id, estimate.project_id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f3f4f6',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                        {estimate.estimate_number}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {estimate.supplier_name} · {estimate.project_title}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 계약 결과 */}
              {results.contracts.length > 0 && (
                <div>
                  <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase'
                  }}>
                    계약 ({results.contracts.length})
                  </div>
                  {results.contracts.map((contract) => (
                    <div
                      key={contract.id}
                      onClick={() => handleResultClick('contract', contract.id, contract.project_id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f3f4f6',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                        {contract.contract_number}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {contract.status} · {contract.project_title}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 클레임 결과 */}
              {results.claims.length > 0 && (
                <div>
                  <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase'
                  }}>
                    클레임 ({results.claims.length})
                  </div>
                  {results.claims.map((claim) => (
                    <div
                      key={claim.id}
                      onClick={() => handleResultClick('claim', claim.id)}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f3f4f6',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                        {claim.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {claim.claim_number} · {claim.priority} · {claim.project_title}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 모든 결과 보기 버튼 */}
              {results.total_count > 0 && (
                <div style={{
                  padding: '12px 16px',
                  borderTop: '1px solid #e5e7eb',
                  textAlign: 'center'
                }}>
                  <button
                    onClick={handleViewAllResults}
                    style={{
                      color: '#3f6ab5',
                      fontSize: '14px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      background: 'none',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = '#f3f4f6'
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = 'none'
                    }}
                  >
                    모든 결과 보기 ({results.total_count}개) →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

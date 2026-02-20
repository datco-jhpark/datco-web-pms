'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Contract {
  id: string
  contract_number: string
  total_amount: number
  status: string
  client_signed: boolean
  client_signed_at: string | null
  supplier_signed: boolean
  supplier_signed_at: string | null
  created_at: string
}

interface ContractsTabProps {
  projectId: string
}

export default function ContractsTab({ projectId }: ContractsTabProps) {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    loadContracts()
    loadCurrentUser()
  }, [projectId])

  const loadCurrentUser = async () => {
    try {
      const user = await api.getCurrentUser()
      setCurrentUser(user)
    } catch (err) {
      console.error('Failed to load user:', err)
    }
  }

  const loadContracts = async () => {
    try {
      setLoading(true)
      const data = await api.getProjectContracts(projectId)
      setContracts(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSign = async (contractId: string) => {
    if (!confirm('계약서에 서명하시겠습니까?')) {
      return
    }

    try {
      await api.signContract(contractId)
      alert('서명이 완료되었습니다.')
      loadContracts()
    } catch (err: any) {
      alert(err.message || '서명에 실패했습니다.')
    }
  }

  const getStatusText = (status: string) => {
    const statusMap: any = {
      'draft': '초안',
      'pending': '서명 대기중',
      'signed': '서명 완료',
      'active': '활성',
      'completed': '완료',
      'cancelled': '취소'
    }
    return statusMap[status] || status
  }

  const getStatusColor = (status: string) => {
    const colorMap: any = {
      'draft': '#9ca3af',
      'pending': '#f59e0b',
      'signed': '#10b981',
      'active': '#3b82f6',
      'completed': '#6b7280',
      'cancelled': '#ef4444'
    }
    return colorMap[status] || '#9ca3af'
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
        로딩 중...
      </div>
    )
  }

  if (contracts.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
        <p style={{ fontSize: '16px', marginBottom: '8px' }}>계약서가 없습니다.</p>
        <p style={{ fontSize: '14px', color: '#9ca3af' }}>
          견적이 확정되면 관리자가 계약서를 생성할 수 있습니다.
        </p>
      </div>
    )
  }

  return (
    <div style={{ padding: '24px' }}>
      {error && (
        <div style={{
          padding: '12px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '6px',
          color: '#dc2626',
          marginBottom: '20px'
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gap: '20px' }}>
        {contracts.map((contract) => (
          <div
            key={contract.id}
            style={{
              padding: '24px',
              background: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
          >
            {/* 헤더 */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '20px',
              paddingBottom: '16px',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  계약서 {contract.contract_number}
                </h3>
                <div style={{ fontSize: '14px', color: '#6b7280' }}>
                  생성일: {new Date(contract.created_at).toLocaleDateString()}
                </div>
              </div>
              <div style={{
                padding: '6px 12px',
                background: getStatusColor(contract.status),
                color: 'white',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '600'
              }}>
                {getStatusText(contract.status)}
              </div>
            </div>

            {/* 계약 정보 */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '16px',
              marginBottom: '20px'
            }}>
              <div>
                <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                  계약 금액
                </div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: '#1f2937' }}>
                  ₩{contract.total_amount.toLocaleString()}
                </div>
              </div>
            </div>

            {/* 서명 현황 */}
            <div style={{
              padding: '16px',
              background: '#f9fafb',
              borderRadius: '6px',
              marginBottom: '16px'
            }}>
              <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '12px' }}>
                서명 현황
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                {/* 클라이언트 서명 */}
                <div style={{
                  padding: '12px',
                  background: contract.client_signed ? '#d1fae5' : '#fff',
                  border: `1px solid ${contract.client_signed ? '#10b981' : '#e5e7eb'}`,
                  borderRadius: '6px'
                }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                    클라이언트
                  </div>
                  <div style={{ fontSize: '12px', color: contract.client_signed ? '#059669' : '#6b7280' }}>
                    {contract.client_signed ? (
                      <>
                        ✓ 서명 완료
                        <br />
                        {contract.client_signed_at && new Date(contract.client_signed_at).toLocaleDateString()}
                      </>
                    ) : (
                      '서명 대기중'
                    )}
                  </div>
                </div>

                {/* 공급사 서명 */}
                <div style={{
                  padding: '12px',
                  background: contract.supplier_signed ? '#d1fae5' : '#fff',
                  border: `1px solid ${contract.supplier_signed ? '#10b981' : '#e5e7eb'}`,
                  borderRadius: '6px'
                }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                    공급사
                  </div>
                  <div style={{ fontSize: '12px', color: contract.supplier_signed ? '#059669' : '#6b7280' }}>
                    {contract.supplier_signed ? (
                      <>
                        ✓ 서명 완료
                        <br />
                        {contract.supplier_signed_at && new Date(contract.supplier_signed_at).toLocaleDateString()}
                      </>
                    ) : (
                      '서명 대기중'
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 액션 버튼 */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              {/* 서명 버튼 */}
              {(
                (currentUser?.role === 'client' && !contract.client_signed) ||
                (currentUser?.role === 'supplier' && !contract.supplier_signed) ||
                (currentUser?.role === 'admin' && (!contract.client_signed || !contract.supplier_signed))
              ) && (
                <button
                  onClick={() => handleSign(contract.id)}
                  style={{
                    padding: '10px 20px',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#059669'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#10b981'}
                >
                  서명하기
                </button>
              )}

              {/* PDF 다운로드 버튼 (향후 구현) */}
              {contract.status === 'signed' && (
                <button
                  disabled
                  style={{
                    padding: '10px 20px',
                    background: '#e5e7eb',
                    color: '#9ca3af',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'not-allowed'
                  }}
                >
                  PDF 다운로드 (준비중)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

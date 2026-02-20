'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Payment {
  id: string
  contract_id: string
  payment_type: string
  amount: number
  status: string
  receipt_url: string | null
  notes: string | null
  requested_at: string | null
  approved_at: string | null
  paid_at: string | null
  created_at: string
}

interface Contract {
  id: string
  contract_number: string
  total_amount: number
  status: string
}

interface PaymentsTabProps {
  projectId: string
}

export default function PaymentsTab({ projectId }: PaymentsTabProps) {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    loadContracts()
    loadCurrentUser()
  }, [projectId])

  useEffect(() => {
    if (selectedContractId) {
      loadPayments(selectedContractId)
    }
  }, [selectedContractId])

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

      // 서명 완료된 첫 번째 계약 자동 선택
      const signedContract = data.find((c: Contract) => c.status === 'signed')
      if (signedContract) {
        setSelectedContractId(signedContract.id)
      } else if (data.length > 0) {
        setSelectedContractId(data[0].id)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadPayments = async (contractId: string) => {
    try {
      const data = await api.getContractPayments(contractId)
      setPayments(data)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleMarkAsPaid = async (paymentId: string) => {
    if (!confirm('이 결제를 완료 처리하시겠습니까?')) {
      return
    }

    try {
      await api.updatePayment(paymentId, {
        status: 'paid',
        paid_at: new Date().toISOString()
      })
      alert('결제가 완료 처리되었습니다.')
      if (selectedContractId) {
        loadPayments(selectedContractId)
      }
    } catch (err: any) {
      alert(err.message || '결제 처리에 실패했습니다.')
    }
  }

  const getPaymentTypeLabel = (type: string) => {
    const typeMap: any = {
      'deposit': '착수금',
      'progress': '중도금',
      'final': '잔금'
    }
    return typeMap[type] || type
  }

  const getPaymentTypeColor = (type: string) => {
    const colorMap: any = {
      'deposit': '#3b82f6',
      'progress': '#f59e0b',
      'final': '#10b981'
    }
    return colorMap[type] || '#9ca3af'
  }

  const getStatusText = (status: string) => {
    const statusMap: any = {
      'pending': '대기중',
      'approved': '승인됨',
      'paid': '완료',
      'rejected': '거절됨'
    }
    return statusMap[status] || status
  }

  const getStatusColor = (status: string) => {
    const colorMap: any = {
      'pending': '#f59e0b',
      'approved': '#3b82f6',
      'paid': '#10b981',
      'rejected': '#ef4444'
    }
    return colorMap[status] || '#9ca3af'
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  }

  const calculateProgress = () => {
    if (payments.length === 0) return 0
    const paidCount = payments.filter(p => p.status === 'paid').length
    return Math.round((paidCount / payments.length) * 100)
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
        <p style={{ fontSize: '16px', marginBottom: '8px' }}>계약이 없습니다.</p>
        <p style={{ fontSize: '14px', color: '#9ca3af' }}>
          견적 확정 후 계약서가 생성되면 결제 정보가 자동으로 생성됩니다.
        </p>
      </div>
    )
  }

  const selectedContract = contracts.find(c => c.id === selectedContractId)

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

      {/* 계약 선택 */}
      {contracts.length > 1 && (
        <div style={{ marginBottom: '24px' }}>
          <label style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px', display: 'block' }}>
            계약서 선택
          </label>
          <select
            value={selectedContractId || ''}
            onChange={(e) => setSelectedContractId(e.target.value)}
            style={{
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px',
              width: '100%',
              maxWidth: '400px'
            }}
          >
            {contracts.map(contract => (
              <option key={contract.id} value={contract.id}>
                {contract.contract_number} - ₩{contract.total_amount.toLocaleString()}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedContract && (
        <>
          {/* 진행률 */}
          <div style={{
            padding: '20px',
            background: '#f9fafb',
            borderRadius: '8px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                결제 진행률
              </span>
              <span style={{ fontSize: '18px', fontWeight: '700', color: '#0c4a6e' }}>
                {calculateProgress()}%
              </span>
            </div>
            <div style={{
              width: '100%',
              height: '12px',
              background: '#e5e7eb',
              borderRadius: '6px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${calculateProgress()}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #0c4a6e 0%, #3b82f6 100%)',
                transition: 'width 0.3s ease'
              }} />
            </div>
          </div>

          {/* 결제 목록 */}
          {payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
              <p style={{ fontSize: '16px', marginBottom: '8px' }}>결제 정보가 없습니다.</p>
              <p style={{ fontSize: '14px', color: '#9ca3af' }}>
                계약서 양측 서명 완료 시 결제 정보가 자동 생성됩니다.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {payments.map((payment, index) => (
                <div
                  key={payment.id}
                  style={{
                    padding: '20px',
                    background: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <span style={{
                          padding: '6px 12px',
                          background: getPaymentTypeColor(payment.payment_type) + '20',
                          color: getPaymentTypeColor(payment.payment_type),
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '600'
                        }}>
                          {getPaymentTypeLabel(payment.payment_type)}
                        </span>
                        <span style={{
                          padding: '6px 12px',
                          background: getStatusColor(payment.status) + '20',
                          color: getStatusColor(payment.status),
                          borderRadius: '6px',
                          fontSize: '13px',
                          fontWeight: '600'
                        }}>
                          {getStatusText(payment.status)}
                        </span>
                      </div>
                      <div style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
                        ₩{payment.amount.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '12px',
                    padding: '12px',
                    background: '#f9fafb',
                    borderRadius: '6px',
                    marginBottom: '12px'
                  }}>
                    <div>
                      <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>요청일</div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                        {formatDate(payment.requested_at)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>승인일</div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                        {formatDate(payment.approved_at)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>완료일</div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                        {formatDate(payment.paid_at)}
                      </div>
                    </div>
                  </div>

                  {payment.notes && (
                    <div style={{
                      padding: '12px',
                      background: '#fffbeb',
                      border: '1px solid #fef3c7',
                      borderRadius: '6px',
                      marginBottom: '12px'
                    }}>
                      <div style={{ fontSize: '12px', color: '#92400e', marginBottom: '4px' }}>비고</div>
                      <div style={{ fontSize: '14px', color: '#78350f' }}>{payment.notes}</div>
                    </div>
                  )}

                  {/* 액션 버튼 */}
                  {payment.status !== 'paid' && (currentUser?.role === 'admin' || currentUser?.role === 'client') && (
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => handleMarkAsPaid(payment.id)}
                        style={{
                          padding: '8px 16px',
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
                        결제 완료 처리
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

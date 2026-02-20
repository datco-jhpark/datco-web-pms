'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Estimate {
  id: string
  estimate_number: string
  project_id: string
  item_id?: string
  supplier_id: string
  estimate_type?: string
  status: string
  total_amount?: number
  sample_date?: string
  mold_completion_date?: string
  estimate_date?: string
  rejection_reason?: string
  submitted_at?: string
  created_at: string
}

export default function EstimatesTab({ projectId }: { projectId: string }) {
  const [estimates, setEstimates] = useState<Estimate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [showSubmitForm, setShowSubmitForm] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'comparison'>('list')

  useEffect(() => {
    loadCurrentUser()
    loadEstimates()
  }, [projectId])

  const loadCurrentUser = async () => {
    try {
      const user = await api.getCurrentUser()
      setCurrentUser(user)
    } catch (err) {
      console.error('Failed to load user:', err)
    }
  }

  const loadEstimates = async () => {
    try {
      setLoading(true)
      const data = await api.getEstimates({ project_id: projectId })
      setEstimates(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitEstimate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!currentUser) return

    const formData = new FormData(e.currentTarget)
    const data = {
      project_id: projectId,
      supplier_id: currentUser.id,
      estimate_type: formData.get('estimate_type') as string,
      total_amount: parseFloat(formData.get('total_amount') as string) || 0,
      sample_date: formData.get('sample_date') as string || null,
      mold_completion_date: formData.get('mold_completion_date') as string || null,
      estimate_date: formData.get('estimate_date') as string || null,
      validity_date: formData.get('validity_date') as string || null,
      special_notes: formData.get('special_notes') as string || '',
    }

    try {
      setLoading(true)
      await api.createEstimate(data)
      alert('견적서가 제출되었습니다.')
      setShowSubmitForm(false)
      loadEstimates()
      e.currentTarget.reset()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmEstimate = async (estimateId: string) => {
    if (!confirm('이 견적을 확정하시겠습니까?\n\n확정 시 다음 작업이 자동으로 수행됩니다:\n- 결제 정보 계산 (착수금 30%, 중도금 40%, 잔금 30%)\n- 시방서 병합\n- 프로젝트 상태 변경')) {
      return
    }

    try {
      setLoading(true)
      const result = await api.confirmEstimate(estimateId)
      alert(`견적이 확정되었습니다!\n\n총 금액 (VAT 포함): ₩${result.payment_info?.total_amount.toLocaleString()}\n착수금 (30%): ₩${result.payment_info?.down_payment.toLocaleString()}\n중도금 (40%): ₩${result.payment_info?.mid_payment.toLocaleString()}\n잔금 (30%): ₩${result.payment_info?.balance_payment.toLocaleString()}`)
      loadEstimates()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRejectEstimate = async (estimateId: string) => {
    const reason = prompt('거절 사유를 입력하세요:')
    if (!reason) return

    try {
      setLoading(true)
      await api.rejectEstimate(estimateId, reason)
      alert('견적이 거절되었습니다.')
      loadEstimates()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      '견적요청중': 'bg-gray-100 text-gray-800',
      '견적발송': 'bg-blue-100 text-blue-800',
      '확정': 'bg-green-100 text-green-800',
      '재요청': 'bg-red-100 text-red-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const isAdmin = currentUser?.role === 'admin'
  const isClient = currentUser?.role === 'client'
  const isSupplier = currentUser?.role === 'supplier'
  const canConfirmOrReject = isAdmin || isClient

  if (loading && estimates.length === 0) {
    return <div className="p-4">로딩 중...</div>
  }

  return (
    <div className="p-6">
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* 견적서 제출 버튼 (공급사만) */}
      {isSupplier && (
        <div className="mb-6">
          <button
            onClick={() => setShowSubmitForm(!showSubmitForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {showSubmitForm ? '취소' : '견적서 제출'}
          </button>
        </div>
      )}

      {/* 견적서 제출 폼 */}
      {showSubmitForm && isSupplier && (
        <div className="mb-8 border border-gray-300 rounded-lg p-6 bg-white">
          <h3 className="text-xl font-bold mb-4">견적서 제출</h3>
          <form onSubmit={handleSubmitEstimate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  견적 타입 *
                </label>
                <select
                  name="estimate_type"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">선택하세요</option>
                  <option value="cp">자사 양식</option>
                  <option value="dc">닷코 양식</option>
                  <option value="cpdc">혼합 (공정확정/직수)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  견적 금액 (₩) *
                </label>
                <input
                  type="number"
                  name="total_amount"
                  step="0.01"
                  required
                  placeholder="예: 10000000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  샘플 입고일
                </label>
                <input
                  type="date"
                  name="sample_date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  금형 완료일
                </label>
                <input
                  type="date"
                  name="mold_completion_date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  견적일자
                </label>
                <input
                  type="date"
                  name="estimate_date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  견적 유효기간
                </label>
                <input
                  type="date"
                  name="validity_date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                특이사항
              </label>
              <textarea
                name="special_notes"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                {loading ? '제출 중...' : '제출'}
              </button>
              <button
                type="button"
                onClick={() => setShowSubmitForm(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
              >
                취소
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 견적 목록 */}
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">견적 목록</h3>

          {/* 뷰 전환 버튼 (견적이 2개 이상일 때만 표시) */}
          {estimates.length >= 2 && canConfirmOrReject && (
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                목록 보기
              </button>
              <button
                onClick={() => setViewMode('comparison')}
                className={`px-4 py-2 rounded ${
                  viewMode === 'comparison'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                비교 보기
              </button>
            </div>
          )}
        </div>

        {estimates.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            견적이 없습니다.
          </div>
        ) : viewMode === 'comparison' ? (
          /* 비교 뷰 */
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white shadow-sm rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">항목</th>
                  {estimates.map((estimate) => (
                    <th key={estimate.id} className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b border-l">
                      <div className="flex flex-col items-center gap-1">
                        <span>{estimate.estimate_number}</span>
                        <span className={`px-2 py-1 text-xs rounded ${getStatusBadge(estimate.status)}`}>
                          {estimate.status}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* 견적 금액 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">견적 금액</td>
                  {(() => {
                    const amounts = estimates.map(e => e.total_amount || 0)
                    const minAmount = Math.min(...amounts.filter(a => a > 0))
                    return estimates.map((estimate) => {
                      const isLowest = estimate.total_amount === minAmount && minAmount > 0
                      return (
                        <td
                          key={estimate.id}
                          className={`px-4 py-3 text-center text-sm border-b border-l ${
                            isLowest ? 'bg-green-50 font-bold text-green-700' : ''
                          }`}
                        >
                          {estimate.total_amount ? (
                            <>
                              ₩{estimate.total_amount.toLocaleString()}
                              {isLowest && <span className="ml-2 text-xs">⭐ 최저가</span>}
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                      )
                    })
                  })()}
                </tr>

                {/* VAT 포함 금액 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">VAT 포함</td>
                  {estimates.map((estimate) => (
                    <td key={estimate.id} className="px-4 py-3 text-center text-sm text-gray-600 border-b border-l">
                      {estimate.total_amount ? `₩${(estimate.total_amount * 1.1).toLocaleString()}` : '-'}
                    </td>
                  ))}
                </tr>

                {/* 견적 타입 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">견적 타입</td>
                  {estimates.map((estimate) => (
                    <td key={estimate.id} className="px-4 py-3 text-center text-sm text-gray-600 border-b border-l">
                      {estimate.estimate_type === 'cp' ? '자사 양식' :
                       estimate.estimate_type === 'dc' ? '닷코 양식' :
                       estimate.estimate_type === 'cpdc' ? '혼합' : estimate.estimate_type || '-'}
                    </td>
                  ))}
                </tr>

                {/* 샘플 입고일 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">샘플 입고일</td>
                  {(() => {
                    const dates = estimates
                      .filter(e => e.sample_date)
                      .map(e => new Date(e.sample_date!).getTime())
                    const earliestDate = dates.length > 0 ? Math.min(...dates) : null
                    return estimates.map((estimate) => {
                      const isEarliest = estimate.sample_date &&
                        new Date(estimate.sample_date).getTime() === earliestDate
                      return (
                        <td
                          key={estimate.id}
                          className={`px-4 py-3 text-center text-sm border-b border-l ${
                            isEarliest ? 'bg-blue-50 font-bold text-blue-700' : 'text-gray-600'
                          }`}
                        >
                          {estimate.sample_date ? (
                            <>
                              {new Date(estimate.sample_date).toLocaleDateString()}
                              {isEarliest && <span className="ml-2 text-xs">⚡ 최단</span>}
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                      )
                    })
                  })()}
                </tr>

                {/* 금형 완료일 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">금형 완료일</td>
                  {(() => {
                    const dates = estimates
                      .filter(e => e.mold_completion_date)
                      .map(e => new Date(e.mold_completion_date!).getTime())
                    const earliestDate = dates.length > 0 ? Math.min(...dates) : null
                    return estimates.map((estimate) => {
                      const isEarliest = estimate.mold_completion_date &&
                        new Date(estimate.mold_completion_date).getTime() === earliestDate
                      return (
                        <td
                          key={estimate.id}
                          className={`px-4 py-3 text-center text-sm border-b border-l ${
                            isEarliest ? 'bg-blue-50 font-bold text-blue-700' : 'text-gray-600'
                          }`}
                        >
                          {estimate.mold_completion_date ? (
                            <>
                              {new Date(estimate.mold_completion_date).toLocaleDateString()}
                              {isEarliest && <span className="ml-2 text-xs">⚡ 최단</span>}
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                      )
                    })
                  })()}
                </tr>

                {/* 견적일자 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">견적일자</td>
                  {estimates.map((estimate) => (
                    <td key={estimate.id} className="px-4 py-3 text-center text-sm text-gray-600 border-b border-l">
                      {estimate.estimate_date ? new Date(estimate.estimate_date).toLocaleDateString() : '-'}
                    </td>
                  ))}
                </tr>

                {/* 제출일 */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 border-b bg-gray-50">제출일</td>
                  {estimates.map((estimate) => (
                    <td key={estimate.id} className="px-4 py-3 text-center text-sm text-gray-600 border-b border-l">
                      {estimate.submitted_at ? new Date(estimate.submitted_at).toLocaleDateString() : '미제출'}
                    </td>
                  ))}
                </tr>

                {/* 액션 버튼 */}
                {canConfirmOrReject && (
                  <tr>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 bg-gray-50">액션</td>
                    {estimates.map((estimate) => (
                      <td key={estimate.id} className="px-4 py-3 text-center border-l">
                        {estimate.status === '견적발송' ? (
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => handleConfirmEstimate(estimate.id)}
                              disabled={loading}
                              className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:bg-gray-400"
                            >
                              확정
                            </button>
                            <button
                              onClick={() => handleRejectEstimate(estimate.id)}
                              disabled={loading}
                              className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:bg-gray-400"
                            >
                              거절
                            </button>
                          </div>
                        ) : estimate.status === '확정' ? (
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded font-medium inline-block">
                            ✓ 확정됨
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* 목록 뷰 */
          estimates.map((estimate) => (
            <div key={estimate.id} className="border border-gray-200 rounded-lg p-4 bg-white">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-lg">{estimate.estimate_number}</h4>
                    <span className={`px-2 py-1 text-xs rounded ${getStatusBadge(estimate.status)}`}>
                      {estimate.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    제출일: {estimate.submitted_at ? new Date(estimate.submitted_at).toLocaleDateString() : '미제출'}
                  </p>
                </div>

                {/* 액션 버튼 (관리자/발주사만) */}
                {canConfirmOrReject && estimate.status === '견적발송' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleConfirmEstimate(estimate.id)}
                      disabled={loading}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:bg-gray-400"
                    >
                      확정
                    </button>
                    <button
                      onClick={() => handleRejectEstimate(estimate.id)}
                      disabled={loading}
                      className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:bg-gray-400"
                    >
                      거절
                    </button>
                  </div>
                )}

                {estimate.status === '확정' && (
                  <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded font-medium">
                    ✓ 확정됨
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                {estimate.estimate_type && (
                  <div>
                    <strong>견적 타입:</strong>{' '}
                    {estimate.estimate_type === 'cp' ? '자사 양식' :
                     estimate.estimate_type === 'dc' ? '닷코 양식' :
                     estimate.estimate_type === 'cpdc' ? '혼합' : estimate.estimate_type}
                  </div>
                )}
                {estimate.total_amount && (
                  <div><strong>견적 금액:</strong> ₩{estimate.total_amount.toLocaleString()}</div>
                )}
                {estimate.sample_date && (
                  <div><strong>샘플 입고일:</strong> {new Date(estimate.sample_date).toLocaleDateString()}</div>
                )}
                {estimate.mold_completion_date && (
                  <div><strong>금형 완료일:</strong> {new Date(estimate.mold_completion_date).toLocaleDateString()}</div>
                )}
                {estimate.estimate_date && (
                  <div><strong>견적일자:</strong> {new Date(estimate.estimate_date).toLocaleDateString()}</div>
                )}
              </div>

              {estimate.rejection_reason && (
                <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
                  <strong className="text-red-700">거절 사유:</strong>{' '}
                  <span className="text-red-600">{estimate.rejection_reason}</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

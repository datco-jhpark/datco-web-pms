'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { api } from '@/lib/api'

interface SupplierData {
  supplier_id: string
  supplier_name: string
  total_estimates: number
  confirmed_estimates: number
  total_revenue: number
  win_rate: number
}

export default function SupplierPerformanceChart() {
  const [data, setData] = useState<SupplierData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const result = await api.getSupplierPerformance(10)
      setData(result)
    } catch (error) {
      console.error('Failed to load supplier performance:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <div className="text-sm text-gray-500">로딩 중...</div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center">
        <div className="text-sm text-gray-500">데이터가 없습니다</div>
      </div>
    )
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">공급사별 성과 (Top 10)</h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart
          data={data}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="supplier_name"
            stroke="#6b7280"
            style={{ fontSize: '11px' }}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '12px'
            }}
            formatter={(value: number, name: string) => {
              if (name === 'win_rate') {
                return [`${value}%`, '낙찰률']
              }
              return [value, name === 'total_estimates' ? '총 견적' : '확정 견적']
            }}
          />
          <Legend />
          <Bar
            dataKey="total_estimates"
            name="총 견적"
            fill="#94a3b8"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="confirmed_estimates"
            name="확정 견적"
            fill="#3f6ab5"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* 상세 테이블 */}
      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">공급사</th>
              <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">총 견적</th>
              <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">확정</th>
              <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">낙찰률</th>
              <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">총 매출</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {data.map((supplier) => (
              <tr key={supplier.supplier_id} className="hover:bg-gray-50">
                <td className="whitespace-nowrap px-4 py-2 text-sm font-medium text-gray-900">
                  {supplier.supplier_name}
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-gray-500">
                  {supplier.total_estimates}
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-gray-900">
                  {supplier.confirmed_estimates}
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right text-sm">
                  <span className={`font-semibold ${
                    supplier.win_rate >= 50 ? 'text-green-600' :
                    supplier.win_rate >= 30 ? 'text-yellow-600' :
                    'text-gray-600'
                  }`}>
                    {supplier.win_rate}%
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right text-sm font-medium text-gray-900">
                  ₩{(supplier.total_revenue / 1000000).toFixed(1)}M
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

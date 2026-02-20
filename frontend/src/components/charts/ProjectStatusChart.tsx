'use client'

import { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { api } from '@/lib/api'

interface StatusData {
  status: string
  count: number
  percentage: number
}

const STATUS_COLORS: Record<string, string> = {
  preparing: '#3b82f6',
  estimating: '#8b5cf6',
  developing: '#10b981',
  shipping: '#f59e0b',
  completed: '#22c55e',
  cancelled: '#ef4444',
  onhold: '#6b7280'
}

const STATUS_LABELS: Record<string, string> = {
  preparing: '준비 중',
  estimating: '견적 중',
  developing: '개발 중',
  shipping: '배송 중',
  completed: '완료',
  cancelled: '취소',
  onhold: '보류'
}

export default function ProjectStatusChart() {
  const [data, setData] = useState<StatusData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const result = await api.getProjectStatusDistribution()
      setData(result)
    } catch (error) {
      console.error('Failed to load project status:', error)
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

  const chartData = data.map(item => ({
    ...item,
    name: STATUS_LABELS[item.status] || item.status,
    fill: STATUS_COLORS[item.status] || '#6b7280'
  }))

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">프로젝트 상태 분포</h3>
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percentage }) => `${name} (${percentage}%)`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="count"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '12px'
            }}
            formatter={(value: number, name: string, props: any) => [
              `${value}개 (${props.payload.percentage}%)`,
              props.payload.name
            ]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value, entry: any) => entry.payload.name}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

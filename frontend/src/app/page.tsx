'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Home() {
  const [apiHealth, setApiHealth] = useState<string>('checking...')

  useEffect(() => {
    fetch('http://localhost:8000/api/health')
      .then(res => res.json())
      .then(data => setApiHealth(data.status))
      .catch(() => setApiHealth('error'))
  }, [])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="max-w-5xl w-full">
        <h1 className="text-6xl font-bold text-center mb-8">
          DATCO PMS
        </h1>

        <p className="text-xl text-center mb-12 text-gray-600">
          B2B 금형 거래 프로젝트 관리 시스템
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 border rounded-lg hover:shadow-lg transition">
            <h3 className="text-2xl font-semibold mb-2">프로젝트 관리</h3>
            <p className="text-gray-600">
              발주사와 공급사 간의 프로젝트를 효율적으로 관리합니다.
            </p>
          </div>

          <div className="p-6 border rounded-lg hover:shadow-lg transition">
            <h3 className="text-2xl font-semibold mb-2">견적 관리</h3>
            <p className="text-gray-600">
              실시간 견적 요청 및 응답, 비교 분석을 지원합니다.
            </p>
          </div>

          <div className="p-6 border rounded-lg hover:shadow-lg transition">
            <h3 className="text-2xl font-semibold mb-2">계약 관리</h3>
            <p className="text-gray-600">
              전자 서명을 통한 안전한 계약 체결을 제공합니다.
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-4 mb-8">
          <Link
            href="/login"
            className="px-8 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold"
          >
            로그인
          </Link>
          <Link
            href="/register"
            className="px-8 py-3 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50 transition font-semibold"
          >
            회원가입
          </Link>
        </div>

        <div className="text-center text-sm text-gray-500">
          <p>API Status: <span className={apiHealth === 'healthy' ? 'text-green-600' : 'text-red-600'}>{apiHealth}</span></p>
          <p className="mt-2">
            <a href="http://localhost:8000/api/docs" target="_blank" className="text-primary-600 hover:underline">
              API Documentation →
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}

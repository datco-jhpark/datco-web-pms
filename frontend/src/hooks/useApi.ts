/**
 * API 캐싱을 위한 커스텀 SWR 훅
 * Stale-While-Revalidate 패턴으로 성능 최적화
 */

import useSWR, { SWRConfiguration } from 'swr'
import { api } from '@/lib/api'

const defaultConfig: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  dedupingInterval: 2000,
}

// 대시보드 통계
export function useDashboardStats(config?: SWRConfiguration) {
  return useSWR(
    '/api/dashboard/stats',
    () => api.getDashboardStats(),
    { ...defaultConfig, ...config }
  )
}

// 프로젝트 목록
export function useProjects(params?: any, config?: SWRConfiguration) {
  const key = params ? ['/api/projects', JSON.stringify(params)] : '/api/projects'
  return useSWR(
    key,
    () => api.getProjects(params),
    { ...defaultConfig, ...config }
  )
}

// 단일 프로젝트
export function useProject(id: string | null, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/projects/${id}` : null,
    () => id ? api.getProject(id) : null,
    { ...defaultConfig, ...config }
  )
}

// 프로젝트 아이템 목록
export function useProjectItems(projectId: string | null, config?: SWRConfiguration) {
  return useSWR(
    projectId ? `/api/projects/${projectId}/items` : null,
    () => projectId ? api.getProjectItems(projectId) : null,
    { ...defaultConfig, ...config }
  )
}

// 견적 목록
export function useEstimates(projectId: string | null, config?: SWRConfiguration) {
  return useSWR(
    projectId ? `/api/projects/${projectId}/estimates` : null,
    () => projectId ? api.getEstimates(projectId) : null,
    { ...defaultConfig, ...config }
  )
}

// 계약 목록
export function useContracts(projectId: string | null, config?: SWRConfiguration) {
  return useSWR(
    projectId ? `/api/projects/${projectId}/contracts` : null,
    () => projectId ? api.getContracts(projectId) : null,
    { ...defaultConfig, ...config }
  )
}

// 알림 목록
export function useNotifications(config?: SWRConfiguration) {
  return useSWR(
    '/api/notifications',
    () => api.getNotifications(),
    { ...defaultConfig, refreshInterval: 30000, ...config } // 30초마다 자동 갱신
  )
}

// 현재 사용자
export function useCurrentUser(config?: SWRConfiguration) {
  return useSWR(
    '/api/auth/me',
    () => api.getCurrentUser(),
    { ...defaultConfig, ...config }
  )
}

// 클레임 목록
export function useClaims(params?: any, config?: SWRConfiguration) {
  const key = params ? ['/api/claims', JSON.stringify(params)] : '/api/claims'
  return useSWR(
    key,
    () => api.getClaims(params),
    { ...defaultConfig, ...config }
  )
}

// 단일 클레임
export function useClaim(id: string | null, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/claims/${id}` : null,
    () => id ? api.getClaim(id) : null,
    { ...defaultConfig, ...config }
  )
}

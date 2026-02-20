/**
 * Container Component
 * 일관된 최대 너비와 패딩을 제공하는 반응형 컨테이너
 */

import { ReactNode } from 'react'

interface ContainerProps {
  children: ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
  padding?: boolean
  className?: string
}

export function Container({
  children,
  maxWidth = 'xl',
  padding = true,
  className = '',
}: ContainerProps) {
  const maxWidthClasses = {
    sm: 'max-w-screen-sm',
    md: 'max-w-screen-md',
    lg: 'max-w-screen-lg',
    xl: 'max-w-7xl',
    '2xl': 'max-w-screen-2xl',
    full: 'max-w-full',
  }

  const paddingClass = padding ? 'px-4 sm:px-6 lg:px-8' : ''

  return (
    <div className={`mx-auto ${maxWidthClasses[maxWidth]} ${paddingClass} ${className}`}>
      {children}
    </div>
  )
}

// 섹션 컨테이너 (상단 여백 포함)
interface SectionProps extends ContainerProps {
  title?: string
  description?: string
  action?: ReactNode
}

export function Section({ title, description, action, children, ...props }: SectionProps) {
  return (
    <Container {...props}>
      {(title || description || action) && (
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              {title && (
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-sm md:text-base text-gray-600">
                  {description}
                </p>
              )}
            </div>
            {action && <div className="flex-shrink-0">{action}</div>}
          </div>
        </div>
      )}
      {children}
    </Container>
  )
}

// 카드 컨테이너
interface CardProps {
  children: ReactNode
  className?: string
  padding?: boolean
  hover?: boolean
  onClick?: () => void
}

export function Card({
  children,
  className = '',
  padding = true,
  hover = false,
  onClick,
}: CardProps) {
  const paddingClass = padding ? 'p-4 md:p-6' : ''
  const hoverClass = hover ? 'hover:shadow-lg transition-shadow' : ''
  const clickClass = onClick ? 'cursor-pointer' : ''

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg shadow-sm border border-gray-200 ${paddingClass} ${hoverClass} ${clickClass} ${className}`}
    >
      {children}
    </div>
  )
}

// 그리드 레이아웃
interface GridProps {
  children: ReactNode
  cols?: {
    xs?: 1 | 2 | 3 | 4
    sm?: 1 | 2 | 3 | 4
    md?: 1 | 2 | 3 | 4 | 5 | 6
    lg?: 1 | 2 | 3 | 4 | 5 | 6
    xl?: 1 | 2 | 3 | 4 | 5 | 6
  }
  gap?: 2 | 3 | 4 | 5 | 6 | 8
  className?: string
}

export function Grid({
  children,
  cols = { xs: 1, sm: 2, md: 3, lg: 4 },
  gap = 4,
  className = '',
}: GridProps) {
  const colClasses = `
    ${cols.xs ? `grid-cols-${cols.xs}` : 'grid-cols-1'}
    ${cols.sm ? `sm:grid-cols-${cols.sm}` : ''}
    ${cols.md ? `md:grid-cols-${cols.md}` : ''}
    ${cols.lg ? `lg:grid-cols-${cols.lg}` : ''}
    ${cols.xl ? `xl:grid-cols-${cols.xl}` : ''}
  `

  return (
    <div className={`grid ${colClasses} gap-${gap} ${className}`}>
      {children}
    </div>
  )
}

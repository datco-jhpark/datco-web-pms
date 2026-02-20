/**
 * Empty State 컴포넌트
 * 데이터가 없을 때 표시되는 UI
 */

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  size?: 'sm' | 'md' | 'lg';
}

export function EmptyState({
  icon = '📭',
  title,
  description,
  action,
  size = 'md',
}: EmptyStateProps) {
  const sizes = {
    sm: {
      container: 'py-8',
      icon: 'text-4xl',
      title: 'text-lg',
      description: 'text-sm',
    },
    md: {
      container: 'py-12',
      icon: 'text-6xl',
      title: 'text-xl',
      description: 'text-base',
    },
    lg: {
      container: 'py-16',
      icon: 'text-8xl',
      title: 'text-2xl',
      description: 'text-lg',
    },
  };

  const s = sizes[size];

  return (
    <div className={`text-center ${s.container}`}>
      <div className={`${s.icon} mb-4`}>{icon}</div>
      <h3 className={`${s.title} font-semibold text-gray-900 mb-2`}>{title}</h3>
      {description && (
        <p className={`${s.description} text-gray-600 mb-6 max-w-md mx-auto`}>
          {description}
        </p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// 특정 상황별 Empty State 컴포넌트들
export function NoProjectsFound({ onCreate }: { onCreate?: () => void }) {
  return (
    <EmptyState
      icon="📂"
      title="프로젝트가 없습니다"
      description="첫 프로젝트를 생성하여 금형 제작을 시작하세요."
      action={
        onCreate
          ? {
              label: '프로젝트 생성',
              onClick: onCreate,
            }
          : undefined
      }
    />
  );
}

export function NoSearchResults() {
  return (
    <EmptyState
      icon="🔍"
      title="검색 결과가 없습니다"
      description="다른 검색어로 다시 시도해보세요."
      size="sm"
    />
  );
}

export function NoNotifications() {
  return (
    <EmptyState
      icon="🔔"
      title="알림이 없습니다"
      description="새로운 알림이 있으면 여기에 표시됩니다."
      size="sm"
    />
  );
}

export function NoEstimates({ onRequest }: { onRequest?: () => void }) {
  return (
    <EmptyState
      icon="💰"
      title="견적이 없습니다"
      description="공급사에게 견적을 요청하세요."
      action={
        onRequest
          ? {
              label: '견적 요청',
              onClick: onRequest,
            }
          : undefined
      }
    />
  );
}

export function NoFiles() {
  return (
    <EmptyState
      icon="📄"
      title="파일이 없습니다"
      description="업로드된 파일이 없습니다."
      size="sm"
    />
  );
}

export function NoPermission() {
  return (
    <EmptyState
      icon="🔒"
      title="접근 권한이 없습니다"
      description="이 페이지에 접근할 권한이 없습니다. 관리자에게 문의하세요."
      size="md"
    />
  );
}

export function ComingSoon({ feature }: { feature?: string }) {
  return (
    <EmptyState
      icon="🚧"
      title={feature ? `${feature} 준비 중` : '준비 중입니다'}
      description="곧 사용하실 수 있습니다. 조금만 기다려주세요!"
      size="md"
    />
  );
}

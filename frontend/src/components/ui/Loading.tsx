/**
 * 로딩 애니메이션 컴포넌트
 */

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'spinner' | 'dots' | 'bars';
  text?: string;
  fullScreen?: boolean;
}

export function Loading({
  size = 'md',
  variant = 'spinner',
  text,
  fullScreen = false,
}: LoadingProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const container = fullScreen
    ? 'fixed inset-0 flex items-center justify-center bg-white bg-opacity-90 z-50'
    : 'flex items-center justify-center p-8';

  return (
    <div className={container}>
      <div className="flex flex-col items-center gap-3">
        {variant === 'spinner' && (
          <div
            className={`${sizeClasses[size]} border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin`}
          />
        )}

        {variant === 'dots' && (
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`${sizeClasses[size]} bg-blue-600 rounded-full animate-bounce`}
                style={{ animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
        )}

        {variant === 'bars' && (
          <div className="flex items-end gap-1 h-8">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-2 bg-blue-600 rounded-full animate-pulse"
                style={{
                  height: `${20 + i * 5}px`,
                  animationDelay: `${i * 0.1}s`,
                }}
              />
            ))}
          </div>
        )}

        {text && <p className="text-sm text-gray-600 animate-pulse">{text}</p>}
      </div>
    </div>
  );
}

export function ButtonLoading({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const sizeClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <div
      className={`${sizeClass} border-2 border-white border-t-transparent rounded-full animate-spin`}
    />
  );
}

export function PageLoading({ message = '로딩 중...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-lg text-gray-600 animate-pulse">{message}</p>
      </div>
    </div>
  );
}

export function InlineLoading({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 text-gray-600">
      <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
      {text && <span className="text-sm">{text}</span>}
    </div>
  );
}

// DATCO 브랜드 로딩 애니메이션
export function DatcoLoading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-blue-50 to-white z-50">
      <div className="text-center">
        {/* 로고 애니메이션 */}
        <div className="mb-6 animate-bounce">
          <div className="w-20 h-20 bg-[#3f6ab5] rounded-xl flex items-center justify-center mx-auto shadow-lg">
            <span className="text-3xl font-bold text-white">D</span>
          </div>
        </div>

        {/* 텍스트 */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">DATCO PMS</h2>
        <p className="text-gray-600 mb-6 animate-pulse">시스템을 불러오는 중...</p>

        {/* 프로그레스 바 */}
        <div className="w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-[#3f6ab5] rounded-full animate-loading-bar" />
        </div>
      </div>
    </div>
  );
}

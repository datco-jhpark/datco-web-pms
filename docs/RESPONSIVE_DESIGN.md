# 반응형 디자인 가이드

DATCO PMS의 반응형 디자인 구현 내역 및 사용 가이드입니다.

## 목차
1. [개요](#개요)
2. [브레이크포인트](#브레이크포인트)
3. [핵심 컴포넌트](#핵심-컴포넌트)
4. [모바일 최적화](#모바일-최적화)
5. [터치 제스처](#터치-제스처)
6. [사용 가이드](#사용-가이드)

---

## 개요

DATCO PMS는 모바일, 태블릿, 데스크톱 모든 디바이스에서 최적의 사용자 경험을 제공하도록 설계되었습니다.

### 지원 디바이스
- 📱 **Mobile**: 320px ~ 640px
- 📱 **Tablet**: 641px ~ 1024px
- 💻 **Desktop**: 1025px 이상

### 주요 기능
- ✅ 반응형 레이아웃 (모든 페이지)
- ✅ 모바일 햄버거 메뉴
- ✅ 터치 최적화 UI
- ✅ 테이블 → 카드 자동 전환
- ✅ 풀스크린 모바일 모달
- ✅ 터치 제스처 지원

---

## 브레이크포인트

### Tailwind CSS 브레이크포인트
```css
/* Mobile first approach */
sm: 640px   /* Small devices (landscape phones) */
md: 768px   /* Medium devices (tablets) */
lg: 1024px  /* Large devices (desktops) */
xl: 1280px  /* Extra large devices (large desktops) */
2xl: 1536px /* 2X Extra large devices */
```

### 커스텀 미디어 쿼리 (`useMediaQuery` hook)
```typescript
import { useBreakpoint } from '@/hooks/useMediaQuery'

const { isMobile, isTablet, isDesktop, isMobileOrTablet } = useBreakpoint()

// isMobile: max-width 640px
// isTablet: 641px ~ 1024px
// isDesktop: min-width 1025px
// isMobileOrTablet: max-width 1024px
```

---

## 핵심 컴포넌트

### 1. Header (헤더)
**위치**: `frontend/src/components/Header.tsx`

#### 기능
- 반응형 로고 및 네비게이션
- 모바일: 햄버거 메뉴 + 하단 검색바
- 데스크톱: 전체 메뉴 + 상단 검색바

#### 사용법
```tsx
<Header user={user} onLogout={handleLogout} showSearch={true} />
```

#### 모바일 동작
- 640px 이하: 햄버거 메뉴 표시, 검색바 하단 이동
- 1024px 이상: 전체 메뉴 표시, 사용자 정보 + 로그아웃 버튼

---

### 2. MobileMenu (모바일 메뉴)
**위치**: `frontend/src/components/MobileMenu.tsx`

#### 기능
- 슬라이드인 애니메이션
- 사용자 정보 표시
- 역할별 메뉴 (admin, client, supplier)
- Body 스크롤 방지

#### 메뉴 구조
```
📊 대시보드
📋 프로젝트
🔔 알림 설정
👥 사용자 관리 (Admin only)
⚠️ 클레임/AS (Admin only)
```

---

### 3. ResponsiveTable (반응형 테이블)
**위치**: `frontend/src/components/ui/ResponsiveTable.tsx`

#### 기능
- 데스크톱: 전통적인 테이블 레이아웃
- 모바일/태블릿: 카드 레이아웃

#### 사용법
```tsx
import { ResponsiveTable } from '@/components/ui/ResponsiveTable'

const columns = [
  {
    key: 'name',
    label: '이름',
    mobileLabel: '이름',  // 모바일용 레이블 (선택)
    hideOnMobile: false   // 모바일에서 숨김 여부
  },
  { key: 'email', label: '이메일' },
  { key: 'role', label: '역할', render: (item) => <Badge>{item.role}</Badge> }
]

<ResponsiveTable
  columns={columns}
  data={users}
  keyExtractor={(user) => user.id}
  onRowClick={(user) => router.push(`/users/${user.id}`)}
  emptyMessage="사용자가 없습니다"
  loading={loading}
/>
```

---

### 4. NotificationBell (알림 벨)
**위치**: `frontend/src/components/NotificationBell.tsx`

#### 기능
- 미읽음 알림 뱃지
- 모바일: 풀스크린 모달
- 데스크톱: 드롭다운 팝업

#### 반응형 동작
```
Mobile (< 768px):
- 전체 화면 알림 패널
- 백드롭 오버레이
- X 닫기 버튼

Desktop (≥ 768px):
- 380px 드롭다운
- 최대 높이 500px
- 외부 클릭 시 닫기
```

---

## 모바일 최적화

### 1. 뷰포트 설정
**위치**: `frontend/src/app/layout.tsx`

```tsx
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#3f6ab5',
}
```

### 2. 터치 타겟 최소 크기
**최소 크기**: 44px × 44px (Apple Human Interface Guidelines)

```css
.touch-target {
  min-height: 44px;
  min-width: 44px;
}
```

### 3. 텍스트 크기 자동 조정 방지
```css
html {
  -webkit-text-size-adjust: 100%;
  -moz-text-size-adjust: 100%;
  -ms-text-size-adjust: 100%;
}
```

### 4. 부드러운 스크롤
```css
html {
  scroll-behavior: smooth;
}

body {
  -webkit-overflow-scrolling: touch;
}
```

### 5. 탭 하이라이트 색상
```css
* {
  -webkit-tap-highlight-color: rgba(63, 106, 181, 0.1);
}
```

---

## 터치 제스처

### useSwipe Hook
**위치**: `frontend/src/hooks/useSwipe.ts`

#### 기능
- 스와이프 방향 감지 (Left, Right, Up, Down)
- 커스터마이징 가능한 민감도 및 시간 제한

#### 사용법
```tsx
import { useSwipe } from '@/hooks/useSwipe'

const swipeHandlers = useSwipe({
  onSwipeLeft: () => console.log('Swiped left'),
  onSwipeRight: () => console.log('Swiped right'),
  onSwipeUp: () => console.log('Swiped up'),
  onSwipeDown: () => console.log('Swiped down'),
}, {
  minSwipeDistance: 50,   // 최소 스와이프 거리 (px)
  maxSwipeTime: 500       // 최대 스와이프 시간 (ms)
})

<div {...swipeHandlers}>
  Swipeable content
</div>
```

#### 활용 예시
```tsx
// 이미지 갤러리 네비게이션
const galleryHandlers = useSwipe({
  onSwipeLeft: () => setCurrentImage(prev => prev + 1),
  onSwipeRight: () => setCurrentImage(prev => prev - 1),
})

// 탭 전환
const tabHandlers = useSwipe({
  onSwipeLeft: () => setActiveTab(prev => Math.min(prev + 1, tabs.length - 1)),
  onSwipeRight: () => setActiveTab(prev => Math.max(prev - 1, 0)),
})
```

---

## 사용 가이드

### 1. Tailwind 반응형 클래스 사용

```tsx
{/* 모바일: 세로, 데스크톱: 가로 */}
<div className="flex flex-col md:flex-row gap-4">
  {/* ... */}
</div>

{/* 반응형 텍스트 크기 */}
<h1 className="text-2xl md:text-3xl lg:text-4xl">제목</h1>

{/* 반응형 패딩 */}
<div className="p-4 md:p-6 lg:p-8">
  {/* ... */}
</div>

{/* 반응형 그리드 */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* ... */}
</div>

{/* 모바일에서 숨기기/보이기 */}
<div className="hidden md:block">Desktop only</div>
<div className="block md:hidden">Mobile only</div>
```

### 2. 커스텀 유틸리티 클래스

#### globals.css에 정의된 유틸리티

```css
/* 터치 타겟 */
.touch-target

/* 반응형 텍스트 */
.text-mobile-base   /* text-sm md:text-base */
.text-mobile-lg     /* text-base md:text-lg */
.text-mobile-xl     /* text-lg md:text-xl */
.text-mobile-2xl    /* text-xl md:text-2xl */
.text-mobile-3xl    /* text-2xl md:text-3xl */

/* 반응형 패딩 */
.responsive-padding   /* px-4 md:px-6 lg:px-8 */
.responsive-padding-y /* py-4 md:py-6 lg:py-8 */

/* 모바일/데스크톱 전용 */
.mobile-only    /* block md:hidden */
.desktop-only   /* hidden md:block */

/* 스크롤 스냅 */
.scroll-snap-x
.scroll-snap-item

/* 안전 영역 (노치 대응) */
.safe-area-inset-top
.safe-area-inset-bottom

/* 모바일 클릭 피드백 */
.active-scale  /* active:scale-95 transition-transform */

/* Line clamp */
.line-clamp-1
.line-clamp-2
.line-clamp-3
```

### 3. 페이지별 반응형 체크리스트

#### ✅ 구현 완료된 페이지
- [x] 로그인 페이지 (`/login`)
- [x] 대시보드 (`/dashboard`)
- [x] 프로젝트 목록 (`/projects`)
- [x] 프로젝트 상세 (`/projects/[id]`)
- [x] 클레임 목록 (`/claims`)
- [x] 검색 페이지 (`/search`)
- [x] 알림 설정 (`/notifications/settings`)

#### 반응형 구현 가이드
각 페이지는 다음을 만족해야 합니다:

1. **Header 컴포넌트 사용**
   ```tsx
   <Header user={user} onLogout={handleLogout} showSearch={true} />
   ```

2. **반응형 컨테이너**
   ```tsx
   <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
     {/* 콘텐츠 */}
   </div>
   ```

3. **제목 및 액션 버튼**
   ```tsx
   <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
     <div>
       <h1 className="text-2xl md:text-3xl font-bold">제목</h1>
       <p className="text-sm md:text-base text-gray-600">설명</p>
     </div>
     <button className="w-full sm:w-auto">
       액션 버튼
     </button>
   </div>
   ```

4. **테이블 → 카드 전환**
   ```tsx
   <ResponsiveTable
     columns={columns}
     data={data}
     keyExtractor={(item) => item.id}
   />
   ```

---

## 테스트 가이드

### 브라우저 개발자 도구
1. Chrome/Edge: F12 → Device Toolbar (Ctrl+Shift+M)
2. 테스트 디바이스:
   - iPhone SE (375px)
   - iPhone 12/13 (390px)
   - iPad (768px)
   - iPad Pro (1024px)
   - Desktop (1280px+)

### 체크 항목
- [ ] 텍스트가 잘리지 않고 읽을 수 있는가?
- [ ] 버튼이 터치하기 쉬운 크기인가? (최소 44x44px)
- [ ] 가로/세로 모드 모두 지원되는가?
- [ ] 이미지가 적절히 크기 조정되는가?
- [ ] 테이블이 모바일에서 카드로 전환되는가?
- [ ] 모달이 모바일에서 풀스크린으로 표시되는가?
- [ ] 스크롤이 부드럽게 작동하는가?
- [ ] 터치 제스처가 올바르게 감지되는가?

---

## 추가 리소스

### 공식 문서
- [Tailwind CSS - Responsive Design](https://tailwindcss.com/docs/responsive-design)
- [Next.js - Viewport Configuration](https://nextjs.org/docs/app/api-reference/functions/generate-viewport)
- [Apple HIG - Touch Targets](https://developer.apple.com/design/human-interface-guidelines/touch-targets)

### 내부 파일
- `frontend/src/hooks/useMediaQuery.ts` - 미디어 쿼리 Hook
- `frontend/src/hooks/useSwipe.ts` - 스와이프 제스처 Hook
- `frontend/src/app/globals.css` - 글로벌 반응형 스타일
- `frontend/tailwind.config.ts` - Tailwind 설정

---

## 문제 해결

### 일반적인 이슈

#### 1. 모바일에서 텍스트 크기가 자동 조정됨
```css
/* globals.css에 이미 적용됨 */
html {
  -webkit-text-size-adjust: 100%;
}
```

#### 2. 터치 하이라이트 색상 제거하고 싶음
```css
/* 특정 요소에 적용 */
.no-tap-highlight {
  -webkit-tap-highlight-color: transparent;
}
```

#### 3. 가로 스크롤 발생
```tsx
{/* 부모 컨테이너에 overflow 제한 */}
<div className="overflow-x-hidden">
  {/* ... */}
</div>
```

#### 4. 모바일에서 호버 효과가 stuck 됨
```css
/* 터치 디바이스에서만 호버 효과 제거 */
@media (hover: none) and (pointer: coarse) {
  button:hover {
    /* 호버 효과 제거 또는 다른 스타일 적용 */
  }

  button:active {
    /* 대신 active 상태 사용 */
    opacity: 0.7;
  }
}
```

---

## 향후 개선 사항

### 계획중
- [ ] PWA 지원 (Progressive Web App)
- [ ] 오프라인 모드
- [ ] 다크 모드
- [ ] 접근성 개선 (ARIA labels)
- [ ] 키보드 네비게이션 강화

---

**작성일**: 2024
**버전**: 1.0.0
**작성자**: DATCO Development Team

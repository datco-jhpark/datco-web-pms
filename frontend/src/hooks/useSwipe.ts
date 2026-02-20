/**
 * useSwipe Hook
 * 터치 제스처(스와이프) 감지를 위한 Hook
 */

import { useEffect, useRef, TouchEvent } from 'react'

interface SwipeCallbacks {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
}

interface SwipeOptions {
  minSwipeDistance?: number
  maxSwipeTime?: number
}

export function useSwipe(
  callbacks: SwipeCallbacks,
  options: SwipeOptions = {}
) {
  const { minSwipeDistance = 50, maxSwipeTime = 500 } = options
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null)

  const handleTouchStart = (e: TouchEvent) => {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    }
  }

  const handleTouchEnd = (e: TouchEvent) => {
    if (!touchStart.current) return

    const touchEnd = {
      x: e.changedTouches[0].clientX,
      y: e.changedTouches[0].clientY,
      time: Date.now(),
    }

    const deltaX = touchEnd.x - touchStart.current.x
    const deltaY = touchEnd.y - touchStart.current.y
    const deltaTime = touchEnd.time - touchStart.current.time

    // 시간 제한 체크
    if (deltaTime > maxSwipeTime) {
      touchStart.current = null
      return
    }

    // 수평 스와이프가 더 큰 경우
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (Math.abs(deltaX) >= minSwipeDistance) {
        if (deltaX > 0) {
          callbacks.onSwipeRight?.()
        } else {
          callbacks.onSwipeLeft?.()
        }
      }
    }
    // 수직 스와이프가 더 큰 경우
    else {
      if (Math.abs(deltaY) >= minSwipeDistance) {
        if (deltaY > 0) {
          callbacks.onSwipeDown?.()
        } else {
          callbacks.onSwipeUp?.()
        }
      }
    }

    touchStart.current = null
  }

  return {
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd,
  }
}

import { useCallback, useState } from 'react'
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'

/**
 * Lazy list rendering for a ScrollView: only the first `initial` items are mounted (so their posters are fetched), and more
 * follow as the viewer scrolls near the end. Pass `onScroll` to the ScrollView.
 */
export function useLazyCount(total: number, initial: number, step: number) {
  const [shown, setShown] = useState(initial)
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent
      if (contentOffset.y + layoutMeasurement.height > contentSize.height - 600) setShown((n) => (n < total ? n + step : n))
    },
    [step, total],
  )
  return { count: Math.min(shown, total), onScroll }
}

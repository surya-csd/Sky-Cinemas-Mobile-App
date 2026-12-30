import { useWindowDimensions } from 'react-native'

/** Layout widths used by several screens. */
export function useDims() {
  const { width, height } = useWindowDimensions()
  return { width, height, gutter: 16, content: width - 32 }
}

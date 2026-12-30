/** Design tokens: sampled from the website (styles/tokens.css) and the supplied mobile designs. The only place that owns colours. */
export const colors = {
  bg: '#0b0720',
  bgDeep: '#07041a',
  indigo: '#290d3f',
  violet: '#461577',
  surface: '#161428',
  surfaceRaised: '#1d1a33',
  surfaceGlass: 'rgba(22,20,40,0.86)',
  field: 'rgba(10,9,20,0.72)',
  text: '#ffffff',
  textMuted: '#cbc4dd',
  textFaint: '#8f88a8',
  gold: '#eaaf1e',
  goldLight: '#f6d56a',
  goldDeep: '#b76e17',
  cyan: '#35d0e0',
  lilac: '#c79bff',
  coral: '#ff8f7a',
  mint: '#5fe0b0',
  lateNight: '#a9b4ff',
  onGold: '#1d1405',
  border: 'rgba(255,255,255,0.14)',
  borderGold: 'rgba(234,175,30,0.55)',
  borderCyan: 'rgba(53,208,224,0.45)',
  borderViolet: 'rgba(199,155,255,0.4)',
  overlay: 'rgba(8,5,16,0.76)',
  seatGeneral: '#35d0e0',
  seatFamily: '#f4c33a',
  seatVip: '#e3bd6a',
  seatSelected: '#5fe0b0',
  seatTaken: '#ff8f7a',
} as const

export const gradients = {
  gold: ['#b76e17', '#d08714', '#df9c17', '#eaaf1e'],
  goldBar: ['#fde68a', '#f4b625', '#e09a0b'],
  panel: ['#173f86', '#242f80', '#46206f'],
  card: ['rgba(30,26,52,0.96)', 'rgba(18,16,34,0.96)'],
  info: ['#1f6fb8', '#3a3fc0'],
  trailer: ['#3a3fc0', '#5b3fd4', '#7a3fc8'],
  header: ['#2e1166', '#211a6b', '#172f7c'],
  vip: ['#2a1459', '#3f1f7d', '#2e1766'],
  late: ['#2b2170', '#161040'],
  scrim: ['rgba(7,4,26,0)', 'rgba(7,4,26,0.92)'],
} as const

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32 } as const
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const

export const font = {
  regular: { fontWeight: '400' as const },
  medium: { fontWeight: '500' as const },
  semibold: { fontWeight: '600' as const },
  bold: { fontWeight: '700' as const },
  heavy: { fontWeight: '800' as const },
}

export const type = {
  title: { fontSize: 24, lineHeight: 30, ...font.heavy },
  heading: { fontSize: 20, lineHeight: 26, ...font.bold },
  subheading: { fontSize: 16, lineHeight: 22, ...font.bold },
  body: { fontSize: 14, lineHeight: 20, ...font.regular },
  small: { fontSize: 12, lineHeight: 16, ...font.medium },
  tiny: { fontSize: 10.5, lineHeight: 14, ...font.semibold },
  label: { fontSize: 11, lineHeight: 14, letterSpacing: 0.9, ...font.bold },
} as const

export const shadow = {
  gold: { shadowColor: '#eaaf1e', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  card: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
} as const

export const hit = { min: 44 } as const

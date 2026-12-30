import { Armchair, Clapperboard, LayoutGrid, Minus, Plus, RotateCcw, Square, X } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { env } from '@/config/env'
import { Text } from '@/components/Text'
import { sceneHtml } from '@/seat3d/sceneHtml'
import type { HallSeat } from '@/lib/seatSelection'
import { seatName } from '@/lib/seatSelection'
import { colors, radius, space, type } from '@/theme'

interface Props {
  hall: HallSeat[]
  selected: string[]
  maxSeats: number
  onToggle: (id: string) => void
  notice: string | null
  onFail: () => void
  /** The film's YouTube id; when known, a Play trailer control puts it on the 3D screen. */
  trailerId?: string | null
}

/** The website's three.js auditorium (Room, instanced seats, orbit and seat-view camera) running in a WebView; seats and taps cross as JSON. */
export function Seat3DView({ hall, selected, maxSeats, onToggle, notice, onFail, trailerId }: Props) {
  const web = useRef<WebView>(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<'overview' | 'seat'>('overview')
  const [playing, setPlaying] = useState(false)
  const [anchor, setAnchor] = useState<string | null>(null)
  const send = useCallback((msg: object) => web.current?.injectJavaScript(`window.__seat3d && window.__seat3d(${JSON.stringify(msg)}); true;`), [])

  // A new hall (another show or category) rebuilds the scene.
  const loaded = useRef(false)
  const initial = useRef(selected)
  initial.current = selected
  const boot = useCallback(() => {
    setReady(false)
    send({ type: 'init', seats: hall, selected: initial.current, maxSeats })
  }, [hall, maxSeats, send])
  useEffect(() => {
    if (loaded.current) boot()
  }, [boot])

  useEffect(() => {
    if (ready) send({ type: 'selected', ids: selected })
    if (selected.length === 0 && mode === 'seat') {
      setMode('overview')
      send({ type: 'mode', mode: 'overview' })
    }
  }, [selected, ready, send, mode])

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { type: string; id?: string }
      if (m.type === 'loaded') {
        loaded.current = true
        boot()
      } else if (m.type === 'ready') setReady(true)
      else if (m.type === 'trailer') setPlaying(Boolean((m as { playing?: boolean }).playing))
      else if (m.type === 'toggle' && m.id) onToggle(m.id)
      else if (m.type === 'error') onFail()
    } catch {
      /* ignore */
    }
  }

  const view = (seatId?: string) => {
    const id = seatId ?? anchor ?? selected[selected.length - 1]
    if (!id) return
    setAnchor(id)
    setMode('seat')
    send({ type: 'mode', mode: 'seat', seatId: id })
  }
  const hallView = () => {
    setMode('overview')
    send({ type: 'mode', mode: 'overview' })
  }

  return (
    <View>
      <View style={styles.stage}>
        <WebView
          ref={web}
          originWhitelist={['*']} allowFileAccess={false} mixedContentMode="never"
          source={{ html: sceneHtml, baseUrl: env.siteOrigin }}
          allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
          onMessage={onMessage}
          onError={onFail}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          overScrollMode="never"
          bounces={false}
          setSupportMultipleWindows={false}
          style={styles.web}
          androidLayerType="hardware"
          nestedScrollEnabled
        />
        {!ready ? (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator color={colors.cyan} />
            <Text style={styles.loadingText}>Building the 3D hall…</Text>
          </View>
        ) : null}
        {ready && selected.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => (mode === 'seat' ? hallView() : view())} style={styles.switch}>
            {mode === 'seat' ? <LayoutGrid size={16} color={colors.onGold} /> : <Armchair size={16} color={colors.onGold} />}
            <Text style={styles.switchText}>{mode === 'seat' ? 'Change seat · Hall view' : 'View from my seat'}</Text>
          </Pressable>
        ) : null}
        {ready && trailerId ? (
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Stop trailer' : 'Play trailer on the screen'} onPress={() => send({ type: 'trailer', id: playing ? null : trailerId })} style={styles.trailerBtn}>
            {playing ? <Square size={13} color={colors.text} fill={colors.text} /> : <Clapperboard size={15} color={colors.text} />}
            <Text style={styles.trailerText}>{playing ? 'Stop trailer' : 'Play trailer'}</Text>
          </Pressable>
        ) : null}
        {notice ? (
          <View style={styles.notice} pointerEvents="none">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.modes}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === 'overview' }} onPress={hallView} style={[styles.mode, mode === 'overview' && styles.modeOn]}>
          <LayoutGrid size={18} color={colors.cyan} />
          <View style={{ flex: 1 }}>
            <Text style={styles.modeTitle}>Hall view</Text>
            <Text style={styles.modeSub}>Tap seats to choose</Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === 'seat', disabled: selected.length === 0 }} disabled={selected.length === 0} onPress={() => view()} style={[styles.mode, mode === 'seat' && styles.modeOn, selected.length === 0 && { opacity: 0.5 }]}>
          <Armchair size={18} color={colors.cyan} />
          <View style={{ flex: 1 }}>
            <Text style={styles.modeTitle}>My seat view</Text>
            <Text style={styles.modeSub}>{selected.length === 0 ? 'Choose a seat first' : 'See the screen from it'}</Text>
          </View>
        </Pressable>
      </View>

      <View style={styles.controls}>
        <Text style={styles.hint}>{selected.length === 0 ? 'Drag to look around, pinch to zoom, tap a seat to choose it.' : mode === 'seat' ? 'Drag to look around.' : 'Tap your chosen seat (or ✕ below) to remove it.'}</Text>
        <View style={styles.zoom}>
          {[
            { icon: <Plus size={16} color={colors.text} />, on: () => send({ type: 'zoom', dir: 1 }), label: 'Zoom in' },
            { icon: <Minus size={16} color={colors.text} />, on: () => send({ type: 'zoom', dir: -1 }), label: 'Zoom out' },
            { icon: <RotateCcw size={16} color={colors.text} />, on: () => send({ type: 'reset' }), label: 'Reset view' },
          ].map((b) => (
            <Pressable key={b.label} accessibilityRole="button" accessibilityLabel={b.label} onPress={b.on} style={styles.zbtn}>
              {b.icon}
            </Pressable>
          ))}
        </View>
      </View>

      {selected.length > 0 ? (
        <View style={styles.picker}>
          <Text style={styles.pickerLabel}>Your seats</Text>
          {selected.map((id) => (
            <View key={id} style={[styles.pick, mode === 'seat' && anchor === id && styles.pickOn]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`View the screen from seat ${seatName(id)}`} onPress={() => view(id)} style={styles.pickView}>
                <Armchair size={13} color={colors.text} />
                <Text style={styles.pickText}>{seatName(id)}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove seat ${seatName(id)}`} hitSlop={6} onPress={() => onToggle(id)} style={styles.pickX}>
                <X size={13} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  stage: { height: 400, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#081426', borderWidth: 1, borderColor: colors.borderCyan },
  web: { flex: 1, backgroundColor: '#081426' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space[2], backgroundColor: '#081426' },
  loadingText: { ...type.small, color: colors.textMuted },
  switch: { position: 'absolute', bottom: space[3], alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: space[4], height: 38, borderRadius: radius.pill, backgroundColor: colors.gold },
  switchText: { ...type.small, color: colors.onGold, fontWeight: '800' },
  trailerBtn: { position: 'absolute', top: space[3], right: space[3], flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: space[3], height: 36, borderRadius: radius.pill, backgroundColor: 'rgba(40,36,140,0.92)', borderWidth: 1, borderColor: colors.borderViolet },
  trailerText: { ...type.small, color: colors.text, fontWeight: '800' },
  notice: { position: 'absolute', top: space[3], left: space[3], right: space[3], padding: space[2], borderRadius: radius.md, backgroundColor: 'rgba(8,20,38,0.92)', borderWidth: 1, borderColor: colors.borderGold },
  noticeText: { ...type.small, color: colors.text, textAlign: 'center' },
  modes: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  mode: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  modeOn: { borderColor: colors.cyan, backgroundColor: 'rgba(53,208,224,0.12)' },
  modeTitle: { ...type.small, color: colors.text, fontWeight: '800' },
  modeSub: { ...type.tiny, color: colors.textMuted },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[3] },
  hint: { ...type.small, color: colors.textMuted, flex: 1 },
  zoom: { flexDirection: 'row', gap: space[2] },
  zbtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: colors.border },
  picker: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], marginTop: space[3] },
  pickerLabel: { ...type.small, color: colors.textMuted, fontWeight: '700' },
  pick: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.05)' },
  pickOn: { borderColor: colors.gold },
  pickView: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: space[3], paddingVertical: 6 },
  pickText: { ...type.small, color: colors.text, fontWeight: '800' },
  pickX: { paddingHorizontal: space[2], paddingVertical: 6 },
})

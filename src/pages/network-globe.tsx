import { useMemo } from 'react'
import { useReducedMotion } from 'motion/react'
import type { COBEOptions } from 'cobe'
import { Globe } from '@/components/ui/globe'

// Rough spread of where Bittensor miners and validators run; decoration only.
const MARKERS: COBEOptions['markers'] = [
  [6.52, 3.38], [9.08, 7.4], [5.6, -0.19], [-1.29, 36.82], [-26.2, 28.05], [51.51, -0.13], [52.52, 13.4], [48.86, 2.35],
  [40.71, -74.0], [37.77, -122.42], [43.65, -79.38], [-23.55, -46.63], [35.68, 139.69], [37.57, 126.98], [1.35, 103.82],
  [22.32, 114.17], [19.08, 72.88], [25.2, 55.27], [55.75, 37.62], [-33.87, 151.21], [59.33, 18.07], [41.01, 28.98],
].map(([a, b], i) => ({ location: [a, b] as [number, number], size: i < 2 ? 0.07 : 0.04 }))

export default function NetworkGlobe() {
  const reduce = useReducedMotion() ?? false
  const dark = document.documentElement.classList.contains('dark')
  const config = useMemo(
    () => ({
      devicePixelRatio: 2,
      phi: 4.6,
      theta: 0.28,
      mapSamples: 16000,
      markers: MARKERS,
      markerColor: [0.86, 0.08, 0.24] as [number, number, number],
      ...(dark
        ? { dark: 1, diffuse: 1.2, mapBrightness: 4, baseColor: [0.3, 0.3, 0.3] as [number, number, number], glowColor: [0.12, 0.12, 0.12] as [number, number, number] }
        : { dark: 0, diffuse: 0.4, mapBrightness: 1.2, baseColor: [1, 1, 1] as [number, number, number], glowColor: [0.93, 0.93, 0.93] as [number, number, number] }),
    }),
    [dark],
  )
  return <Globe config={config} autoRotate={!reduce} />
}

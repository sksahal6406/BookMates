'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''

interface MapContextValue {
  map: mapboxgl.Map | null
  setMap: (map: mapboxgl.Map | null) => void
  flyTo: (center: [number, number], zoom?: number) => void
}

const MapContext = createContext<MapContextValue | null>(null)

export function MapProvider({ children }: { children: ReactNode }) {
  // The instance is mirrored into state as well as a ref: the ref is what
  // `flyTo` reads (stable across renders), while the state is what the context
  // value exposes — reading a ref during render isn't allowed.
  const [map, setMapState] = useState<mapboxgl.Map | null>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const setMap = (next: mapboxgl.Map | null) => {
    mapRef.current = next
    setMapState(next)
  }

  const flyTo = (center: [number, number], zoom = 13) => {
    mapRef.current?.flyTo({ center, zoom, essential: true })
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [72.5714, 23.0225],
      zoom: 12,
    })

    map.addControl(new mapboxgl.NavigationControl(), 'top-right')
    map.addControl(new mapboxgl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      showUserHeading: true,
    }), 'top-right')

    setMap(map)

    return () => {
      map.remove()
      setMap(null)
    }
  }, [])

  return (
    <MapContext.Provider value={{ map, setMap, flyTo }}>
      <div ref={containerRef} className="w-full h-full" />
      {children}
    </MapContext.Provider>
  )
}

export function useMap() {
  const context = useContext(MapContext)
  if (!context) throw new Error('useMap must be used within MapProvider')
  return context
}
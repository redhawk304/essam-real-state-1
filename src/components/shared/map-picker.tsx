'use client';

import { useEffect, useState, useRef } from 'react';
import { MapPin, Crosshair } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Default center: Damascus, Syria
const DEFAULT_CENTER: [number, number] = [33.5138, 36.2765];
const DEFAULT_ZOOM = 13;

interface MapPickerProps {
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
  onLocationSelect: (lat: number, lng: number, address: string) => void;
}

export function MapPicker({
  latitude,
  longitude,
  address,
  onLocationSelect,
}: MapPickerProps) {
  const [lat, setLat] = useState<number | null>(latitude ?? null);
  const [lng, setLng] = useState<number | null>(longitude ?? null);
  const [searchInput, setSearchInput] = useState(address || '');
  const [mapLoaded, setMapLoaded] = useState(false);
  const [searching, setSearching] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const markerRef = useRef<unknown>(null);

  // Load Leaflet dynamically
  useEffect(() => {
    const loadLeaflet = async () => {
      if (typeof window === 'undefined') return;

      // Import Leaflet CSS
      if (!document.querySelector('link[href*="leaflet"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      // Import Leaflet JS
      const L = await import('leaflet');
      await import('leaflet/dist/leaflet.css');

      // Fix default icon issue in Next.js
      delete (L.Icon.Default.prototype as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      setMapLoaded(true);

      // Initialize map if container exists
      if (mapRef.current && !mapInstanceRef.current) {
        const center: [number, number] =
          lat !== null && lng !== null ? [lat, lng] : DEFAULT_CENTER;

        const map = L.map(mapRef.current).setView(center, DEFAULT_ZOOM);

        // Add OpenStreetMap tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);

        // Add marker if coordinates exist
        if (lat !== null && lng !== null) {
          const marker = L.marker([lat, lng]).addTo(map);
          markerRef.current = marker;
        }

        // Click handler to place marker
        map.on('click', (e: { latlng: { lat: number; lng: number } }) => {
          const { lat: newLat, lng: newLng } = e.latlng;
          setLat(newLat);
          setLng(newLng);

          if (markerRef.current) {
            (markerRef.current as { setLatLng: (ll: [number, number]) => void }).setLatLng([newLat, newLng]);
          } else {
            const marker = L.marker([newLat, newLng]).addTo(map);
            markerRef.current = marker;
          }

          // Reverse geocode
          reverseGeocode(newLat, newLng).then((addr) => {
            setSearchInput(addr);
            onLocationSelect(newLat, newLng, addr);
          });
        });

        mapInstanceRef.current = map;

        // Cleanup on unmount
        return () => {
          map.remove();
          mapInstanceRef.current = null;
          markerRef.current = null;
        };
      }
    };

    loadLeaflet();
  }, []);

  // Update marker when lat/lng change externally
  useEffect(() => {
    if (mapLoaded && lat !== null && lng !== null && mapInstanceRef.current) {
      import('leaflet').then((L) => {
        const map = mapInstanceRef.current as { setView: (c: [number, number], z: number) => void };
        if (!map) return;
        map.setView([lat, lng], DEFAULT_ZOOM);

        if (markerRef.current) {
          (markerRef.current as { setLatLng: (ll: [number, number]) => void }).setLatLng([lat, lng]);
        } else {
          const marker = L.marker([lat, lng]).addTo(map as unknown as import('leaflet').Map);
          markerRef.current = marker;
        }
      });
    }
  }, [lat, lng, mapLoaded]);

  // Search function using Nominatim
  const handleSearch = async () => {
    if (!searchInput.trim()) return;
    setSearching(true);
    try {
      const query = encodeURIComponent(searchInput + ' سوريا');
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1&accept-language=ar`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat: newLat, lng: newLng, display_name } = data[0];
        const parsedLat = parseFloat(newLat);
        const parsedLng = parseFloat(newLng);
        setLat(parsedLat);
        setLng(parsedLng);
        setSearchInput(display_name);
        onLocationSelect(parsedLat, parsedLng, display_name);
      }
    } catch {
      // Silently fail - map search is optional
    } finally {
      setSearching(false);
    }
  };

  // Get current location
  const handleGetCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude: newLat, longitude: newLng } = position.coords;
          setLat(newLat);
          setLng(newLng);
          onLocationSelect(newLat, newLng, searchInput);
        },
        () => {
          // Geolocation denied - silent fail
        }
      );
    }
  };

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`
      );
      const data = await res.json();
      return data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    } catch {
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="size-5" />
          الموقع على الخريطة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="ابحث عن العنوان على الخريطة..."
              className="pr-10"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleSearch}
            disabled={searching}
          >
            <MapPin className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleGetCurrentLocation}
            title="موقعي الحالي"
          >
            <Crosshair className="size-4" />
          </Button>
        </div>

        {/* Map */}
        <div
          ref={mapRef}
          className="w-full h-[300px] md:h-[400px] rounded-lg border overflow-hidden bg-muted z-10"
        />

        {/* Coordinates display */}
        {lat !== null && lng !== null && (
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Label className="text-xs">خط العرض:</Label>
              <Input
                type="number"
                step="0.000001"
                value={lat}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val)) {
                    setLat(val);
                    onLocationSelect(val, lng ?? 0, searchInput);
                  }
                }}
                className="w-32 h-8 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs">خط الطول:</Label>
              <Input
                type="number"
                step="0.000001"
                value={lng}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val)) {
                    setLng(val);
                    onLocationSelect(lat ?? 0, val, searchInput);
                  }
                }}
                className="w-32 h-8 text-xs"
              />
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          انقر على الخريطة أو ابحث عن العنوان لتحديد الموقع
        </p>
      </CardContent>
    </Card>
  );
}

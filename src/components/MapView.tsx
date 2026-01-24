import { ServiceProvider } from '@/types';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

// Separate component for centering logic to keep it clean
const MapController = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

interface MapViewProps {
  providers?: ServiceProvider[];
  userLocation?: { lat: number; lng: number };
  onProviderClick?: (provider: ServiceProvider) => void;
}

export function MapView({ providers = [], userLocation, onProviderClick }: MapViewProps) {
  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [28.6139, 77.2090];

  const userIcon = L.divIcon({
    html: `<div class="relative"><div class="absolute inset-0 w-8 h-8 bg-orange-500/20 rounded-full animate-ping -translate-x-1/2 -translate-y-1/2"></div><div class="relative w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white -translate-x-1/2 -translate-y-1/2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg></div></div>`,
    className: '',
    iconSize: [0, 0],
  });

  const getProviderIcon = (status: 'free' | 'busy') => L.divIcon({
    html: `<div class="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white -translate-x-1/2 -translate-y-1/2 ${status === 'free' ? 'bg-green-600' : 'bg-red-600'
      }"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
    className: '',
    iconSize: [0, 0],
  });

  return (
    <div style={{ height: 'calc(100vh - 180px)', width: '100%' }} className="rounded-xl overflow-hidden border border-border">
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >


        <MapController center={center} />
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>Aapki Location</Popup>
          </Marker>
        )}
        {providers.map((p) => (
          <Marker
            key={p.id}
            position={[p.location.lat, p.location.lng]}
            icon={getProviderIcon(p.status)}
            eventHandlers={{ click: () => onProviderClick?.(p) }}
          >
            <Popup>
              <div className="p-1">
                <p className="font-bold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.area}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

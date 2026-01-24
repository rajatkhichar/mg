import { useEffect } from 'react';
import { useMapEvents, Marker } from 'react-leaflet';
import L from 'leaflet';

// Component to center map when position changes from outside
export const RecenterMap = ({ lat, lng }: { lat: number, lng: number }) => {
    const map = useMapEvents({});
    useEffect(() => {
        map.setView([lat, lng], map.getZoom());
    }, [lat, lng, map]);
    return null;
}

// Draggable marker component
export const LocationMarker = ({ position, setPosition, onDragEnd }: { position: { lat: number, lng: number }, setPosition: (pos: { lat: number, lng: number }) => void, onDragEnd: (pos: { lat: number, lng: number }) => void }) => {
    const map = useMapEvents({
        click(e) {
            setPosition(e.latlng);
        },
    });

    const markerIcon = L.divIcon({
        html: `<div class="relative"><div class="absolute inset-0 w-4 h-4 bg-black/20 rounded-full blur-sm transform translate-y-2"></div><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="#f97316" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="transform -translate-x-1/2 -translate-y-full drop-shadow-lg"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3" fill="white"></circle></svg></div>`,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 40], // Point of the icon which will correspond to marker's location
    });

    return position === null ? null : (
        <Marker
            position={position}
            draggable={true}
            icon={markerIcon}
            eventHandlers={{
                dragend: (e) => {
                    const marker = e.target;
                    const position = marker.getLatLng();
                    onDragEnd(position);
                },
            }}
        />
    );
}

// Helper to fetch address from coordinates
export const fetchAddress = async (lat: number, lng: number) => {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const data = await response.json();
        let addressName = data.display_name;
        if (data.address) {
            const { village, town, city, suburb, state_district } = data.address;
            const mainLoc = village || town || city || suburb;
            if (mainLoc && state_district) {
                addressName = `${mainLoc}, ${state_district}`;
            }
        }
        return addressName || `(${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } catch (e) {
        return `(${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    }
};

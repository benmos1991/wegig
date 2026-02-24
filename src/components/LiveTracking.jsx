import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, MapPin, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import 'leaflet/dist/leaflet.css';

// Custom icons
const createIcon = (emoji, color) => L.divIcon({
  html: `<div style="background: ${color}; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">${emoji}</div>`,
  className: '',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const providerIcon = createIcon('🚗', '#1B5E20');
const destinationIcon = createIcon('📍', '#FF6D00');

export default function LiveTracking({ job, isProvider, onUpdateLocation }) {
  const [providerLocation, setProviderLocation] = useState(job.provider_current_location);
  const [watchId, setWatchId] = useState(null);
  const [eta, setEta] = useState(null);
  const [distance, setDistance] = useState(null);

  // Calculate distance and ETA
  const calculateDistanceAndETA = (from, to) => {
    if (!from || !to) return;
    
    const R = 6371; // Earth radius in km
    const dLat = (to.lat - from.lat) * Math.PI / 180;
    const dLon = (to.lng - from.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const dist = R * c;
    
    setDistance(dist);
    
    // Assume average speed of 30 km/h in city
    const etaMinutes = Math.round((dist / 30) * 60);
    setEta(etaMinutes);
  };

  // Start tracking provider location
  useEffect(() => {
    if (!isProvider || !['in_progress', 'provider_arrived'].includes(job.status)) {
      return;
    }

    if ('geolocation' in navigator) {
      const id = navigator.geolocation.watchPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            updated_at: new Date().toISOString()
          };
          
          setProviderLocation(newLocation);
          onUpdateLocation(newLocation);
        },
        (error) => {
          console.error('Error getting location:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
      
      setWatchId(id);
      
      return () => {
        if (id) {
          navigator.geolocation.clearWatch(id);
        }
      };
    }
  }, [isProvider, job.status, onUpdateLocation]);

  // Update ETA when provider location changes
  useEffect(() => {
    if (providerLocation && job.location) {
      calculateDistanceAndETA(providerLocation, job.location);
    }
  }, [providerLocation, job.location]);

  // Subscribe to location updates for requesters
  useEffect(() => {
    if (!isProvider) {
      setProviderLocation(job.provider_current_location);
    }
  }, [job.provider_current_location, isProvider]);

  if (!providerLocation || !job.location) {
    return null;
  }

  const center = [
    (providerLocation.lat + job.location.lat) / 2,
    (providerLocation.lng + job.location.lng) / 2
  ];

  const pathCoordinates = [
    [providerLocation.lat, providerLocation.lng],
    [job.location.lat, job.location.lng]
  ];

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* ETA Header */}
        <div className="bg-gradient-to-r from-[#1B5E20] to-[#4CAF50] text-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center animate-pulse">
                <Navigation className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm opacity-90">זמן הגעה משוער</p>
                <p className="text-2xl font-bold">{eta || '...'} דקות</p>
              </div>
            </div>
            {distance && (
              <div className="text-left">
                <p className="text-sm opacity-90">מרחק</p>
                <p className="text-xl font-bold">{distance.toFixed(1)} ק"מ</p>
              </div>
            )}
          </div>
        </div>

        {/* Map */}
        <div className="h-80">
          <MapContainer
            center={center}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            
            {/* Route Line */}
            <Polyline
              positions={pathCoordinates}
              color="#1B5E20"
              weight={4}
              opacity={0.7}
              dashArray="10, 10"
            />

            {/* Provider Location */}
            <Marker position={[providerLocation.lat, providerLocation.lng]} icon={providerIcon}>
              <Popup>
                <div className="text-center">
                  <p className="font-semibold">🚗 המבצע</p>
                  <p className="text-xs text-gray-600">בדרך אליך</p>
                </div>
              </Popup>
            </Marker>

            {/* Destination */}
            <Marker position={[job.location.lat, job.location.lng]} icon={destinationIcon}>
              <Popup>
                <div className="text-center">
                  <p className="font-semibold">📍 יעד</p>
                  <p className="text-xs text-gray-600">{job.location.address}</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
        </div>

        {/* Info Bar */}
        <div className="p-3 bg-gray-50 border-t">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Clock className="w-4 h-4" />
              <span>עודכן לאחרונה: {providerLocation.updated_at ? new Date(providerLocation.updated_at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'כעת'}</span>
            </div>
            {isProvider && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const url = `https://www.google.com/maps/dir/?api=1&destination=${job.location.lat},${job.location.lng}`;
                  window.open(url, '_blank');
                }}
              >
                <Navigation className="w-4 h-4 ml-1" />
                ניווט
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
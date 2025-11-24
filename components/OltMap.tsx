import React, { useEffect, useRef, useState } from 'react';
import { OLT } from '../types';
import Spinner from './Spinner';

interface OltMapProps {
  olts: OLT[];
  showAllOlts?: boolean; // New prop to indicate if all OLTs should be shown or just user's
}

// Global interface for Google Maps to avoid TypeScript errors
declare global {
  interface Window {
    initMap: () => void;
    google: any;
  }
}

const OltMap: React.FC<OltMapProps> = ({ olts, showAllOlts = true }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    // Function to initialize the map
    const loadMap = () => {
      if (window.google && window.google.maps) {
        setMapLoaded(true);
        const map = new window.google.maps.Map(mapRef.current!, {
          center: { lat: 37.0902, lng: -95.7129 }, // Center of the US
          zoom: 4,
          mapId: 'DEMO_MAP_ID', // Use a default map ID or replace with your own
        });

        const bounds = new window.google.maps.LatLngBounds();

        olts.forEach((olt) => {
          const position = { lat: olt.latitude, lng: olt.longitude };
          new window.google.maps.Marker({
            position: position,
            map: map,
            title: `${olt.name} (${olt.ipAddress})${olt.resellerId && !showAllOlts ? ` - Reseller OLT` : ''}`,
          });
          bounds.extend(position);
        });

        if (olts.length > 0) {
          map.fitBounds(bounds);
        } else {
          // If no OLTs, center map to a default location or previously known location
          map.setCenter({ lat: 37.0902, lng: -95.7129 });
          map.setZoom(4);
        }
      } else {
        // If Google Maps API is not yet loaded, try again or set error
        console.warn('Google Maps API not loaded. Retrying...');
        if (!mapLoaded) { // Only set error if it failed to load initially
           setMapError('Google Maps API failed to load. Please check your network or API key.');
        }
      }
    };

    // Define initMap globally, as it's called by the Google Maps script
    window.initMap = () => {
      setMapLoaded(true);
      loadMap();
    };

    // Check if the API is already loaded (e.g., if this component re-renders)
    if (window.google && window.google.maps && !mapLoaded) {
      loadMap();
    }
  }, [olts, mapLoaded, showAllOlts]);

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">OLT Locations</h2>
      <div className="w-full h-96 bg-gray-200 rounded-md relative overflow-hidden" aria-label="Map displaying OLT locations">
        {!mapLoaded && !mapError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 z-10 p-4">
            <Spinner />
            <p className="mt-2 text-gray-600 text-center">Loading map...</p>
            <p className="mt-1 text-gray-500 text-xs text-center">
              Ensure the Google Maps JavaScript API script is correctly loaded in index.html.
            </p>
          </div>
        )}
        {mapError && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-50 text-red-700 p-4 z-10 rounded-md" role="alert">
            <p className="text-center">{mapError}</p>
          </div>
        )}
        <div ref={mapRef} className="w-full h-full" role="application" aria-hidden={!mapLoaded} />
      </div>
    </div>
  );
};

export default OltMap;
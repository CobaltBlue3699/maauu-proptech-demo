'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type MapMarker = {
  name: string;
  category: string;
  lat: number;
  lng: number;
};

export type MapData = {
  center: { lat: number; lng: number };
  districtName: string;
  markers: MapMarker[];
};

const CATEGORY_COLOR: Record<string, string> = {
  交通: '#2563eb',
  教育: '#7c3aed',
  醫療: '#dc2626',
  購物: '#d97706',
  公園綠地: '#16a34a',
};

function dot(color: string, ring = false) {
  return L.divIcon({
    className: '',
    html: `<span style="display:inline-block;width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 0 0 1px rgba(0,0,0,.25)${
      ring ? ';outline:3px solid ' + color + '55' : ''
    }"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function Recenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], 14, { animate: true });
  }, [center.lat, center.lng, map]);
  return null;
}

export default function DistrictMap({ data }: { data: MapData | null }) {
  // 預設視角：大台北
  const initialCenter = data?.center ?? { lat: 25.05, lng: 121.5 };

  return (
    <div className="h-full w-full overflow-hidden rounded-xl border border-neutral-200">
      <MapContainer
        center={[initialCenter.lat, initialCenter.lng]}
        zoom={data ? 14 : 11}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {data && (
          <>
            <Recenter center={data.center} />
            <Circle
              center={[data.center.lat, data.center.lng]}
              radius={1200}
              pathOptions={{ color: '#0f766e', fillColor: '#14b8a6', fillOpacity: 0.08, weight: 1 }}
            />
            <Marker position={[data.center.lat, data.center.lng]} icon={dot('#0f766e', true)}>
              <Popup>
                <b>{data.districtName}</b>
                <br />
                行政區中心
              </Popup>
            </Marker>
            {data.markers.map((m, i) => (
              <Marker key={i} position={[m.lat, m.lng]} icon={dot(CATEGORY_COLOR[m.category] ?? '#64748b')}>
                <Popup>
                  <b>{m.name}</b>
                  <br />
                  {m.category}
                </Popup>
              </Marker>
            ))}
          </>
        )}
      </MapContainer>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { PRIORITY_META } from '../../utils/constants';

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function ComplaintMap({
  complaints = [],
  divisions = [],
  showDivisions = true,
  heightClass = 'h-[540px]',
  defaultCenter = [20.2961, 85.8245],
  defaultZoom = 7,
  onSelectLocation = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: defaultZoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (onSelectLocation) {
      map.on('click', (e) => {
        onSelectLocation(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    if (showDivisions) {
      divisions.forEach((d) => {
        if (d.latitude == null || d.longitude == null) return;
        const marker = L.marker([d.latitude, d.longitude], {
          icon: L.divIcon({
            className: 'custom-division-marker',
            html: `<div style="width:14px;height:14px;background:#0b1f33;border:2px solid #ffffff;border-radius:3px;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
        });
        marker.bindPopup(
          `<div style="min-width:190px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#2563eb;">Electricity Division</div>
            <div style="font-weight:700;color:#0b1f33;margin-top:2px;">${escapeHtml(d.name)}</div>
            <div style="font-size:12px;color:#475569;margin-top:2px;">Code: ${escapeHtml(d.code)} · ${escapeHtml(d.district)}</div>
            ${d.is_sample_location ? '<div style="font-size:10px;color:#b45309;margin-top:4px;font-weight:600;">Sample coordinates (Demo)</div>' : ''}
          </div>`
        );
        marker.addTo(group);
        bounds.push([d.latitude, d.longitude]);
      });
    }

    complaints.forEach((c) => {
      if (c.latitude == null || c.longitude == null) return;
      const meta = PRIORITY_META[c.priority] || PRIORITY_META[3];
      const radius = c.priority === 0 ? 11 : c.priority === 1 ? 9 : 7;
      const marker = L.circleMarker([c.latitude, c.longitude], {
        radius,
        color: '#ffffff',
        weight: 2,
        fillColor: meta.hex,
        fillOpacity: 0.9,
      });

      const detailLink =
        c.can_view_details && c.id
          ? `<a href="/complaints/${c.id}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#1d4ed8;text-decoration:underline;">View full details →</a>`
          : '';

      marker.bindPopup(
        `<div style="min-width:210px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-family:monospace;font-size:11px;font-weight:700;color:#1d4ed8;">${escapeHtml(c.reference_number)}</span>
            <span style="font-size:10px;font-weight:700;color:${meta.hex};">${escapeHtml(meta.label)}</span>
          </div>
          <div style="font-weight:700;color:#0b1f33;margin-top:4px;">${escapeHtml(c.category)}</div>
          <div style="font-size:12px;color:#334e68;margin-top:2px;">${escapeHtml(c.location_text)}</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;">Status: <strong>${escapeHtml(c.status)}</strong> · ${escapeHtml(c.district)}</div>
          ${c.is_sample_data ? '<div style="font-size:10px;color:#b45309;margin-top:3px;font-weight:600;">Sample Data Marker</div>' : ''}
          ${detailLink}
        </div>`
      );
      marker.addTo(group);
      bounds.push([c.latitude, c.longitude]);
    });

    if (bounds.length > 0 && !onSelectLocation) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [complaints, divisions, showDivisions, onSelectLocation]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-card border border-slate-200 ${heightClass}`}
    />
  );
}

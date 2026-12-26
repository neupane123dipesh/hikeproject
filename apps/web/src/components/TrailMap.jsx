import { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Layer, Marker, NavigationControl, Popup, Source } from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import { WAYPOINT_TYPE_LABELS, haversineKm } from '@trail-atlas/shared';
import Icon from './Icons';
import { useTheme } from '../hooks/useTheme';

const MAP_STYLES = {
  streets: {
    label: 'Streets',
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  },
  terrain: {
    label: 'Terrain',
    style: {
      version: 8,
      sources: {
        opentopomap: {
          type: 'raster',
          tiles: ['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          maxzoom: 17,
          attribution:
            'Map data © OpenStreetMap contributors, SRTM | Map style © OpenTopoMap (CC-BY-SA)',
        },
      },
      layers: [{ id: 'opentopomap', type: 'raster', source: 'opentopomap' }],
    },
  },
  satellite: {
    label: 'Satellite',
    style: {
      version: 8,
      sources: {
        esri: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: 'Tiles © Esri',
        },
      },
      layers: [{ id: 'esri', type: 'raster', source: 'esri' }],
    },
  },
  dark: {
    label: 'Dark',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  },
};

const WAYPOINT_ICONS = {
  viewpoint: 'camera',
  summit: 'mountain',
  camp: 'flag',
  pass: 'elevation',
  water: 'info',
  village: 'map-pin',
  teahouse: 'map-pin',
  parking: 'map',
  landmark: 'flag',
  hazard: 'alert',
};

function getTrailPoints(trail) {
  if (trail?.coordinates?.length) {
    return trail.coordinates.map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));
  }
  if (trail?.startLocation?.coordinates?.length === 2) {
    const [longitude, latitude] = trail.startLocation.coordinates;
    return [{ latitude, longitude }];
  }
  return [];
}

export default function TrailMap({
  trails = [],
  trail = null,
  height = 440,
  interactive = true,
  livePosition = null,
  track = [],
}) {
  const { theme } = useTheme();
  const [styleKey, setStyleKey] = useState(null);
  const [activeWaypoint, setActiveWaypoint] = useState(null);
  const mapRef = useRef(null);
  const lastFollowRef = useRef(null);

  const points = useMemo(() => {
    if (trail) return getTrailPoints(trail);
    return trails
      .map((item) => getTrailPoints(item)[0])
      .filter(Boolean);
  }, [trail, trails]);

  const activeStyleKey = styleKey || (theme === 'dark' ? 'dark' : 'streets');
  const activeStyle = MAP_STYLES[activeStyleKey] || MAP_STYLES.streets;

  const hasLive = livePosition && Number.isFinite(Number(livePosition.latitude)) && Number.isFinite(Number(livePosition.longitude));
  const longitude = hasLive ? Number(livePosition.longitude) : points[0]?.longitude ?? 85.324;
  const latitude = hasLive ? Number(livePosition.latitude) : points[0]?.latitude ?? 27.7172;

  useEffect(() => {
    if (!hasLive) return;
    const last = lastFollowRef.current;
    const moved = last ? haversineKm(last.latitude, last.longitude, latitude, longitude) ?? 0 : Infinity;
    if (moved < 0.08) return;
    lastFollowRef.current = { latitude, longitude };
    const map = mapRef.current?.getMap?.();
    if (map?.easeTo) {
      map.easeTo({
        center: [longitude, latitude],
        zoom: Math.max(map.getZoom?.() ?? 13.2, 13.2),
        duration: 900,
        essential: true,
      });
    }
  }, [hasLive, latitude, longitude]);
  const trackLine = track.length > 1
    ? {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: track.map((point) => [point.longitude, point.latitude]),
        },
      }
    : null;
  const line = trail?.coordinates?.length
    ? {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: trail.coordinates.map((point) => [point.longitude, point.latitude]),
        },
      }
    : null;

  const start = points[0];
  const end = points[points.length - 1];
  const waypoints = trail?.waypoints || [];

  return (
    <div className="map-shell" style={{ height }}>
      <Map
        ref={mapRef}
        key={`${points[0]?.longitude ?? 'empty'}-${points[0]?.latitude ?? 'empty'}-${trail?._id || 'list'}-${hasLive ? 'live' : 'trail'}`}
        mapLib={maplibregl}
        initialViewState={{
          longitude,
          latitude,
          zoom: hasLive ? 13.5 : trail ? 11.5 : 6.6,
        }}
        interactive={interactive}
        style={{ width: '100%', height: '100%' }}
        mapStyle={activeStyle.style}
        onClick={() => setActiveWaypoint(null)}
      >
        <NavigationControl position="top-right" showCompass={false} />

        {trackLine ? (
          <Source id="live-track" type="geojson" data={trackLine}>
            <Layer
              id="live-track-outline"
              type="line"
              paint={{ 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.8 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
            <Layer
              id="live-track-layer"
              type="line"
              paint={{ 'line-color': '#e9b44c', 'line-width': 4 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
          </Source>
        ) : null}


        {line && (
          <Source id="trail-line" type="geojson" data={line}>
            <Layer
              id="trail-line-outline"
              type="line"
              paint={{ 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.85 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
            <Layer
              id="trail-line-layer"
              type="line"
              paint={{ 'line-color': '#c96f48', 'line-width': 4 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
          </Source>
        )}

        {!trail &&
          trails.map((item) => {
            const point = getTrailPoints(item)[0];
            if (!point) return null;
            return (
              <Marker key={item._id} longitude={point.longitude} latitude={point.latitude} anchor="bottom">
                <span className="map-marker" title={item.name}>
                  <Icon name="map-pin" size={24} />
                </span>
              </Marker>
            );
          })}

        {hasLive ? (
          <Marker longitude={Number(livePosition.longitude)} latitude={Number(livePosition.latitude)} anchor="center">
            <span className="map-live-marker" title="Your live location">
              <span className="map-live-pulse" />
              <Icon name="navigation" size={17} />
            </span>
          </Marker>
        ) : null}

        {trail && start && (
          <>
            <Marker longitude={start.longitude} latitude={start.latitude} anchor="bottom">
              <span className="map-marker map-marker-start" title="Trail start">
                <Icon name="map-pin" size={26} />
              </span>
            </Marker>
            {points.length > 1 && (
              <Marker longitude={end.longitude} latitude={end.latitude} anchor="bottom">
                <span className="map-marker map-marker-end" title="Trail end">
                  <Icon name="flag" size={20} />
                </span>
              </Marker>
            )}
            {waypoints.map((waypoint, index) => (
              <Marker
                key={`${waypoint.name}-${waypoint.latitude}-${waypoint.longitude}-${index}`}
                longitude={Number(waypoint.longitude)}
                latitude={Number(waypoint.latitude)}
                anchor="center"
              >
                <button
                  type="button"
                  className={`map-waypoint waypoint-${waypoint.type || 'landmark'}`}
                  title={`${waypoint.name} · ${WAYPOINT_TYPE_LABELS[waypoint.type] || 'Waypoint'}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveWaypoint(waypoint);
                  }}
                >
                  <Icon name={WAYPOINT_ICONS[waypoint.type] || 'map-pin'} size={15} />
                </button>
              </Marker>
            ))}
            {activeWaypoint ? (
              <Popup
                longitude={Number(activeWaypoint.longitude)}
                latitude={Number(activeWaypoint.latitude)}
                anchor="top"
                offset={14}
                closeButton={false}
                closeOnClick={false}
                onClose={() => setActiveWaypoint(null)}
                className="waypoint-popup"
              >
                <strong>{activeWaypoint.name}</strong>
                <span>
                  {WAYPOINT_TYPE_LABELS[activeWaypoint.type] || 'Waypoint'}
                  {activeWaypoint.elevation ? ` · ${activeWaypoint.elevation} m` : ''}
                </span>
                {activeWaypoint.description ? <p>{activeWaypoint.description}</p> : null}
              </Popup>
            ) : null}
          </>
        )}
      </Map>
      <div className="map-style-switcher" role="group" aria-label="Map style">
        {Object.entries(MAP_STYLES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            className={activeStyleKey === key ? 'is-active' : ''}
            onClick={() => setStyleKey(key)}
            aria-pressed={activeStyleKey === key}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

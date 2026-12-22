import { useMemo } from 'react';
import Map, { Layer, Marker, NavigationControl, Source } from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import Icon from './Icons';

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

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

export default function TrailMap({ trails = [], trail = null, height = 440, interactive = true }) {
  const points = useMemo(() => {
    if (trail) return getTrailPoints(trail);
    return trails
      .map((item) => getTrailPoints(item)[0])
      .filter(Boolean);
  }, [trail, trails]);

  if (!points.length) {
    return (
      <div className="map-shell map-empty" style={{ height }}>
        <Icon name="map" size={34} />
        <strong>Map preview coming soon</strong>
        <span>Add a start coordinate to see this route on the map.</span>
      </div>
    );
  }

  const longitude = points[0].longitude;
  const latitude = points[0].latitude;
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

  return (
    <div className="map-shell" style={{ height }}>
      <Map
        key={`${longitude}-${latitude}-${trail?._id || 'list'}`}
        mapLib={maplibregl}
        initialViewState={{
          longitude,
          latitude,
          zoom: trail ? 11.5 : 6.6,
        }}
        interactive={interactive}
        style={{ width: '100%', height: '100%' }}
        mapStyle={MAP_STYLE}
      >
        <NavigationControl position="top-right" showCompass={false} />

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

        {trail && (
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
          </>
        )}
      </Map>
    </div>
  );
}

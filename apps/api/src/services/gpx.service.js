function escapeXml(value) {
  return String(value ?? '').replace(
    /[<>&'"]/g,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;',
      })[character],
  );
}

function trailPoints(trail) {
  if (trail.coordinates?.length) {
    return trail.coordinates
      .map((point) => ({
        latitude: Number(point.latitude),
        longitude: Number(point.longitude),
        elevation:
          point.elevation === null || point.elevation === undefined
            ? null
            : Number(point.elevation),
      }))
      .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
  }
  if (trail.startLocation?.coordinates?.length === 2) {
    const [longitude, latitude] = trail.startLocation.coordinates;
    return [{ latitude: Number(latitude), longitude: Number(longitude), elevation: null }];
  }
  return [];
}

export function buildGpx(trail) {
  const points = trailPoints(trail);
  const waypoints = Array.isArray(trail.waypoints) ? trail.waypoints : [];
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="TrailAtlas" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <metadata>',
    `    <name>${escapeXml(trail.name)}</name>`,
  ];

  if (trail.summary) lines.push(`    <desc>${escapeXml(trail.summary)}</desc>`);
  lines.push(`    <time>${new Date().toISOString()}</time>`, '  </metadata>');

  for (const waypoint of waypoints) {
    if (!Number.isFinite(Number(waypoint.latitude)) || !Number.isFinite(Number(waypoint.longitude))) {
      continue;
    }
    lines.push(
      `  <wpt lat="${Number(waypoint.latitude).toFixed(6)}" lon="${Number(waypoint.longitude).toFixed(6)}">`,
    );
    if (Number.isFinite(Number(waypoint.elevation)) && waypoint.elevation !== null) {
      lines.push(`    <ele>${Number(waypoint.elevation)}</ele>`);
    }
    lines.push(`    <name>${escapeXml(waypoint.name)}</name>`);
    if (waypoint.description) lines.push(`    <desc>${escapeXml(waypoint.description)}</desc>`);
    if (waypoint.type) lines.push(`    <type>${escapeXml(waypoint.type)}</type>`);
    lines.push('  </wpt>');
  }

  if (points.length) {
    lines.push('  <trk>', `    <name>${escapeXml(trail.name)}</name>`, '    <trkseg>');
    for (const point of points) {
      lines.push(
        `      <trkpt lat="${point.latitude.toFixed(6)}" lon="${point.longitude.toFixed(6)}">`,
      );
      if (Number.isFinite(point.elevation) && point.elevation !== null) {
        lines.push(`        <ele>${point.elevation}</ele>`);
      }
      lines.push('      </trkpt>');
    }
    lines.push('    </trkseg>', '  </trk>');
  }

  lines.push('</gpx>', '');
  return lines.join('\n');
}

import { getDatabaseStatus } from '../config/database.js';

export function getHealthStatus() {
  const database = getDatabaseStatus();
  return {
    status: 'ok',
    service: 'TrailAtlas API',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database,
  };
}

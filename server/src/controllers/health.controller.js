import { getDBStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { formatIST } from '../utils/dateRange.js';

export function getHealth(_req, res) {
  const dbStatus = getDBStatus();
  const isHealthy = dbStatus === 'connected';

  return sendSuccess(
    res,
    {
      status: isHealthy ? 'ok' : 'degraded',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestampIST: formatIST(new Date()),
      database: dbStatus,
    },
    undefined,
    isHealthy ? 200 : 503
  );
}

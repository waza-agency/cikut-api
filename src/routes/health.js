const express = require('express');
const router = express.Router();
const { checkHealth, getTableCounts } = require('../config/database');

/**
 * GET /api/health/db
 * Database health check endpoint
 * Returns connection status, latency, pool statistics, and table counts
 */
router.get('/db', async (req, res) => {
  try {
    const start = Date.now();

    // Get database health
    const health = await checkHealth();

    // Get table counts
    const tableCounts = await getTableCounts();

    const responseTime = Date.now() - start;

    // Determine overall status
    const isHealthy = health.status === 'healthy';

    const response = {
      status: isHealthy ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      database: {
        status: health.status,
        latency: health.latency,
        responseTime,
      },
      pool: health.pool || {},
      tables: tableCounts,
    };

    // Include error details if unhealthy
    if (!isHealthy && health.error) {
      response.error = health.error;
    }

    // Return appropriate status code
    const statusCode = isHealthy ? 200 : 503;
    return res.status(statusCode).json(response);
  } catch (error) {
    console.error('Health check error:', error);

    return res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      database: {
        status: 'unhealthy',
        error: error.message,
      },
    });
  }
});

/**
 * GET /api/health
 * General application health check
 */
router.get('/', async (req, res) => {
  try {
    const health = await checkHealth();
    const isHealthy = health.status === 'healthy';

    const response = {
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        used: process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal,
        external: process.memoryUsage().external,
      },
      database: {
        status: health.status,
        latency: health.latency,
      },
    };

    const statusCode = isHealthy ? 200 : 503;
    return res.status(statusCode).json(response);
  } catch (error) {
    console.error('Health check error:', error);

    return res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      error: error.message,
    });
  }
});

module.exports = router;

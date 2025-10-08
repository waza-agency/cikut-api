const { Pool } = require('pg');

// Connection pool configuration for handling continuous recording data
const poolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'recording_app_db',
  user: process.env.DB_USER || 'app_user',
  password: process.env.DB_PASSWORD,

  // Connection pool settings
  max: parseInt(process.env.DB_POOL_MAX || '30', 10), // Maximum number of connections
  min: parseInt(process.env.DB_POOL_MIN || '10', 10), // Minimum idle connections
  idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000', 10), // 30 seconds
  connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '5000', 10), // 5 seconds

  // Enable keep-alive for long-running connections (continuous recording)
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,

  // Statement timeout to prevent long-running queries
  statement_timeout: parseInt(process.env.DB_STATEMENT_TIMEOUT || '30000', 10),

  // Query timeout
  query_timeout: parseInt(process.env.DB_QUERY_TIMEOUT || '30000', 10),
};

// Create connection pool
const pool = new Pool(poolConfig);

// Pool event handlers
pool.on('connect', (client) => {
  console.log('New client connected to database pool');
});

pool.on('acquire', (client) => {
  console.log('Client acquired from pool');
});

pool.on('remove', (client) => {
  console.log('Client removed from pool');
});

pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing database pool...');
  await pool.end();
  console.log('Database pool closed');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing database pool...');
  await pool.end();
  console.log('Database pool closed');
  process.exit(0);
});

// Health check function
async function checkHealth() {
  const start = Date.now();
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();

    const latency = Date.now() - start;

    return {
      status: 'healthy',
      latency,
      pool: {
        total: pool.totalCount,
        idle: pool.idleCount,
        waiting: pool.waitingCount,
      },
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message,
      latency: Date.now() - start,
    };
  }
}

// Get table counts for monitoring
async function getTableCounts() {
  const query = `
    SELECT
      schemaname,
      tablename,
      n_live_tup as row_count
    FROM pg_stat_user_tables
    WHERE schemaname = 'public'
    ORDER BY tablename;
  `;

  try {
    const result = await pool.query(query);
    return result.rows.reduce((acc, row) => {
      acc[row.tablename] = parseInt(row.row_count, 10);
      return acc;
    }, {});
  } catch (error) {
    console.error('Error fetching table counts:', error);
    return {};
  }
}

module.exports = {
  pool,
  checkHealth,
  getTableCounts,
};

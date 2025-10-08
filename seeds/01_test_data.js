/**
 * Seed file: Test data for development environment
 * Creates sample users, recordings, transcripts, and related data
 */

const bcrypt = require('bcryptjs');

exports.seed = async function (knex) {
  // Delete existing data in reverse order of dependencies
  await knex('audit_logs').del();
  await knex('sessions').del();
  await knex('knowledge_base').del();
  await knex('events').del();
  await knex('commitments').del();
  await knex('transcripts').del();
  await knex('recordings').del();
  await knex('users').del();

  // Hash passwords for test users
  const password1 = await bcrypt.hash('password123', 10);
  const password2 = await bcrypt.hash('testpass456', 10);

  // Insert test users
  const users = await knex('users')
    .insert([
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'alice@example.com',
        password_hash: password1,
        email_verified: true,
        created_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        email: 'bob@example.com',
        password_hash: password2,
        email_verified: false,
        created_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      },
    ])
    .returning('*');

  // Insert test recordings
  const recordings = await knex('recordings')
    .insert([
      {
        id: '00000000-0000-0000-0000-000000000101',
        stream_id: 'stream-2025-001',
        user_id: '00000000-0000-0000-0000-000000000001',
        file_path: '/recordings/2025/01/stream-2025-001.webm',
        duration: 3600,
        status: 'stopped',
        created_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      },
      {
        id: '00000000-0000-0000-0000-000000000102',
        stream_id: 'stream-2025-002',
        user_id: '00000000-0000-0000-0000-000000000001',
        file_path: '/recordings/2025/01/stream-2025-002.webm',
        duration: 1800,
        status: 'stopped',
        created_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      },
      {
        id: '00000000-0000-0000-0000-000000000103',
        stream_id: 'stream-2025-003',
        user_id: '00000000-0000-0000-0000-000000000002',
        file_path: null,
        duration: 600,
        status: 'started',
        created_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      },
    ])
    .returning('*');

  // Insert test transcripts
  await knex('transcripts').insert([
    {
      id: '00000000-0000-0000-0000-000000000201',
      recording_id: '00000000-0000-0000-0000-000000000101',
      content:
        'Welcome to our team meeting. Today we will discuss the Q1 roadmap and priorities. We need to finalize the feature list by end of week.',
      language: 'en',
      confidence_score: 0.95,
      timestamps: JSON.stringify([
        { word: 'Welcome', start: 0.0, end: 0.5 },
        { word: 'to', start: 0.5, end: 0.7 },
        { word: 'our', start: 0.7, end: 0.9 },
        { word: 'team', start: 0.9, end: 1.2 },
        { word: 'meeting', start: 1.2, end: 1.7 },
      ]),
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
    {
      id: '00000000-0000-0000-0000-000000000202',
      recording_id: '00000000-0000-0000-0000-000000000102',
      content: 'Following up on action items from last week. The database migration is complete.',
      language: 'en',
      confidence_score: 0.92,
      timestamps: JSON.stringify([
        { word: 'Following', start: 0.0, end: 0.6 },
        { word: 'up', start: 0.6, end: 0.8 },
      ]),
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
  ]);

  // Insert test commitments
  await knex('commitments').insert([
    {
      id: '00000000-0000-0000-0000-000000000301',
      recording_id: '00000000-0000-0000-0000-000000000101',
      content: 'Finalize Q1 feature list',
      due_date: knex.raw("NOW() + INTERVAL '5 days'"),
      status: 'pending',
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
    {
      id: '00000000-0000-0000-0000-000000000302',
      recording_id: '00000000-0000-0000-0000-000000000102',
      content: 'Complete database migration',
      status: 'completed',
      completed_at: knex.fn.now(),
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
  ]);

  // Insert test events
  await knex('events').insert([
    {
      id: '00000000-0000-0000-0000-000000000401',
      recording_id: '00000000-0000-0000-0000-000000000101',
      title: 'Q1 Planning Meeting',
      description: 'Quarterly planning session for Q1 2025',
      start_time: knex.raw("NOW() + INTERVAL '7 days'"),
      end_time: knex.raw("NOW() + INTERVAL '7 days 1 hour'"),
      google_calendar_id: null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
    {
      id: '00000000-0000-0000-0000-000000000402',
      recording_id: '00000000-0000-0000-0000-000000000101',
      title: 'Feature Review',
      description: 'Review of proposed features for Q1',
      start_time: knex.raw("NOW() + INTERVAL '3 days'"),
      end_time: knex.raw("NOW() + INTERVAL '3 days 30 minutes'"),
      google_calendar_id: 'gcal_abc123xyz',
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
  ]);

  // Insert test knowledge base entries
  // Note: In production, vector_embedding would be generated by an AI model
  await knex('knowledge_base').insert([
    {
      id: '00000000-0000-0000-0000-000000000501',
      content: 'PostgreSQL is a powerful open-source relational database system.',
      metadata: JSON.stringify({
        source: 'documentation',
        tags: ['database', 'postgresql'],
        category: 'technology',
      }),
      vector_embedding: null, // Would be populated by embedding service
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
    {
      id: '00000000-0000-0000-0000-000000000502',
      content: 'Knex.js is a SQL query builder for Node.js that supports multiple databases.',
      metadata: JSON.stringify({
        source: 'documentation',
        tags: ['database', 'nodejs', 'knex'],
        category: 'technology',
      }),
      vector_embedding: null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    },
  ]);

  // Insert test sessions
  await knex('sessions').insert([
    {
      id: '00000000-0000-0000-0000-000000000601',
      user_id: '00000000-0000-0000-0000-000000000001',
      refresh_token: 'test_refresh_token_alice_12345',
      ip_address: '192.168.1.100',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
      expires_at: knex.raw("NOW() + INTERVAL '30 days'"),
      revoked: false,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
      last_used_at: knex.fn.now(),
    },
  ]);

  // Insert test audit logs
  await knex('audit_logs').insert([
    {
      id: '00000000-0000-0000-0000-000000000701',
      event_type: 'user_created',
      user_id: null,
      entity_type: 'user',
      entity_id: '00000000-0000-0000-0000-000000000001',
      ip_address: '192.168.1.100',
      description: 'User account created',
      new_values: JSON.stringify({
        email: 'alice@example.com',
        email_verified: false,
      }),
      gdpr_relevant: true,
      legal_basis: 'consent',
      created_at: knex.fn.now(),
    },
    {
      id: '00000000-0000-0000-0000-000000000702',
      event_type: 'recording_created',
      user_id: '00000000-0000-0000-0000-000000000001',
      entity_type: 'recording',
      entity_id: '00000000-0000-0000-0000-000000000101',
      ip_address: '192.168.1.100',
      description: 'New recording session started',
      new_values: JSON.stringify({
        stream_id: 'stream-2025-001',
        status: 'started',
      }),
      gdpr_relevant: true,
      legal_basis: 'consent',
      created_at: knex.fn.now(),
    },
  ]);

  console.log('✓ Test data seeded successfully');
};

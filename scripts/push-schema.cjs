// One-off script: pushes supabase/schema.sql to the new Supabase project,
// statement by statement so failures identify the exact statement.
const { Client } = require('pg');
const fs = require('fs');

const REGION = 'ap-northeast-1';

function splitStatements(sql) {
  const stmts = [];
  let cur = '';
  let inDollar = false;
  const lines = sql.split('\n');
  for (const line of lines) {
    if (/^\s*--/.test(line)) continue;
    cur += line + '\n';
    if (line.includes('$$')) inDollar = !inDollar;
    if (!inDollar && line.trim().endsWith(';')) {
      if (cur.trim()) stmts.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) stmts.push(cur.trim());
  return stmts;
}

(async () => {
  const rawUrl = process.env.SUPABASE_URL || process.env.SUPABASE_URL_2 || '';
  const ref =
    process.env.SUPABASE_DB_REF ||
    (rawUrl ? rawUrl.replace(/^https?:\/\//, '').replace(/\.supabase\.co.*$/, '') : '');
  const password = process.env.SUPABASE_DB_PASSWORD;

  const missing = [];
  if (!ref) missing.push('SUPABASE_URL (or SUPABASE_DB_REF)');
  if (!password) missing.push('SUPABASE_DB_PASSWORD');
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  const caPath = process.env.SUPABASE_DB_SSL_CA;
  const ssl = caPath
    ? { rejectUnauthorized: true, ca: fs.readFileSync(caPath, 'utf8') }
    : { rejectUnauthorized: true };

  if (!process.argv.includes('--confirm-destructive-reset') || process.env.ALLOW_SCHEMA_RESET !== '1') {
    console.error(
      'Refusing to drop public schema without both ALLOW_SCHEMA_RESET=1 and --confirm-destructive-reset.'
    );
    process.exit(1);
  }

  const client = new Client({
    host: `aws-0-${REGION}.pooler.supabase.com`,
    port: 6543,
    user: `postgres.${ref}`,
    password,
    database: 'postgres',
    ssl,
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  console.log('[v0] connected');

  // Wipe any pre-existing objects in public only when explicitly confirmed,
  // then restore least-privilege schema grants (service_role only).
  console.log('[v0] dropping existing public schema...');
  await client.query('drop schema public cascade;');
  await client.query('create schema public;');
  await client.query('grant usage on schema public to anon, authenticated, service_role;');
  await client.query('grant all on schema public to service_role;');
  await client.query('alter default privileges in schema public grant all on tables to service_role;');
  await client.query('alter default privileges in schema public grant all on functions to service_role;');
  await client.query('alter default privileges in schema public revoke all on tables from public, anon, authenticated;');
  await client.query('alter default privileges in schema public revoke all on functions from public, anon, authenticated;');
  console.log('[v0] public schema reset');

  const sql = fs.readFileSync('supabase/schema.sql', 'utf8');
  const stmts = splitStatements(sql);
  console.log(`[v0] ${stmts.length} statements`);
  for (let i = 0; i < stmts.length; i++) {
    const s = stmts[i];
    const label = s.split('\n')[0].slice(0, 70);
    try {
      await client.query(s);
      console.log(`[v0] ok  #${i}: ${label}`);
    } catch (e) {
      console.log(`[v0] ERR #${i}: ${label}`);
      console.log(`[v0]   -> ${e.message}`);
      console.log('[v0]   full statement:');
      console.log(s.slice(0, 800));
      break;
    }
  }
  await client.end();
})();

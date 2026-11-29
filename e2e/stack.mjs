// A separate copy of Red Drop for the browser tests, so your own local servers and data are never touched:
// database "e2e" in the local Docker Postgres (reddrop-local-pg, port 55432), backend on 4010-4012, website on 5180.
// It expects the backend repo next to this one (../red-drop-backend) and Docker Desktop running.
import { execFileSync, spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

export const BACKEND = new URL('../../red-drop-backend/', import.meta.url).pathname;
const FRONTEND = new URL('../', import.meta.url).pathname;

export const SITE = 'http://localhost:5180';
export const API = 'http://localhost:4010/api/v1';
export const DB_URL = 'postgresql://postgres:local@127.0.0.1:55432/e2e';
// A made-up bot. The tests sign Telegram login data with it, exactly as Telegram would with the real one.
export const BOT_TOKEN = '123456:e2e-test-bot-token';
const BOT_ID = '123456';
const JWT_SECRET = 'e2e-secret-e2e-secret-e2e-secret-e2e-secret';
const CONTAINER = 'reddrop-local-pg';

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// A fresh "e2e" database with every migration and the demo accounts (password123).
export async function prepareDatabase() {
  try {
    docker('info')
  } catch {
    throw new Error('Docker is not running. Open Docker Desktop, wait until it says "Engine running", and try again.')
  }
  if (!docker('ps', '-a', '--filter', `name=^${CONTAINER}$`, '--format', '{{.Names}}').trim()) {
    docker('run', '-d', '--name', CONTAINER, '-e', 'POSTGRES_PASSWORD=local', '-p', '55432:5432', 'postgres:16',
      '-c', 'ssl=on', '-c', 'ssl_cert_file=/etc/ssl/certs/ssl-cert-snakeoil.pem', '-c', 'ssl_key_file=/etc/ssl/private/ssl-cert-snakeoil.key')
  } else {
    docker('start', CONTAINER)
  }

  // A new container restarts once while it sets itself up, so keep trying for a while.
  for (let attempt = 1; ; attempt++) {
    try {
      docker('exec', CONTAINER, 'psql', '-U', 'postgres', '-c', 'DROP DATABASE IF EXISTS e2e WITH (FORCE)', '-c', 'CREATE DATABASE e2e')
      break
    } catch (err) {
      if (attempt >= 30) throw err
      await sleep(1000)
    }
  }

  const env = { ...process.env, DATABASE_URL: DB_URL, JWT_SECRET, FRONTEND_URL: SITE, BOT_SHARED_SECRET: 'e2e' }
  for (const script of ['migrate', 'seed']) {
    execFileSync('npm', ['run', script], { cwd: BACKEND, env, stdio: ['ignore', 'pipe', 'inherit'] })
  }
}

async function isUp(url) {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}

// Starts gateway, auth, core and the website. Returns a function that stops them all.
export async function startStack() {
  for (const url of ['http://localhost:4010/health', 'http://localhost:4011/health', 'http://localhost:4012/health', `${SITE}/`]) {
    if (await isUp(url)) throw new Error(`Something is already running at ${url}. Stop it (or the previous test run) first.`)
  }

  const common = { DATABASE_URL: DB_URL, JWT_SECRET, TELEGRAM_BOT_TOKEN: BOT_TOKEN, NODE_ENV: 'test' }
  const services = [
    { cwd: `${BACKEND}services/auth`, command: 'node', args: ['src/server.js'],
      env: { ...common, PORT: '4011', GOOGLE_CLIENT_ID: 'e2e.apps.googleusercontent.com', FACEBOOK_APP_ID: '111111', FACEBOOK_APP_SECRET: 'e2e-secret',
        BOT_SHARED_SECRET: 'e2e', TELEGRAM_BOT_USERNAME: 'RedDropE2E_bot' } },
    { cwd: `${BACKEND}services/core`, command: 'node', args: ['src/server.js'],
      env: { ...common, PORT: '4012', FRONTEND_URL: SITE, BOT_SHARED_SECRET: 'e2e', CLOUDINARY_URL: '', JOBS_ENABLED: 'false' } },
    { cwd: `${BACKEND}services/gateway`, command: 'node', args: ['src/server.js'],
      env: { PORT: '4010', FRONTEND_URL: SITE, AUTH_SERVICE_URL: 'http://127.0.0.1:4011', CORE_SERVICE_URL: 'http://127.0.0.1:4012' } },
    { cwd: FRONTEND, command: 'npx', args: ['vite', '--port', '5180', '--strictPort'],
      env: { VITE_API_URL: API, VITE_GOOGLE_CLIENT_ID: 'e2e.apps.googleusercontent.com', VITE_FACEBOOK_APP_ID: '111111',
        VITE_TELEGRAM_BOT_ID: BOT_ID, VITE_CONTACT_EMAIL: 'privacy@example.test' } },
  ]
  const children = services.map(({ cwd, command, args, env }) =>
    // Own process group, so stopping also stops anything they start (vite runs under npx).
    spawn(command, args, { cwd, env: { ...process.env, ...env }, detached: true, stdio: 'ignore' }),
  )
  const stop = () => {
    for (const child of children) {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch {
        // Already gone.
      }
    }
  }

  for (let second = 0; second < 60; second++) {
    const ready = await Promise.all(
      ['http://localhost:4010/health', 'http://localhost:4011/health', 'http://localhost:4012/health', `${SITE}/login`].map(isUp),
    )
    if (ready.every(Boolean)) return stop
    await sleep(1000)
  }
  stop()
  throw new Error('The test copy did not start within a minute.')
}

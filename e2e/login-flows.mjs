// Browser tests of sign up, log in (password, Google, Facebook, Telegram), Account settings, deleting an account and
// the privacy pages, on a separate copy of Red Drop (see stack.mjs). Run: npm run test:e2e
//
// Each provider's own page (Google, Facebook, Telegram) is replaced by a stand-in that redirects straight back the
// way the real one does. Telegram's sends data signed with the test bot token, exactly what Telegram sends, so the
// backend's signature check runs for real. Google's and Facebook's send a made-up token, so the backend really asks
// Google and Facebook, and must refuse it. A real login with each provider
// still needs a person: see red-drop-docs/v4-func-test.md.
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { API, BACKEND, BOT_TOKEN, DB_URL, SITE, prepareDatabase, startStack } from './stack.mjs';

const require = createRequire(`${BACKEND}services/auth/package.json`);
const pg = require('pg');
const { signTelegramLogin } = await import(`${BACKEND}services/auth/src/utils/telegramLogin.js`);

const SHOTS = new URL('./shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });

console.log('Preparing the e2e database…');
await prepareDatabase();
console.log('Starting the test copy (backend 4010-4012, website 5180)…');
const stopStack = await startStack();
process.on('exit', stopStack);
process.on('SIGINT', () => process.exit(130));

const db = new pg.Pool({ connectionString: DB_URL, ssl: { rejectUnauthorized: false } });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  -> ${detail}` : ''}`);
}

let telegramId = 6_100_000_000 + Math.floor(Math.random() * 100_000_000);
function telegramData(fields = {}) {
  return signTelegramLogin({ id: ++telegramId, first_name: 'Sophea', last_name: 'Chan', username: 'sophea_e2e', auth_date: Math.floor(Date.now() / 1000), ...fields }, BOT_TOKEN);
}
const freshPhone = () => `0${Math.floor(10000000 + Math.random() * 89999999)}`;

const browser = await chromium.launch();
// What each stand-in answers next ('cancel', or what to send back), and the last address it was opened with.
const google = { answer: 'cancel', last: null };
const facebook = { answer: 'cancel', lastDialog: null };
const telegram = { next: 'cancel', last: null };
const base64url = (value) => Buffer.from(value).toString('base64url');

// Plays the person in the Telegram app on /login/telegram: tap Start on the page's link, then Yes (or No). The bot's
// part is done by calling the same backend endpoints the bot calls, with the bot secret.
async function bot(path, body) {
  const res = await fetch(`${API}/auth${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Bot-Secret': 'e2e' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
async function inTelegramApp(page, user, { approve = true, phone } = {}) {
  const link = page.getByRole('link', { name: 'Open Telegram' });
  await link.waitFor();
  const token = new URL(await link.getAttribute('href')).searchParams.get('start').replace(/^login_/, '');
  const shownCode = (await page.getByLabel(/^Code \d+$/).textContent()).trim();
  const asked = await bot('/bot/telegram-login', {
    token, chatId: String(user.id), username: user.username ?? null, firstName: user.first_name ?? null, lastName: user.last_name ?? null,
  });
  if (asked.status !== 200) throw new Error(`bot start answered ${asked.status}`);
  // A shared phone number comes from the bot's keyboard, which carries no login id.
  const answer = phone
    ? { chatId: String(user.id), approve: true, phone, contactUserId: String(user.id) }
    : { loginId: asked.body.loginId, chatId: String(user.id), approve };
  await bot('/bot/telegram-login/answer', answer);
  return { codeMatches: asked.body.code === shownCode, token, needsPhone: asked.body.needsPhone };
}

async function newPage({ width = 390, height = 860, dark = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
  if (dark) await context.addInitScript(() => localStorage.setItem('reddrop-theme', 'dark'));
  // Telegram's login page: sends back the signed login data (base64 JSON), or false for Cancel.
  await context.route('https://oauth.telegram.org/**', (route) => {
    const url = new URL(route.request().url());
    telegram.last = url;
    const result = telegram.next === 'cancel' ? 'false' : base64url(JSON.stringify(telegram.next));
    return route.fulfill({ status: 302, headers: { location: `${url.searchParams.get('return_to')}#tgAuthResult=${result}` } });
  });
  // Google's account page: sends back an ID token carrying the nonce (not signed by Google), or Cancel.
  await context.route('https://accounts.google.com/**', (route) => {
    const url = new URL(route.request().url());
    google.last = url;
    const back = url.searchParams.get('redirect_uri');
    const state = url.searchParams.get('state');
    if (google.answer === 'cancel') return route.fulfill({ status: 302, headers: { location: `${back}#error=access_denied&state=${state}` } });
    const nonce = google.answer === 'wrong-nonce' ? 'not-the-nonce' : url.searchParams.get('nonce');
    const idToken = `${base64url('{"alg":"RS256","typ":"JWT"}')}.${base64url(JSON.stringify({ sub: '1', nonce }))}.made-up-signature`;
    return route.fulfill({ status: 302, headers: { location: `${back}#state=${state}&id_token=${idToken}&authuser=0` } });
  });
  // facebook.com's login page: answers at once the way Facebook redirects back, with a token or with Cancel.
  await context.route('https://www.facebook.com/**', (route) => {
    const url = new URL(route.request().url());
    facebook.lastDialog = url;
    const back = new URL(url.searchParams.get('redirect_uri'));
    const state = url.searchParams.get('state');
    const location = facebook.answer === 'cancel'
      ? `${back}?error=access_denied&error_code=200&error_reason=user_denied&state=${state}`
      : `${back}#access_token=${facebook.answer}&data_access_expiration_time=0&expires_in=3600&state=${state}`;
    return route.fulfill({ status: 302, headers: { location } });
  });
  return context.newPage();
}

async function me(page) {
  return page.evaluate(async (api) => {
    const token = localStorage.getItem('reddrop.token');
    const res = await fetch(`${api}/me`, { headers: { Authorization: `Bearer ${token}` } });
    return res.json();
  }, API);
}
async function logOut(page) {
  await page.evaluate(() => localStorage.removeItem('reddrop.token'));
}
async function noSidewaysScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}
const run = async (name, fn) => {
  try { await fn(); } catch (err) { check(`${name} (crashed)`, false, err.message.split('\n')[0]); }
};

// 1. The buttons on Log in and Sign up
await run('buttons', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  check('Log in shows "or"', await page.getByText('or', { exact: true }).isVisible());
  check('Log in shows Continue with Google', await page.getByRole('button', { name: 'Continue with Google' }).isVisible());
  check('Log in shows Continue with Facebook', await page.getByRole('button', { name: 'Continue with Facebook' }).isVisible());
  check('Log in shows Continue with Telegram', await page.getByRole('button', { name: 'Continue with Telegram' }).isVisible());
  check('Log in has no sideways scrolling at 390px', await noSidewaysScroll(page));
  await page.screenshot({ path: `${SHOTS}login-phone.png`, fullPage: true });

  await page.goto(`${SITE}/signup`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  check('Sign up shows all three buttons', (await page.getByRole('button', { name: /Continue with (Google|Facebook|Telegram)/ }).count()) === 3);
  check('Sign up links to the privacy policy', await page.getByRole('link', { name: 'Privacy policy' }).isVisible());
  await page.screenshot({ path: `${SHOTS}signup-phone.png`, fullPage: true });
  await page.context().close();

  const desktop = await newPage({ width: 1280, height: 900 });
  await desktop.goto(`${SITE}/login`);
  await desktop.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  await desktop.screenshot({ path: `${SHOTS}login-desktop.png`, fullPage: true });
  await desktop.context().close();

  const dark = await newPage({ dark: true });
  await dark.goto(`${SITE}/login`);
  await dark.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  await dark.screenshot({ path: `${SHOTS}login-phone-dark.png`, fullPage: true });
  await dark.context().close();

  const tiny = await newPage({ width: 360 });
  await tiny.goto(`${SITE}/signup`);
  await tiny.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  check('Sign up has no sideways scrolling at 360px', await noSidewaysScroll(tiny));
  await tiny.context().close();
});

// 2. Each provider opens in this tab, and Cancel brings you back with no error
await run('cancel', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await page.waitForURL('**/login/telegram');
  const appLink = page.getByRole('link', { name: 'Open Telegram' });
  await appLink.waitFor();
  const href = new URL(await appLink.getAttribute('href'));
  check('Continue with Telegram shows a link to open our bot in the Telegram app, and a two-digit code',
    href.origin === 'https://t.me' && href.pathname === '/RedDropE2E_bot' && /^login_[A-Za-z0-9_-]{32}$/.test(href.searchParams.get('start'))
      && /^\d{2}$/.test((await page.getByLabel(/^Code \d+$/).textContent()).trim()), href.toString());
  await page.screenshot({ path: `${SHOTS}telegram-app-phone.png`, fullPage: true });
  telegram.next = 'cancel';
  await page.getByRole('button', { name: 'Log in on the Telegram website' }).click();
  await page.waitForURL('**/login');
  await page.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  const tg = telegram.last;
  check('The Telegram website fallback opens in this tab, our bot, asks to message you ("write"), back to /auth/telegram',
    tg?.searchParams.get('bot_id') === '123456' && tg.searchParams.get('request_access') === 'write'
      && tg.searchParams.get('origin') === SITE && tg.searchParams.get('return_to') === `${SITE}/auth/telegram`, tg?.toString());

  google.answer = 'cancel';
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.waitForURL('**/login');
  await page.getByRole('button', { name: 'Continue with Google' }).waitFor();
  const g = google.last;
  check('Google opens in this tab, our client, an ID token with openid email profile, back to /auth/google, with state and nonce',
    g?.pathname === '/o/oauth2/v2/auth' && g.searchParams.get('client_id') === 'e2e.apps.googleusercontent.com'
      && g.searchParams.get('response_type') === 'id_token' && g.searchParams.get('scope') === 'openid email profile'
      && g.searchParams.get('redirect_uri') === `${SITE}/auth/google` && Boolean(g.searchParams.get('state')) && Boolean(g.searchParams.get('nonce')), g?.toString());

  facebook.answer = 'cancel';
  await page.getByRole('button', { name: 'Continue with Facebook' }).click();
  await page.waitForURL('**/login');
  await page.getByRole('button', { name: 'Continue with Telegram' }).waitFor();
  const dialog = facebook.lastDialog;
  check('Facebook opens in this tab, v26.0, our app, back to /auth/facebook, name only (no email)',
    dialog?.pathname === '/v26.0/dialog/oauth' && dialog.searchParams.get('client_id') === '111111'
      && dialog.searchParams.get('redirect_uri') === `${SITE}/auth/facebook` && dialog.searchParams.get('response_type') === 'token'
      && dialog.searchParams.get('scope') === 'public_profile' && Boolean(dialog.searchParams.get('state')), dialog?.toString());
  check('Cancel on Telegram, Google or Facebook leaves you on Log in with no error', page.url().endsWith('/login') && (await page.locator('[class*="bg-brand-tint"]').count()) === 0);

  await page.goto(`${SITE}/auth/facebook#access_token=sent-by-someone-else&state=not-mine`);
  await page.getByText('This Facebook login could not be checked').waitFor({ timeout: 5000 });
  check('A Facebook token this tab did not ask for is refused', page.url().endsWith('/login'));
  const someoneElses = base64url(JSON.stringify(telegramData()));
  await page.goto(`${SITE}/auth/telegram#tgAuthResult=${someoneElses}`);
  await page.getByText('This Telegram login could not be checked').waitFor({ timeout: 5000 });
  check('Telegram data this tab did not ask for is refused (a link cannot log you in as someone else)', page.url().endsWith('/login'));
  google.answer = 'wrong-nonce';
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.getByText('This Google login could not be checked').waitFor({ timeout: 5000 });
  check('A Google ID token made for another login (wrong nonce) is refused', page.url().endsWith('/login'));
  await page.context().close();
});

// 2b. In the Telegram app: the same code, No, Try again; and the Telegram website still works as a fallback
await run('telegram app extras', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  const person = telegramData({ first_name: 'Says', last_name: 'No' });
  const first = await inTelegramApp(page, person, { approve: false });
  check('The bot asks with the same code the website shows', first.codeMatches);
  await page.getByText('You tapped No in Telegram').waitFor({ timeout: 8000 });
  check('Tapping No in Telegram is shown, and nobody is logged in', (await page.evaluate(() => localStorage.getItem('reddrop.token'))) === null);
  await page.getByRole('button', { name: 'Try again' }).click();
  const second = await inTelegramApp(page, person);
  check('Try again gives a new link', second.token !== first.token);
  await page.waitForURL('**/signup/finish', { timeout: 8000 });
  check('After Yes, a new person goes to Almost done', (await page.locator('#name').inputValue()) === 'Says No');
  await page.context().close();

  // Sharing the Telegram phone number: no Almost done, straight to Choose role, alerts linked.
  const sharer = await newPage();
  await sharer.goto(`${SITE}/signup`);
  await sharer.getByRole('button', { name: 'Continue with Telegram' }).click();
  const phoneDigits = `855${Math.floor(10000000 + Math.random() * 89999999)}`;
  const shared = await inTelegramApp(sharer, telegramData({ first_name: 'Shares', last_name: 'Phone', username: 'shares_phone' }), { phone: phoneDigits });
  check('The bot offers someone new to share their phone number', shared.needsPhone === true);
  await sharer.waitForURL('**/onboarding/role', { timeout: 8000 });
  const sharerMe = await me(sharer);
  check('Sharing the phone number makes the account with it: no Almost done, straight to Choose role',
    sharerMe.contact === `+${phoneDigits}` && sharerMe.name === 'Shares Phone', JSON.stringify({ contact: sharerMe.contact, name: sharerMe.name }));
  check('Its Telegram alerts are linked too', sharerMe.telegram?.linked === true && sharerMe.telegram?.username === 'shares_phone');
  await sharer.context().close();

  const web = await newPage();
  const viaWebsite = telegramData({ first_name: 'Web', last_name: 'Fallback' });
  await web.goto(`${SITE}/signup`);
  await web.getByRole('button', { name: 'Continue with Telegram' }).click();
  telegram.next = viaWebsite;
  await web.getByRole('button', { name: 'Log in on the Telegram website' }).click();
  await web.waitForURL('**/signup/finish');
  check('The Telegram website fallback still signs people up', (await web.locator('#name').inputValue()) === 'Web Fallback');
  await web.context().close();
});

// 3. Sign up with Telegram, the contact step, alerts linked, name kept
let telegramAccount;
await run('telegram signup', async () => {
  const page = await newPage();
  const data = telegramData();
  await page.goto(`${SITE}/signup`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, data);
  await page.waitForURL('**/signup/finish');
  check('New Telegram user goes to Almost done', true);
  check('Almost done says it is Telegram', await page.getByText('You are signing up with Telegram').isVisible());
  check('Name is filled in from Telegram', (await page.locator('#name').inputValue()) === 'Sophea Chan', await page.locator('#name').inputValue());
  check('Almost done has no sideways scrolling at 390px', await noSidewaysScroll(page));
  await page.screenshot({ path: `${SHOTS}almost-done-phone.png`, fullPage: true });

  await page.reload();
  await page.locator('#name').waitFor();
  check('Refreshing Almost done keeps it, with the name', (await page.locator('#name').inputValue()) === 'Sophea Chan');

  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByText('Enter a valid email or Cambodian phone number.').waitFor({ timeout: 5000 });
  check('An empty contact is refused next to the field', true);

  await page.locator('#contact').fill('010 000 002');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByText('already has an account').waitFor({ timeout: 5000 });
  check('A contact someone uses is refused, with a hint to log in', true);
  check('Nothing was created yet', (await db.query(`SELECT 1 FROM identity.user_identities WHERE provider = 'telegram' AND provider_user_id = $1`, [String(data.id)])).rowCount === 0);

  const phone = freshPhone();
  await page.locator('#name').fill('Sophea Chan E2E');
  await page.locator('#contact').fill(phone);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL('**/onboarding/role');
  check('Finishing goes to Choose role', true);
  const profile = await me(page);
  check('The corrected name was saved', profile.name === 'Sophea Chan E2E', profile.name);
  check('Telegram alerts are linked straight away', profile.telegram?.linked === true && profile.telegram?.username === 'sophea_e2e', JSON.stringify(profile.telegram));
  telegramAccount = { data, phone };

  await page.goto(`${SITE}/profile/account`);
  await page.getByText('You log in with Telegram').waitFor({ timeout: 5000 });
  check('Account settings says you log in with Telegram', true);
  check('Password box says "Set a password"', await page.getByLabel('Set a password (optional)').isVisible());
  await page.locator('#name').fill('My Own Name');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Your account is updated.').waitFor({ timeout: 5000 });
  check('Changing the name works without any password', true);
  await page.screenshot({ path: `${SHOTS}account-no-password-phone.png`, fullPage: true });

  await logOut(page);
  await page.goto(`${SITE}/login`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, signTelegramLogin({ ...Object.fromEntries(Object.entries(data).filter(([k]) => k !== 'hash')), auth_date: Math.floor(Date.now() / 1000) }, BOT_TOKEN));
  await page.waitForURL(`${SITE}/`);
  check('Telegram again logs in to the same account and opens Home', true);
  check('Logging in again never brings the Telegram name back', (await me(page)).name === 'My Own Name');
  await page.context().close();
});

// 4. An account without a password, then setting one
await run('no password', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.locator('#contact').fill(telegramAccount.phone);
  await page.locator('#password').fill('whatever1');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByText('This account has no password. Log in with Telegram').waitFor({ timeout: 5000 });
  check('Password login names the button to use instead', true);

  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, signTelegramLogin({ ...Object.fromEntries(Object.entries(telegramAccount.data).filter(([k]) => k !== 'hash')), auth_date: Math.floor(Date.now() / 1000) }, BOT_TOKEN));
  await page.waitForURL(`${SITE}/`);
  await page.goto(`${SITE}/profile/account`);
  await page.getByLabel('Set a password (optional)').fill('my-new-password');
  check('Setting a first password asks for no current password', (await page.locator('#current-password').count()) === 0);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Your account is updated.').waitFor({ timeout: 5000 });
  await page.getByLabel('New password (optional)').fill('another-password');
  check('Once set, a new password asks for the current one', await page.locator('#current-password').isVisible());

  await logOut(page);
  await page.goto(`${SITE}/login`);
  await page.locator('#contact').fill(telegramAccount.phone);
  await page.locator('#password').fill('my-new-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.waitForURL(`${SITE}/`);
  check('The new password logs in', true);
  await page.context().close();
});

// 5. Someone who connected the bot before logs in with Telegram straight away
await run('bot linked', async () => {
  const page = await newPage();
  const phone = freshPhone();
  const signup = await page.request.post(`${API}/auth/signup`, { data: { name: 'Bot Linked Person', contact: phone, password: 'password123' } });
  const { user } = await signup.json();
  const data = telegramData({ first_name: 'Different' });
  await db.query('INSERT INTO core.telegram_links (user_id, chat_id, username) VALUES ($1, $2, $3)', [user.id, data.id, 'linked_e2e']);
  await page.goto(`${SITE}/login`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, data);
  await page.waitForURL(`${SITE}/`);
  const profile = await me(page);
  check('A Telegram already linked for alerts logs in to that account, no Almost done', profile.id === user.id && profile.name === 'Bot Linked Person', profile.name);
  await page.context().close();
});

// 6. Google and Facebook tokens the providers do not recognise are refused, and the message is shown
await run('google and facebook refused', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  google.answer = 'token';
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.getByText('Google could not confirm this login').waitFor({ timeout: 15000 });
  check('A Google token Google did not issue is refused, and the message shows', page.url().endsWith('/login'));

  facebook.answer = 'made-up-facebook-token';
  await page.getByRole('button', { name: 'Continue with Facebook' }).click();
  const fbMessage = page.getByText(/Facebook could not confirm this login|Could not reach Facebook/);
  await fbMessage.waitFor({ timeout: 15000 });
  check('A Facebook token Facebook did not issue is refused, and the message shows', true, await fbMessage.textContent());
  await page.screenshot({ path: `${SHOTS}login-error-phone.png`, fullPage: true });
  await page.context().close();
});

// 7. Old flows still work
await run('old flows', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.locator('#contact').fill('010 000 004');
  await page.locator('#password').fill('password123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.waitForURL(`${SITE}/`);
  check('Demo donor logs in with phone and password', (await me(page)).name === 'Sophea Chan');
  await page.goto(`${SITE}/profile/account`);
  await page.getByLabel('New password (optional)').fill('something-new');
  check('A password account still needs the current password', await page.locator('#current-password').isVisible());

  await logOut(page);
  await page.goto(`${SITE}/signup`);
  await page.locator('#name').fill('Plain Signup');
  await page.locator('#contact').fill(freshPhone());
  await page.locator('#password').fill('password123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.waitForURL('**/onboarding/role');
  check('Normal sign up still goes to Choose role', true);

  await logOut(page);
  await page.goto(`${SITE}/signup/finish`);
  await page.waitForURL('**/signup');
  check('Opening /signup/finish directly goes back to Sign up', true);
  await page.context().close();
});

// 8. Privacy and data deletion pages
await run('privacy pages', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/login`);
  await page.getByRole('link', { name: 'Privacy policy' }).click();
  await page.waitForURL('**/privacy');
  await page.getByRole('heading', { name: 'Privacy policy' }).waitFor();
  check('Log in links to /privacy, readable without logging in', await page.getByRole('heading', { name: 'Privacy policy' }).isVisible());
  check('Privacy policy shows the contact email', (await page.locator('a[href^="mailto:privacy@example.test"]').count()) > 0);
  check('Privacy policy has no sideways scrolling at 390px', await noSidewaysScroll(page));
  await page.screenshot({ path: `${SHOTS}privacy-phone.png`, fullPage: true });
  await page.getByRole('link', { name: 'Delete your data' }).first().click();
  await page.waitForURL('**/data-deletion');
  await page.getByRole('heading', { name: 'Delete your data' }).waitFor();
  check('/data-deletion opens, readable without logging in', await page.getByRole('heading', { name: 'Delete your data' }).isVisible());
  check('Data deletion offers an email with the right subject', (await page.locator('a[href*="subject=Delete%20my%20Red%20Drop%20account"]').count()) > 0);
  await page.screenshot({ path: `${SHOTS}data-deletion-phone.png`, fullPage: true });

  const desktop = await newPage({ width: 1280, height: 900, dark: true });
  await desktop.goto(`${SITE}/privacy`);
  await desktop.getByRole('heading', { name: 'Privacy policy' }).waitFor();
  await desktop.screenshot({ path: `${SHOTS}privacy-desktop-dark.png` });
  await desktop.context().close();
  await page.context().close();
});

// 9. Deleting an account
await run('delete account', async () => {
  // An account made with Telegram has no password, so only DELETE is asked.
  const page = await newPage();
  const data = telegramData({ first_name: 'Leaving', last_name: 'Soon' });
  await page.goto(`${SITE}/signup`);
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, data);
  await page.waitForURL('**/signup/finish');
  await page.locator('#contact').fill(freshPhone());
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL('**/onboarding/role');
  const before = await me(page);

  await page.goto(`${SITE}/profile/account`);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  check('Deleting a Telegram account asks for no password', (await page.locator('#delete-password').count()) === 0);
  const confirmButton = page.getByRole('button', { name: 'Delete my account' });
  check('Delete stays disabled until DELETE is typed', await confirmButton.isDisabled());
  await page.locator('#delete-confirm').fill('DELETE');
  await page.screenshot({ path: `${SHOTS}delete-account-phone.png`, fullPage: true });
  await confirmButton.click();
  await page.waitForURL('**/login');
  check('After deleting, Log in says the account was deleted', await page.getByText('Your account was deleted.').isVisible());
  const row = (await db.query('SELECT name, contact, deleted_at FROM identity.users WHERE id = $1', [before.id])).rows[0];
  check('The account now shows "Deleted user", with no contact', row.name === 'Deleted user' && row.contact.startsWith('deleted:') && row.deleted_at !== null, JSON.stringify(row));

  // The same Telegram account starts afresh: nothing links it to the deleted account any more.
  await page.getByRole('button', { name: 'Continue with Telegram' }).click();
  await inTelegramApp(page, signTelegramLogin({ ...Object.fromEntries(Object.entries(data).filter(([k]) => k !== 'hash')), auth_date: Math.floor(Date.now() / 1000) }, BOT_TOKEN));
  await page.waitForURL('**/signup/finish');
  check('The same Telegram account can sign up again as a new person', true);
  await page.context().close();

  // A password account needs its password; a wrong one is refused next to the field.
  const second = await newPage();
  const phone = freshPhone();
  await second.goto(`${SITE}/signup`);
  await second.locator('#name').fill('Password Leaver');
  await second.locator('#contact').fill(phone);
  await second.locator('#password').fill('password123');
  await second.getByRole('button', { name: 'Continue', exact: true }).click();
  await second.waitForURL('**/onboarding/role');
  await second.goto(`${SITE}/profile/account`);
  await second.getByRole('button', { name: 'Delete my account' }).click();
  await second.locator('#delete-password').fill('wrong-password');
  await second.locator('#delete-confirm').fill('DELETE');
  await second.getByRole('button', { name: 'Delete my account' }).click();
  await second.getByText('Your current password is not correct.').waitFor({ timeout: 5000 });
  check('A wrong password stops the deletion, shown next to the field', (await me(second)).name === 'Password Leaver');
  await second.locator('#delete-password').fill('password123');
  await second.getByRole('button', { name: 'Delete my account' }).click();
  await second.waitForURL('**/login');
  await second.locator('#contact').fill(phone);
  await second.locator('#password').fill('password123');
  await second.getByRole('button', { name: 'Log in', exact: true }).click();
  await second.getByText('Wrong email, phone number or password.').waitFor({ timeout: 5000 });
  check('The deleted account can no longer log in', true);
  await second.context().close();

  // Platform admins do not get the button (the backend refuses them too).
  const admin = await newPage();
  await admin.goto(`${SITE}/login`);
  await admin.locator('#contact').fill('010 000 003');
  await admin.locator('#password').fill('password123');
  await admin.getByRole('button', { name: 'Log in', exact: true }).click();
  await admin.waitForURL(`${SITE}/`);
  await admin.goto(`${SITE}/profile/account`);
  await admin.getByRole('button', { name: 'Save changes' }).waitFor();
  await admin.waitForTimeout(500);
  check('A platform admin sees no Delete my account', (await admin.getByRole('button', { name: 'Delete my account' }).count()) === 0);
  await admin.context().close();
});

// 10. Location: finishing without it is warned, the reminder shows, sharing it clears the reminder
await run('location', async () => {
  const page = await newPage();
  await page.goto(`${SITE}/signup`);
  await page.locator('#name').fill('No Location Yet');
  await page.locator('#contact').fill(freshPhone());
  await page.locator('#password').fill('password123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.waitForURL('**/onboarding/role');
  await page.goto(`${SITE}/onboarding/donor`);
  await page.getByRole('button', { name: 'O+', exact: true }).click();
  await page.locator('#location').fill('Toul Kork, Phnom Penh');
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByText("Without your location you won't get any alerts").waitFor({ timeout: 5000 });
  check('Finishing with only an area name warns that there will be no alerts', page.url().endsWith('/onboarding/donor'));
  await page.screenshot({ path: `${SHOTS}donor-no-location-phone.png`, fullPage: true });
  await page.getByRole('button', { name: 'Finish without location' }).click();
  await page.waitForURL(`${SITE}/`);
  await page.getByText("You won't get any alerts yet").waitFor({ timeout: 5000 });
  check('Home reminds a donor without a location, with a button to share it', await page.getByRole('link', { name: 'Share my location' }).isVisible());
  await page.screenshot({ path: `${SHOTS}home-location-reminder-phone.png`, fullPage: true });
  const token = await page.evaluate(() => localStorage.getItem('reddrop.token'));
  await page.context().close();

  // The same donor, in a browser that allows location: sharing it saves it and the reminder goes away.
  const context = await browser.newContext({ viewport: { width: 390, height: 860 }, reducedMotion: 'reduce', permissions: ['geolocation'], geolocation: { latitude: 11.5564, longitude: 104.9282 } });
  await context.addInitScript((t) => localStorage.setItem('reddrop.token', t), token);
  const allowed = await context.newPage();
  await allowed.goto(`${SITE}/profile/edit`);
  await allowed.getByRole('button', { name: 'Share my location to get alerts' }).click();
  await allowed.getByText('We will alert you about requests near this location.').waitFor({ timeout: 5000 });
  await allowed.getByRole('button', { name: 'Save changes' }).click();
  await allowed.waitForURL('**/profile');
  const saved = await me(allowed);
  check('Sharing the location saves its coordinates', saved.donor?.lat === 11.5564 && saved.donor?.lng === 104.9282, JSON.stringify(saved.donor));
  await allowed.goto(`${SITE}/`);
  await allowed.getByRole('button', { name: /Continue with|Available/ }).first().waitFor({ timeout: 3000 }).catch(() => {});
  check('The reminder is gone once the location is shared', (await allowed.getByText("You won't get any alerts yet").count()) === 0);
  await context.close();
});

// 11. A join request to an organization with no admin: a platform admin approves the person as its admin
await run('join request without an admin', async () => {
  const applicant = await newPage();
  await applicant.goto(`${SITE}/signup`);
  await applicant.locator('#name').fill('Kossamak Nurse');
  await applicant.locator('#contact').fill(freshPhone());
  await applicant.locator('#password').fill('password123');
  await applicant.getByRole('button', { name: 'Continue', exact: true }).click();
  await applicant.waitForURL('**/onboarding/role');
  const asked = await applicant.evaluate(async (api) => {
    const headers = { Authorization: `Bearer ${localStorage.getItem('reddrop.token')}`, 'Content-Type': 'application/json' };
    const [org] = await (await fetch(`${api}/organizations?search=Preah%20Kossamak`, { headers })).json();
    const res = await fetch(`${api}/organizations/${org.id}/join-requests`, { method: 'POST', headers, body: JSON.stringify({ phone: '012 555 666', title: 'Head nurse' }) });
    return res.status;
  }, API);
  check('Someone asks to join Preah Kossamak Hospital, which has no admin', asked === 201);

  const admin = await newPage({ width: 1280, height: 900 });
  await admin.goto(`${SITE}/login`);
  await admin.locator('#contact').fill('010 000 003');
  await admin.locator('#password').fill('password123');
  await admin.getByRole('button', { name: 'Log in', exact: true }).click();
  await admin.waitForURL(`${SITE}/`);
  await admin.getByText(/join request.* need an admin/).waitFor({ timeout: 8000 });
  check('The admin dashboard says a join request needs an admin', true);
  await admin.goto(`${SITE}/admin/orgs`);
  await admin.getByText('Join requests waiting for an admin').waitFor({ timeout: 8000 });
  const card = admin.locator('div.glass', { hasText: 'Kossamak Nurse' }).first();
  check('The admin sees the request with the organization, position and phone',
    (await card.textContent()).includes('Head nurse at Preah Kossamak Hospital') && (await card.textContent()).includes('+85512555666'));
  await admin.screenshot({ path: `${SHOTS}admin-join-requests-desktop.png`, fullPage: true });
  await card.getByRole('button', { name: 'Approve as admin' }).click();
  await card.waitFor({ state: 'detached', timeout: 8000 });
  const membership = (await me(applicant)).membership;
  check('Approved as admin: the nurse is now Preah Kossamak\'s admin', membership?.status === 'active' && membership?.role === 'org_admin', JSON.stringify(membership));
  await admin.context().close();
  await applicant.context().close();
});

await browser.close();
await db.end();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed. Screenshots: e2e/shots/`);
process.exit(failed.length ? 1 : 0);

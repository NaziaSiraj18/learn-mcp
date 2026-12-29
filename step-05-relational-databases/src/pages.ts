/**
 * Minimal, self-contained HTML pages for Better Auth OAuth sign-in (/login)
 * and consent (/consent). Uses Better Auth's own /api/auth/* endpoints.
 */

export function renderLoginPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign in — Learn MCP Step 05</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 420px; margin: 48px auto; padding: 0 16px; color: #111827; background: #f9fafb; }
    .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p.sub { color: #6b7280; font-size: 14px; margin: 0 0 20px; }
    label { display: block; font-size: 13px; font-weight: 600; margin: 12px 0 4px; }
    input { width: 100%; box-sizing: border-box; padding: 9px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; }
    button { width: 100%; margin-top: 16px; padding: 10px; border: 0; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; background: #111827; color: #fff; }
    button.secondary { background: #e5e7eb; color: #111827; margin-top: 8px; }
    .msg { margin-top: 12px; font-size: 13px; color: #b91c1c; white-space: pre-wrap; }
    .msg.ok { color: #047857; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="card">
    <h1 id="title">Sign in to Stockroom Sales MCP</h1>
    <p class="sub">Step 05 — Relational Databases &amp; Normal Forms</p>

    <form id="auth-form">
      <div id="name-wrap" class="hidden">
        <label for="name">Full Name</label>
        <input id="name" name="name" type="text" autocomplete="name" placeholder="Ali Khan" />
      </div>
      <label for="email">Email</label>
      <input id="email" name="email" type="email" required autocomplete="email" placeholder="you@company.com" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" required minlength="8" autocomplete="current-password" placeholder="At least 8 characters" />
      <button type="submit" id="submit-btn">Sign in</button>
      <button type="button" class="secondary" id="toggle-btn">Need an account? Sign up</button>
    </form>

    <div id="org-step" class="hidden">
      <p class="sub">Select or create a company (organization) for this session:</p>
      <div id="org-list"></div>
      <label for="org-name">New company name</label>
      <input id="org-name" type="text" placeholder="Demo Organization" />
      <button type="button" id="create-org-btn">Create &amp; continue</button>
    </div>

    <div id="msg" class="msg"></div>
  </div>

  <script>
    const params = new URLSearchParams(window.location.search);
    const nextUrl = params.get('redirect_to') || params.get('callbackURL') || '/';
    let isSignUp = false;

    const form = document.getElementById('auth-form');
    const nameWrap = document.getElementById('name-wrap');
    const title = document.getElementById('title');
    const submitBtn = document.getElementById('submit-btn');
    const toggleBtn = document.getElementById('toggle-btn');
    const msg = document.getElementById('msg');
    const orgStep = document.getElementById('org-step');
    const orgList = document.getElementById('org-list');

    function setMsg(text, ok) {
      msg.textContent = text;
      msg.className = ok ? 'msg ok' : 'msg';
    }

    toggleBtn.addEventListener('click', () => {
      isSignUp = !isSignUp;
      nameWrap.classList.toggle('hidden', !isSignUp);
      submitBtn.textContent = isSignUp ? 'Create account' : 'Sign in';
      toggleBtn.textContent = isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up';
      title.textContent = isSignUp ? 'Create an account' : 'Sign in to Stockroom Sales MCP';
      setMsg('', true);
    });

    async function finishWithOAuth() {
      const qs = window.location.search;
      if (params.has('client_id') || params.has('sig')) {
        window.location.href = '/api/auth/oauth2/authorize' + qs;
      } else {
        window.location.href = nextUrl;
      }
    }

    async function ensureOrganization() {
      const res = await fetch('/api/auth/organization/list', { credentials: 'include' });
      const orgs = res.ok ? await res.json() : [];
      if (Array.isArray(orgs) && orgs.length > 0) {
        const chosen = orgs[0];
        await fetch('/api/auth/organization/set-active', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ organizationId: chosen.id }),
        });
        await finishWithOAuth();
        return;
      }
      form.classList.add('hidden');
      orgStep.classList.remove('hidden');
      orgList.textContent = '';
    }

    document.getElementById('create-org-btn').addEventListener('click', async () => {
      const name = document.getElementById('org-name').value.trim() || 'Demo Organization';
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'demo-org';
      const createRes = await fetch('/api/auth/organization/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, slug }),
      });
      const data = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        setMsg(data.message || 'Could not create organization.', false);
        return;
      }
      await fetch('/api/auth/organization/set-active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ organizationId: data.id }),
      });
      await finishWithOAuth();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setMsg('Please wait...', true);
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const name = document.getElementById('name').value.trim() || email.split('@')[0];
      const endpoint = isSignUp ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
      const body = isSignUp ? { name, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(data.message || 'Authentication failed.', false);
        return;
      }
      setMsg('Signed in. Preparing organization...', true);
      await ensureOrganization();
    });
  </script>
</body>
</html>`;
}

export function renderConsentPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Authorize Access — Learn MCP Step 05</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 440px; margin: 48px auto; padding: 0 16px; color: #111827; background: #f9fafb; }
    .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #374151; line-height: 1.5; }
    .scopes { background: #f3f4f6; border-radius: 8px; padding: 10px 12px; font-size: 13px; margin: 14px 0; }
    .actions { display: flex; gap: 10px; margin-top: 18px; }
    button { flex: 1; padding: 10px; border: 0; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .allow { background: #111827; color: #fff; }
    .deny { background: #e5e7eb; color: #111827; }
    .msg { margin-top: 12px; font-size: 13px; color: #b91c1c; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Authorize MCP Access</h1>
    <p>An AI client is requesting read-only access to your company's sales database schema and business questions in <strong>Stockroom Sales MCP (Step 05)</strong>.</p>
    <div id="scopes" class="scopes"></div>
    <div class="actions">
      <button class="deny" id="deny-btn">Deny</button>
      <button class="allow" id="allow-btn">Allow</button>
    </div>
    <div id="msg" class="msg"></div>
  </div>

  <script>
    const params = new URLSearchParams(window.location.search);
    const scope = params.get('scope') || 'openid profile email';
    const clientId = params.get('client_id') || 'Unknown client';
    document.getElementById('scopes').textContent = 'Client: ' + clientId + ' | Scopes: ' + scope;

    async function decide(accept) {
      const msg = document.getElementById('msg');
      msg.textContent = '';
      const oauthQuery = window.location.search.startsWith('?')
        ? window.location.search.slice(1)
        : window.location.search;
      const res = await fetch('/api/auth/oauth2/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ accept, oauth_query: oauthQuery }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        msg.textContent = data.message || 'Consent request failed.';
        return;
      }
      if (data.redirectURI) {
        window.location.href = data.redirectURI;
      } else if (data.redirect && data.url) {
        window.location.href = data.url;
      }
    }

    document.getElementById('allow-btn').addEventListener('click', () => decide(true));
    document.getElementById('deny-btn').addEventListener('click', () => decide(false));
  </script>
</body>
</html>`;
}

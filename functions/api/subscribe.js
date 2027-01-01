// Cloudflare Pages Function: POST /api/subscribe
// Adds an email to the MailerLite "Newsletter" group (triggers the
// "Send Chapter One Preview" automation). Passes the visitor's IP so
// MailerLite can geolocate the subscriber (populates the Location field).
// Requires a Cloudflare env variable: MAILERLITE_API_KEY

const ML = 'https://connect.mailerlite.com/api';

// Videos with their own Chapter One address. Sign-ups also join a group named "Video: <name>".
// Keep in step with src/pages/chapter-one/[video].astro.
const VIDEOS = ['blackbeard', 'cabin', 'sloop', 'galley', 'cannon'];

export async function onRequestPost(context) {
  const { request, env } = context;
  const key = env.MAILERLITE_API_KEY;
  if (!key) return json({ error: 'Signup not configured' }, 500);

  let email, video;
  try {
    ({ email, video } = await request.json());
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return json({ error: 'Invalid email' }, 400);
  }

  // Real visitor IP (Cloudflare sets this header). Used for MailerLite geolocation.
  const ip = request.headers.get('CF-Connecting-IP') || '';

  const headers = {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    const gRes = await fetch(`${ML}/groups`, { headers });
    const gData = await gRes.json();
    const group = (gData.data || []).find(
      (g) => (g.name || '').toLowerCase() === 'newsletter'
    );

    const groups = group ? [String(group.id)] : [];
    if (VIDEOS.includes(video)) {
      const id = await videoGroup(`Video: ${video}`, gData.data || [], headers);
      if (id) groups.push(id);
    }

    const body = { email, groups };
    if (ip) {
      body.ip_address = ip;
      body.optin_ip = ip;
    }

    const sRes = await fetch(`${ML}/subscribers`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!sRes.ok) {
      const detail = await sRes.text();
      return json({ error: 'Subscribe failed', detail }, 502);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: 'Server error', detail: String(e) }, 500);
  }
}

// Finds the video's group, or makes it on the first sign-up. Never blocks a sign-up: no group on any problem.
async function videoGroup(name, existing, headers) {
  try {
    const found = existing.find((g) => g.name === name);
    if (found) return String(found.id);
    const res = await fetch(`${ML}/groups`, { method: 'POST', headers, body: JSON.stringify({ name }) });
    return res.ok ? String((await res.json()).data.id) : null;
  } catch {
    return null;
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

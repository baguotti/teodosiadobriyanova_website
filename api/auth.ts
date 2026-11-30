import {
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  getEnvConfig,
  verifyPassword,
  verifySessionRequest,
} from './_lib/auth.js';

export async function GET(request: Request): Promise<Response> {
  try {
    const { configured } = getEnvConfig();
    const authenticated = verifySessionRequest(request);
    return Response.json(
      { authenticated, configured },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[api/auth GET] error:', err);
    return Response.json({ error: 'Auth check failed' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { configured } = getEnvConfig();
    if (!configured) {
      return Response.json(
        { error: 'Editor environment variables (EDIT_PASSWORD and GITHUB_TOKEN) are not configured in Vercel.' },
        { status: 503 },
      );
    }

    const body = (await request.json()) as { password?: string };
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!verifyPassword(password)) {
      return Response.json({ error: 'Incorrect password.' }, { status: 401 });
    }

    const token = createSessionToken();
    return Response.json(
      { ok: true },
      {
        headers: {
          'Set-Cookie': buildSessionCookie(token, request),
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (err) {
    console.error('[api/auth POST] error:', err);
    return Response.json({ error: 'Login failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    return Response.json(
      { ok: true },
      {
        headers: {
          'Set-Cookie': buildClearSessionCookie(request),
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (err) {
    console.error('[api/auth DELETE] error:', err);
    return Response.json({ error: 'Logout failed' }, { status: 500 });
  }
}

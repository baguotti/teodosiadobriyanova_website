import { getEnvConfig, verifySessionRequest } from './_lib/auth.js';

const DATA_FILES = {
  about: 'src/data/about.json',
  directing: 'src/data/directing.json',
  filmProgramming: 'src/data/film-programming.json',
  journalism: 'src/data/journalism.json',
  producing: 'src/data/producing.json',
  theme: 'src/data/theme.json',
} as const;

export async function GET(request: Request): Promise<Response> {
  if (!verifySessionRequest(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { githubToken, githubRepo, githubBranch } = getEnvConfig();

  try {
    const entries = await Promise.all(
      Object.entries(DATA_FILES).map(async ([key, filePath]) => {
        const res = await fetch(
          `https://api.github.com/repos/${githubRepo}/contents/${filePath}?ref=${encodeURIComponent(githubBranch)}`,
          {
            headers: {
              Authorization: `Bearer ${githubToken}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
              'Cache-Control': 'no-cache',
            },
          },
        );

        // Gracefully skip files not yet committed to GitHub (e.g. newly introduced theme.json)
        if (res.status === 404) {
          return [key, undefined] as const;
        }

        if (!res.ok) {
          throw new Error(`Failed to load ${filePath} (${res.status})`);
        }

        const data = (await res.json()) as { content: string };
        const decoded = Buffer.from(data.content, 'base64').toString('utf8');
        return [key, JSON.parse(decoded)] as const;
      }),
    );

    const content = Object.fromEntries(entries.filter(([, val]) => val !== undefined));
    return Response.json(content, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('[api/content GET] error:', err);
    return Response.json(
      { error: 'Could not load latest content from GitHub.' },
      { status: 502 },
    );
  }
}

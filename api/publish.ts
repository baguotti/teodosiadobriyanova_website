import { getEnvConfig, verifySessionRequest } from './_lib/auth.js';

const DATA_FILES = {
  about: 'src/data/about.json',
  directing: 'src/data/directing.json',
  filmProgramming: 'src/data/film-programming.json',
  journalism: 'src/data/journalism.json',
  producing: 'src/data/producing.json',
  theme: 'src/data/theme.json',
} as const;

interface UploadedImage {
  filename: string;
  base64: string;
}

interface PublishBody {
  content?: Partial<Record<keyof typeof DATA_FILES, unknown>>;
  images?: UploadedImage[];
  message?: string;
}

const SAFE_IMAGE_NAME = /^[a-z0-9][a-z0-9._-]{0,80}\.(jpg|jpeg|png|webp)$/i;
const MAX_IMAGE_BYTES = 2_500_000;

async function githubFetch(
  token: string,
  repo: string,
  endpoint: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(`https://api.github.com/repos/${repo}${endpoint}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
}

function describeGitHubError(step: string, status: number): string {
  if (status === 401) {
    return 'GitHub token is invalid or expired (401). Update GITHUB_TOKEN in Vercel.';
  }
  if (status === 403) {
    return 'GitHub token lacks write permission (403). Enable "Contents: Read and write" on the token.';
  }
  if (status === 404) {
    return 'Repository or branch not found (404). Check GITHUB_REPO and token access.';
  }
  if (status === 409 || status === 422) {
    return 'The site was updated elsewhere while you were editing. Refresh the page and try again.';
  }
  return `Publish failed during ${step} (GitHub ${status}). Please try again.`;
}

export async function POST(request: Request): Promise<Response> {
  if (!verifySessionRequest(request)) {
    return Response.json({ error: 'Your edit session expired. Please log in again.' }, { status: 401 });
  }

  const { githubToken, githubRepo, githubBranch } = getEnvConfig();

  try {
    const body = (await request.json()) as PublishBody;
    const filesToCommit: { path: string; content: string; encoding: 'utf-8' | 'base64' }[] = [];

    if (body.content && typeof body.content === 'object') {
      for (const [key, filePath] of Object.entries(DATA_FILES)) {
        const value = body.content[key as keyof typeof DATA_FILES];
        if (value !== undefined) {
          filesToCommit.push({
            path: filePath,
            content: `${JSON.stringify(value, null, 2)}\n`,
            encoding: 'utf-8',
          });
        }
      }
    }

    if (Array.isArray(body.images)) {
      for (const img of body.images) {
        if (!img?.filename || !img?.base64 || !SAFE_IMAGE_NAME.test(img.filename)) {
          return Response.json(
            { error: `Invalid image filename: ${img?.filename || 'unknown'}` },
            { status: 400 },
          );
        }
        const byteLength = Buffer.byteLength(img.base64, 'base64');
        if (byteLength > MAX_IMAGE_BYTES) {
          return Response.json(
            { error: `Image ${img.filename} is too large (max 2.5 MB).` },
            { status: 400 },
          );
        }
        filesToCommit.push({
          path: `public/assets/${img.filename}`,
          content: img.base64,
          encoding: 'base64',
        });
      }
    }

    if (filesToCommit.length === 0) {
      return Response.json({ error: 'Nothing changed to publish.' }, { status: 400 });
    }

    // 1. Get latest commit SHA on branch
    const refRes = await githubFetch(
      githubToken,
      githubRepo,
      `/git/ref/heads/${encodeURIComponent(githubBranch)}`,
    );
    if (!refRes.ok) {
      return Response.json(
        { error: describeGitHubError('branch lookup', refRes.status) },
        { status: refRes.status === 401 || refRes.status === 403 ? 502 : refRes.status },
      );
    }
    const refData = (await refRes.json()) as { object: { sha: string } };
    const latestCommitSha = refData.object.sha;

    // 2. Get base tree SHA
    const commitRes = await githubFetch(
      githubToken,
      githubRepo,
      `/git/commits/${latestCommitSha}`,
    );
    if (!commitRes.ok) {
      return Response.json(
        { error: describeGitHubError('commit lookup', commitRes.status) },
        { status: 502 },
      );
    }
    const commitData = (await commitRes.json()) as { tree: { sha: string } };
    const baseTreeSha = commitData.tree.sha;

    // 3. Create blobs for all changed files in parallel
    const treeItems = await Promise.all(
      filesToCommit.map(async (file) => {
        const blobRes = await githubFetch(githubToken, githubRepo, '/git/blobs', {
          method: 'POST',
          body: JSON.stringify({
            content: file.content,
            encoding: file.encoding,
          }),
        });
        if (!blobRes.ok) {
          throw new Error(describeGitHubError(`uploading ${file.path}`, blobRes.status));
        }
        const blobData = (await blobRes.json()) as { sha: string };
        return {
          path: file.path,
          mode: '100644' as const,
          type: 'blob' as const,
          sha: blobData.sha,
        };
      }),
    );

    // 4. Create new tree
    const treeRes = await githubFetch(githubToken, githubRepo, '/git/trees', {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeItems,
      }),
    });
    if (!treeRes.ok) {
      return Response.json(
        { error: describeGitHubError('tree creation', treeRes.status) },
        { status: 502 },
      );
    }
    const treeData = (await treeRes.json()) as { sha: string };

    // 5. Create commit
    const commitMessage =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim().slice(0, 120)
        : 'Update site content via visual editor';

    const newCommitRes = await githubFetch(githubToken, githubRepo, '/git/commits', {
      method: 'POST',
      body: JSON.stringify({
        message: commitMessage,
        tree: treeData.sha,
        parents: [latestCommitSha],
      }),
    });
    if (!newCommitRes.ok) {
      return Response.json(
        { error: describeGitHubError('commit creation', newCommitRes.status) },
        { status: 502 },
      );
    }
    const newCommitData = (await newCommitRes.json()) as { sha: string; html_url?: string };

    // 6. Fast-forward branch ref
    const updateRefRes = await githubFetch(
      githubToken,
      githubRepo,
      `/git/refs/heads/${encodeURIComponent(githubBranch)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ sha: newCommitData.sha }),
      },
    );
    if (!updateRefRes.ok) {
      return Response.json(
        { error: describeGitHubError('saving changes', updateRefRes.status) },
        { status: updateRefRes.status === 422 ? 409 : 502 },
      );
    }

    return Response.json(
      {
        ok: true,
        commitSha: newCommitData.sha,
        commitUrl: newCommitData.html_url || null,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[api/publish POST] error:', err);
    return Response.json(
      {
        error:
          err instanceof Error && err.message
            ? err.message
            : 'Publish failed. Please check your connection and try again.',
      },
      { status: 500 },
    );
  }
}

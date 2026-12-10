export class ApiError extends Error {
  readonly status: number;
  readonly blockers?: string[];

  constructor(status: number, message: string, blockers?: string[]) {
    super(message);
    this.status = status;
    this.blockers = blockers;
  }
}

interface FetchOptions extends RequestInit {
  userId?: string | null;
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const { userId, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (userId) {
    mergedHeaders.set('x-demo-user-id', userId);
  }

  const res = await fetch(`/api${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  if (!res.ok) {
    let payload: { message?: string; blockers?: string[] } = {};
    try {
      payload = (await res.json()) as { message?: string; blockers?: string[] };
    } catch {
      // Fallback to HTTP status text when response body isn't JSON
    }
    throw new ApiError(
      res.status,
      payload.message ?? `Request failed (${res.status})`,
      payload.blockers,
    );
  }

  return (await res.json()) as T;
}

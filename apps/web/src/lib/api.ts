import { env } from "@social-platform/env/web";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const res = await fetch(`${env.VITE_SERVER_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.json ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
    body: init?.json ? JSON.stringify(init.json) : init?.body,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      data?.error?.message ?? res.statusText,
      data?.error?.details,
    );
  }
  return res.json();
}

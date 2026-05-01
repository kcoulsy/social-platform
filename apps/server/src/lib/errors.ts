export class HTTPError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}
export class ValidationError extends HTTPError { constructor(m: string, d?: unknown) { super(400, m, d); } }
export class UnauthorizedError extends HTTPError { constructor(m = "Unauthorized") { super(401, m); } }
export class ForbiddenError extends HTTPError { constructor(m = "Forbidden") { super(403, m); } }
export class NotFoundError extends HTTPError { constructor(m = "Not found") { super(404, m); } }
export class ConflictError extends HTTPError { constructor(m: string) { super(409, m); } }
export class RateLimitError extends HTTPError { constructor(m = "Too many requests") { super(429, m); } }

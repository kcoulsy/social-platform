import { sql } from "drizzle-orm";
import { z } from "zod";

export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

export type PageParams = z.infer<typeof pageSchema>;

export const totalCount = sql<number>`count(*) over()::int`.as("total");

export function buildPageMeta<T>(rows: (T & { total: number })[], { page, limit }: PageParams) {
  const total = rows[0]?.total ?? 0;
  return {
    items: rows.map(({ total: _t, ...r }) => r) as T[],
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

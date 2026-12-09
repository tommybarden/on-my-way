import { createAdminClient } from "@/utils/supabase/server";

const PAGE_SIZE = 1000; // PostgREST's default maximum rows per request

export type AdminClient = ReturnType<typeof createAdminClient>;

// Fetches every row of a query in pages, so PostgREST's row limit never cuts a result short.
// The query must have a stable order.
export const fetchAll = async <T>(
    page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<T[]> => {
    const rows: T[] = [];

    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await page(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        rows.push(...(data ?? []));

        if (!data || data.length < PAGE_SIZE) return rows;
    }
};

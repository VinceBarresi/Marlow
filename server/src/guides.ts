import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type pg from "pg";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "staff" | "admin";
};

type Deps = {
  pool: pg.Pool;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<SessionUser | null>;
};

export async function registerGuides(app: FastifyInstance, { pool, requireUser }: Deps) {
  app.get("/api/guides", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const result = await pool.query<{ slug: string; title: string; body: string }>(
      `select slug, title, body from shop_guides order by position, title`,
    );
    return {
      guides: result.rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        body: row.body,
      })),
    };
  });
}

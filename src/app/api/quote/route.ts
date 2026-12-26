import { body, route } from "@/server/http";
import { parseLines, quote } from "@/server/orders";
export const POST = route(async (req) => {
  const b = await body(req);
  const q = await quote({ lines: parseLines(b.lines), code: typeof b.code === "string" ? b.code.slice(0, 40) : undefined, zoneId: typeof b.zoneId === "string" ? b.zoneId : undefined, region: typeof b.region === "string" ? b.region : undefined });
  return { totals: q.totals, problem: q.problem, code: q.discount?.id ?? null };
});

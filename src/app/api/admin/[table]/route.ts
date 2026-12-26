import { revalidatePath } from "next/cache";
import { adminAction, adminDelete, adminList, adminSave } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { body, route, text } from "@/server/http";
type Ctx = { params: Promise<{ table: string }> };
export const GET = route<Ctx>(async (_req, { params }) => { await requireAdmin(); return adminList((await params).table); });
export const PUT = route<Ctx>(async (req, { params }) => {
  await requireAdmin();
  const saved = await adminSave((await params).table, await body(req));
  revalidatePath("/", "layout");
  return saved;
});
export const DELETE = route<Ctx>(async (req, { params }) => {
  await requireAdmin();
  await adminDelete((await params).table, text((await body(req)).id, "Item"));
  revalidatePath("/", "layout");
});
export const POST = route<Ctx>(async (req, { params }) => {
  await requireAdmin();
  await adminAction((await params).table, await body(req));
  revalidatePath("/", "layout");
});

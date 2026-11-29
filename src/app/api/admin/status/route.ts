import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { systemStatus } from "@/lib/system-status";

export const GET = handle(async () => { await requireUser(["admin"]); return ok(await systemStatus()); });
export const dynamic = "force-dynamic";

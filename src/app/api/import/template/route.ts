import { getCurrentUser } from "@/lib/session";
import { buildTemplate } from "@/lib/import/workbook";

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.perms.canView) return new Response("Unauthorized", { status: 401 });
  const buf = await buildTemplate();
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="application-inventory-template.xlsx"',
    },
  });
}

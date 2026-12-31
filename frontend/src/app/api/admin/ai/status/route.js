import { proxyCmsRequest } from "@/lib/admin/server";

export async function GET(request) {
  return proxyCmsRequest(request, { method: "GET", path: "/admin/ai/status" });
}

import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

type Params = { params: Promise<{ id: string }> };

async function forward(request: NextRequest, { params }: Params, method: "GET" | "POST") {
  try {
    const { id } = await params;
    const response = await fetch(getApiUrl(`admin/products/${id}/hot-logs`), {
      cache: "no-store",
      method,
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
      body: method === "POST" ? JSON.stringify(await request.json()) : undefined,
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Không tải được độ hot" }, { status: 500 });
  }
}

// GET /api/admin/products/{id}/hot-logs - the product's độ hot history, newest first
export const GET = (request: NextRequest, ctx: Params) => forward(request, ctx, "GET");

// POST /api/admin/products/{id}/hot-logs - rate it for a day ({ level 0–10, date, note? })
export const POST = (request: NextRequest, ctx: Params) => forward(request, ctx, "POST");

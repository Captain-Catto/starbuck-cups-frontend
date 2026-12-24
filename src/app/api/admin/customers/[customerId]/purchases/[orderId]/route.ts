import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

type Params = { params: Promise<{ customerId: string; orderId: string }> };

async function forward(request: NextRequest, { params }: Params, method: "PUT" | "DELETE") {
  try {
    const { customerId, orderId } = await params;
    const response = await fetch(getApiUrl(`admin/customers/${customerId}/purchases/${orderId}`), {
      cache: "no-store",
      method,
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
      body: method === "PUT" ? JSON.stringify(await request.json()) : undefined,
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to change purchase" }, { status: 500 });
  }
}

// PUT /api/admin/customers/{customerId}/purchases/{orderId} - edit a purchase recorded from the customer page
export const PUT = (request: NextRequest, ctx: Params) => forward(request, ctx, "PUT");

// DELETE /api/admin/customers/{customerId}/purchases/{orderId} - remove it
export const DELETE = (request: NextRequest, ctx: Params) => forward(request, ctx, "DELETE");

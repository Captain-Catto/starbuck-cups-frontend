import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

// POST /api/admin/customers/{customerId}/purchases - record products bought (creates a delivered order)
export async function POST(request: NextRequest, { params }: { params: Promise<{ customerId: string }> }) {
  try {
    const { customerId } = await params;
    const body = await request.json();
    const response = await fetch(getApiUrl(`admin/customers/${customerId}/purchases`), {
      cache: "no-store",
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
      body: JSON.stringify(body),
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to add purchase" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

// Doanh số (VND) needed for each customer tier
export async function GET(request: NextRequest) {
  try {
    const response = await fetch(getApiUrl("admin/customers/tier-thresholds"), {
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to fetch tier thresholds" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const response = await fetch(getApiUrl("admin/customers/tier-thresholds"), {
      cache: "no-store",
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
      body: JSON.stringify(body),
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to update tier thresholds" }, { status: 500 });
  }
}

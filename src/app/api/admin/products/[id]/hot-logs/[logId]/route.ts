import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

// DELETE /api/admin/products/{id}/hot-logs/{logId} - remove one rating
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; logId: string }> }) {
  try {
    const { id, logId } = await params;
    const response = await fetch(getApiUrl(`admin/products/${id}/hot-logs/${logId}`), {
      cache: "no-store",
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Không xoá được" }, { status: 500 });
  }
}

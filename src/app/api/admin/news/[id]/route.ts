import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";
import { getAdminForwardHeaders, handleAdminBackendResponse } from "@/lib/admin-api-helper";

function validateNewsBody(body: unknown): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Dữ liệu không hợp lệ";
  // The form sends { thumbnail, status, translations: { vi: { title, … }, en, zh } }; the Vietnamese title is required
  const b = body as { translations?: { vi?: { title?: unknown } } };
  const title = b.translations?.vi?.title;
  if (typeof title !== "string" || !title.trim()) return "Tiêu đề tiếng Việt là bắt buộc";
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const response = await fetch(getApiUrl(`news/admin/${id}`), {
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to fetch news" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const validationError = validateNewsBody(body);
    if (validationError) {
      return NextResponse.json({ success: false, message: validationError }, { status: 400 });
    }

    const response = await fetch(getApiUrl(`news/admin/${id}`), {
      cache: "no-store",
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
      body: JSON.stringify(body),
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to update news" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const response = await fetch(getApiUrl(`news/admin/${id}`), {
      cache: "no-store",
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...getAdminForwardHeaders(request) },
    });
    const data = await handleAdminBackendResponse(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to delete news" }, { status: 500 });
  }
}

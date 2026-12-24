import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/server-api";

// Helper function to forward auth headers
function getAuthHeaders(request: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {};

  // Forward authorization header from client request
  const authHeader = request.headers.get("authorization");

  if (authHeader) {
    headers["authorization"] = authHeader;
  }

  return headers;
}

// Products whose TikTok video was played the most, with pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit") || "10";
    const page = searchParams.get("page") || "1";

    // Forward to backend analytics service
    const response = await fetch(
      getApiUrl(`analytics/top-video?limit=${limit}&page=${page}`),
      {
      cache: "no-store",
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(request),
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Backend request failed: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch top video products",
      },
      { status: 500 }
    );
  }
}

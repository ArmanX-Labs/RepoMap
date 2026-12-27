import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const origin = request.headers.get("origin");
  return NextResponse.json(
    {
      object: "list",
      data: [
        {
          id: "alibaba/qwen3.8-flash",
          object: "model",
          owned_by: "repomap-router",
        },
      ],
    },
    {
      headers: {
        "Access-Control-Allow-Origin": origin || "*",
        Vary: "Origin",
      },
    }
  );
}

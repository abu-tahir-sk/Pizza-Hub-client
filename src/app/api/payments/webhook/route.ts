import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/config/env";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      success: true,
      message: "PizzaHub Stripe webhook proxy is active. Send POST requests with stripe-signature.",
      target: `${API_BASE_URL}/api/payments/webhook`,
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.arrayBuffer();
    const signature = req.headers.get("stripe-signature") ?? "";
    const contentType = req.headers.get("content-type") ?? "application/json";

    const upstreamRes = await fetch(`${API_BASE_URL}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "content-type": contentType,
        ...(signature ? { "stripe-signature": signature } : {}),
      },
      body: rawBody,
    });

    const responseText = await upstreamRes.text();
    return new NextResponse(responseText, {
      status: upstreamRes.status,
      headers: {
        "content-type": upstreamRes.headers.get("content-type") || "application/json",
      },
    });
  } catch (err) {
    console.error("Stripe webhook proxy error:", err);
    return NextResponse.json(
      { success: false, message: "Webhook proxy failed to reach backend server" },
      { status: 502 }
    );
  }
}

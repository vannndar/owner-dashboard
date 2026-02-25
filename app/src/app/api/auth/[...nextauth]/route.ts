import { NextResponse } from "next/server";

function gone() {
  return NextResponse.json({ error: "NextAuth endpoint has been removed" }, { status: 410 });
}

export async function GET() {
  return gone();
}

export async function POST() {
  return gone();
}

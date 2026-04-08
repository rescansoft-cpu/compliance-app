import { NextResponse } from "next/server";
import { scanWebsite } from "@/lib/scanner";

export async function POST(req: Request) {
  const { url } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "No URL" }, { status: 400 });
  }

  try {
    const result = await scanWebsite(url);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Scan failed" },
      { status: 500 }
    );
  }
}
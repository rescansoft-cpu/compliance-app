import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: Request) {
  try {
    const { emails, reportText } = await req.json();

    if (!Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json({ error: "No emails provided" }, { status: 400 });
    }

    if (emails.length > 10) {
      return NextResponse.json(
        { error: "Limit is 10 emails per send" },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const sent: string[] = [];

    for (const email of emails) {
      if (!email.includes("@")) continue;

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Compliance Report",
        text: reportText,
      });

      sent.push(email);

      await sleep(2000); // delay (safe sending)
    }

    return NextResponse.json({ sent });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Batch send failed" },
      { status: 500 }
    );
  }
}
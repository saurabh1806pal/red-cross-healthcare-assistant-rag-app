
import { NextResponse } from "next/server";
import { confirmMemberOTP } from "@/backend/services/auth.service";

export async function POST(request) {
  try {
    const body = await request.json();

    const challengeId =
      typeof body.challengeId === "string"
        ? body.challengeId.trim()
        : "";

    const otp =
      typeof body.otp === "string"
        ? body.otp.trim()
        : "";

    if (
      !/^[0-9a-f-]{36}$/i.test(challengeId) ||
      !/^\d{6}$/.test(otp)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid verification request.",
        },
        { status: 400 }
      );
    }

    const result = await confirmMemberOTP({
      challengeId,
      otp,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 401 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("OTP confirmation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to confirm verification code.",
      },
      { status: 500 }
    );
  }
}

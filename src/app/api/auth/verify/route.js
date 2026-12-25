
import { NextResponse } from "next/server";
import { validateIdentityInput } from "@/backend/validators/auth.validator";
import { initiateMemberVerification } from "@/backend/services/auth.service";

export async function POST(request) {
  try {
    const body = await request.json();

    const validation = validateIdentityInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid verification details.",
          errors: validation.errors,
        },
        { status: 400 }
      );
    }

    const result = await initiateMemberVerification(
      validation.data
    );

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: result.message,
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        challengeId: result.challengeId,
        expiresAt: result.expiresAt,
        maskedContact: result.maskedContact,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Member verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to process verification request.",
      },
      { status: 500 }
    );
  }
}

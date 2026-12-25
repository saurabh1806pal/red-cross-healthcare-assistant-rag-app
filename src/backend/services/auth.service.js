
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
// import { verifyOTPHash } from "./otp.service";
import { findMemberForVerification } from "@/backend/repositories/member.repository";

const {
  generateOTP,
  hashOTP,
  getOTPExpiry,
  verifyOTPHash
} = require("./otp.service");

export async function initiateMemberVerification(identity) {
  const member = await findMemberForVerification(identity);

  if (!member) {
    return {
      success: false,
      message: "Unable to verify the supplied details.",
    };
  }

  // Require a registered contact channel before issuing a challenge.
  if (!member.email && !member.phone) {
    return {
      success: false,
      message: "No registered verification contact is available.",
    };
  }

  const otp = generateOTP();
  const challengeId = crypto.randomUUID();
  const otpHash = hashOTP(challengeId, otp);
  const expiresAt = getOTPExpiry();

  await prisma.verificationAttempt.create({
    data: {
      memberId: member.id,
      challengeId,
      otpHash,
      status: "PENDING",
      verificationMethod: "MOCK_OTP",
      expiresAt,
    },
  });

  // Development only. Never log OTPs in production.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[MOCK OTP] Challenge: ${challengeId}`);
    console.log(`[MOCK OTP] Code: ${otp}`);
  }

  return {
    success: true,
    challengeId,
    message: "Verification code generated successfully.",
    expiresAt,
    maskedContact: member.email
      ? member.email.replace(/^(.{2}).*(@.*)$/, "$1***$2")
      : "Registered phone",
  };
}



export async function confirmMemberOTP({ challengeId, otp }) {
  const attempt = await prisma.verificationAttempt.findUnique({
    where: { challengeId },
    select: {
      id: true,
      status: true,
      otpHash: true,
      attemptCount: true,
      expiresAt: true,
    },
  });

  if (
    !attempt ||
    attempt.status !== "PENDING" ||
    !attempt.otpHash ||
    !attempt.expiresAt
  ) {
    return {
      success: false,
      message: "Invalid or unavailable verification challenge.",
    };
  }

  const now = new Date();

  // Expired challenge
  if (attempt.expiresAt <= now) {
    await prisma.verificationAttempt.updateMany({
      where: {
        id: attempt.id,
        status: "PENDING",
      },
      data: {
        status: "FAILED",
        otpHash: null,
      },
    });

    return {
      success: false,
      message: "Verification code has expired.",
    };
  }

  // Maximum attempts reached
  if (attempt.attemptCount >= 5) {
    await prisma.verificationAttempt.updateMany({
      where: {
        id: attempt.id,
        status: "PENDING",
      },
      data: {
        status: "LOCKED",
        otpHash: null,
      },
    });

    return {
      success: false,
      message: "Too many attempts. Start verification again.",
    };
  }

  const isValid = verifyOTPHash(
    challengeId,
    otp,
    attempt.otpHash
  );

  // Incorrect OTP
  if (!isValid) {
    const nextAttemptCount = attempt.attemptCount + 1;

    await prisma.verificationAttempt.updateMany({
      where: {
        id: attempt.id,
        status: "PENDING",
        attemptCount: attempt.attemptCount,
        expiresAt: { gt: now },
      },
      data: {
        attemptCount: { increment: 1 },
        ...(nextAttemptCount >= 5
          ? {
              status: "LOCKED",
              otpHash: null,
            }
          : {}),
      },
    });

    return {
      success: false,
      message: nextAttemptCount >= 5
        ? "Too many attempts. Start verification again."
        : "Invalid verification code.",
    };
  }

  // Consume the challenge atomically.
  const consumed = await prisma.verificationAttempt.updateMany({
    where: {
      id: attempt.id,
      status: "PENDING",
      attemptCount: attempt.attemptCount,
      otpHash: attempt.otpHash,
      expiresAt: { gt: now },
    },
    data: {
      status: "SUCCESS",
      verifiedAt: now,
      otpHash: null,
    },
  });

  if (consumed.count !== 1) {
    return {
      success: false,
      message: "Verification challenge is no longer valid.",
    };
  }

  return {
    success: true,
    message: "OTP verified successfully.",
  };
}

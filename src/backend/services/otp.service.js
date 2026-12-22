
const crypto = require("node:crypto");

const OTP_EXPIRY_MINUTES = 5;

function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOTP(challengeId, otp) {
  const secret = process.env.AUTH_OTP_SECRET;

  if (!secret) {
    throw new Error("AUTH_OTP_SECRET is not configured.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${otp}`)
    .digest("hex");
}

function getOTPExpiry() {
  return new Date(
    Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
  );
}

function verifyOTPHash(challengeId, otp, storedHash) {
  const calculatedHash = hashOTP(challengeId, otp);

  const calculatedBuffer = Buffer.from(calculatedHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  return (
    storedBuffer.length === calculatedBuffer.length &&
    crypto.timingSafeEqual(calculatedBuffer, storedBuffer)
  );
}

module.exports = {
  generateOTP,
  hashOTP,
  getOTPExpiry,
  verifyOTPHash,
};

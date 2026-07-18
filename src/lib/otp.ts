import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { redis } from "@/lib/redis";

// OTP flow backed by Redis so the prod SMS provider (MSG91/Twilio — decision
// deferred) is a drop-in swap: only `deliver()` changes.
// Mock mode (anything but production): code is always 123456 and printed to
// the server console — nothing is sent anywhere.

const OTP_TTL_SEC = 300;
const MAX_VERIFY_ATTEMPTS = 5;
const RESEND_COOLDOWN_SEC = 30;
const MOCK_CODE = "123456";

// Mock also runs in production when OTP_MOCK=true (staging until MSG91/Twilio
// is wired). SECURITY: with the mock enabled anyone can log in to any phone
// number with 123456 — never launch publicly with OTP_MOCK=true.
const isMock = process.env.NODE_ENV !== "production" || process.env.OTP_MOCK === "true";

const codeKey = (phone: string) => `otp:code:${phone}`;
const attemptsKey = (phone: string) => `otp:attempts:${phone}`;
const cooldownKey = (phone: string) => `otp:cooldown:${phone}`;

const hash = (code: string) => createHash("sha256").update(code).digest();

async function deliver(phone: string, code: string): Promise<void> {
  if (isMock) {
    console.log(`[otp:mock] code for ${phone}: ${code}`);
    return;
  }
  throw new Error("Production OTP provider not configured yet");
}

export type OtpRequestResult =
  | { ok: true }
  | { ok: false; error: "COOLDOWN" };

export async function requestOtp(phone: string): Promise<OtpRequestResult> {
  const onCooldown = await redis.exists(cooldownKey(phone));
  if (onCooldown) return { ok: false, error: "COOLDOWN" };

  const code = isMock ? MOCK_CODE : randomInt(100000, 1000000).toString();

  await redis
    .multi()
    .set(codeKey(phone), hash(code).toString("hex"), "EX", OTP_TTL_SEC)
    .set(attemptsKey(phone), 0, "EX", OTP_TTL_SEC)
    .set(cooldownKey(phone), 1, "EX", RESEND_COOLDOWN_SEC)
    .exec();

  await deliver(phone, code);
  return { ok: true };
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const storedHex = await redis.get(codeKey(phone));
  if (!storedHex) return false;

  const attempts = await redis.incr(attemptsKey(phone));
  if (attempts > MAX_VERIFY_ATTEMPTS) {
    await redis.del(codeKey(phone), attemptsKey(phone));
    return false;
  }

  const stored = Buffer.from(storedHex, "hex");
  const candidate = hash(code);
  if (stored.length !== candidate.length || !timingSafeEqual(stored, candidate)) {
    return false;
  }

  // Single use
  await redis.del(codeKey(phone), attemptsKey(phone), cooldownKey(phone));
  return true;
}

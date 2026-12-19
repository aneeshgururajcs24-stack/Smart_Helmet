import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { User } from "../models/User.js";
import { env } from "../config/env.js";

const SALT_ROUNDS = 12;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function issueTokens(user) {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), userId: user.userId },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn },
  );
  const refreshToken = jwt.sign(
    { sub: user._id.toString(), userId: user.userId, type: "refresh" },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn },
  );
  return { accessToken, refreshToken };
}

function validateRegisterInput({ name, userId, phone, email, password }) {
  if (!name || String(name).trim().length < 2 || String(name).trim().length > 60) {
    return "Full name must be between 2 and 60 characters.";
  }
  if (!userId || !/^[a-zA-Z0-9._-]{3,20}$/.test(String(userId).trim())) {
    return "User ID must be 3–20 characters (letters, numbers, dot, dash, underscore).";
  }
  const cleanPhone = String(phone || "").replace(/[\s-]/g, "");
  if (!/^\+[1-9][0-9]{7,14}$/.test(cleanPhone)) {
    return "Phone number must include country code, e.g. +919876543210.";
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) {
    return "Enter a valid email address.";
  }
  if (!password || String(password).length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password must be at least 8 characters with at least one letter and one number.";
  }
  return null;
}

export async function register(req, res, next) {
  try {
    const validationError = validateRegisterInput(req.body || {});
    if (validationError) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: validationError });
    }

    const name = req.body.name.trim();
    const userId = req.body.userId.trim();
    const userIdLower = userId.toLowerCase();
    const email = req.body.email.trim().toLowerCase();
    const phone = req.body.phone.replace(/[\s-]/g, "");

    const existing = await User.findOne({ userIdLower });
    if (existing) {
      return res.status(409).json({
        error: "USER_ID_TAKEN",
        message: "That user ID is already taken. Try another one.",
      });
    }

    const passwordHash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
    const user = await User.create({ userId, userIdLower, name, email, phone, passwordHash });

    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    return res.status(201).json({
      user: user.toPublic(),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const userId = String(req.body?.userId || "").trim();
    const password = String(req.body?.password || "");

    if (!userId || !password) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "User ID and password are required." });
    }

    const user = await User.findOne({ userIdLower: userId.toLowerCase() }).select("+passwordHash");
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!valid) {
      return res.status(401).json({ error: "INVALID_CREDENTIALS", message: "Invalid user ID or password." });
    }

    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    return res.json({
      user: user.toPublic(),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const incoming = String(req.body?.refreshToken || "");
    if (!incoming) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "Refresh token is required." });
    }

    let payload;
    try {
      payload = jwt.verify(incoming, env.jwtRefreshSecret);
    } catch {
      return res.status(401).json({ error: "TOKEN_INVALID", message: "Refresh token expired or invalid." });
    }

    const user = await User.findById(payload.sub).select("+refreshTokenHash");
    if (!user || user.refreshTokenHash !== hashToken(incoming)) {
      return res.status(401).json({ error: "TOKEN_REVOKED", message: "Refresh token is no longer valid." });
    }

    // Rotate refresh token on every use
    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user.id, { refreshTokenHash: null });
    return res.json({ message: "Logged out successfully." });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res) {
  const identifier = String(req.body?.identifier || "").trim();
  if (identifier.length < 3) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: "Enter your user ID or email address." });
  }

  // Always return the same message so attackers cannot guess registered accounts
  return res.json({
    message: "If an account matches, recovery instructions will be sent.",
    deliveryConfigured: false,
  });
}

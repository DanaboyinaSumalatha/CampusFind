import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";

const SALT_ROUNDS = 12;

export async function register(request, response) {
  const { name, email, password } = request.validated.body;
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, role: "student" });
  response.status(201).json({ data: { user: publicUser(user), ...createSession(user) } });
}

export async function login(request, response, next) {
  const { email, password } = request.validated.body;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return next({ status: 401, code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." });
  }

  return response.json({ data: { user: publicUser(user), ...createSession(user) } });
}

export function currentUser(request, response) {
  response.json({ data: { user: publicUser(request.user) } });
}

function createSession(user) {
  const token = jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
  return { token, tokenType: "Bearer", expiresIn: env.JWT_EXPIRES_IN };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

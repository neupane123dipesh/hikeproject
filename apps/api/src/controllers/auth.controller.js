import User from '../models/User.js';
import { signToken } from '../utils/tokens.js';
import { validated } from '../middleware/validate.js';
import { conflict, unauthorized } from '../utils/HttpError.js';

export async function register(req, res) {
  const { name, email, password } = validated(req, 'body');

  const existing = await User.findOne({ email });
  if (existing) throw conflict('That email is already registered');

  const user = new User({ name, email });
  await user.setPassword(password);
  await user.save();

  res.status(201).json({ success: true, token: signToken(user._id), user: user.toPublicJSON() });
}

export async function login(req, res) {
  const { email, password } = validated(req, 'body');
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw unauthorized('Invalid email or password');
  }

  res.json({ success: true, token: signToken(user._id), user: user.toPublicJSON() });
}

export async function me(req, res) {
  res.json({ success: true, user: req.user.toPublicJSON() });
}

export async function updateMe(req, res) {
  const updates = validated(req, 'body');
  Object.assign(req.user, updates);
  await req.user.save();
  res.json({ success: true, user: req.user.toPublicJSON() });
}

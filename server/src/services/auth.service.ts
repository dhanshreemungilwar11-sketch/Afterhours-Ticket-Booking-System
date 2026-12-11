import bcrypt from 'bcryptjs';
import config from '../config/environment';
import * as userRepository from '../repositories/user.repository';
import ApiError from '../utils/ApiError';
import { signToken } from '../utils/tokens';
import { isDuplicateKey } from '../utils/dbErrors';
import type { PublicUser } from '../types/models';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

// Compared against when the email doesn't exist, so a login for an unknown
// email takes as long as one with a wrong password (no timing hint).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 4);

const emailTaken = () => ApiError.conflict('EMAIL_TAKEN', 'An account with this email already exists. Log in instead.');

export async function register({ name, email, password }: { name: string; email: string; password: string }): Promise<AuthResult> {
  const existing = await userRepository.findByEmailWithHash(email);
  if (existing) throw emailTaken();

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  let user: PublicUser;
  try {
    user = await userRepository.create({ name, email, passwordHash });
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the UNIQUE key catches the second.
    if (isDuplicateKey(error)) throw emailTaken();
    throw error;
  }
  return { token: signToken(user), user };
}

export async function login({ email, password }: { email: string; password: string }): Promise<AuthResult> {
  const found = await userRepository.findByEmailWithHash(email);
  const matches = await bcrypt.compare(password, found ? found.passwordHash : DUMMY_HASH);
  if (!found || !matches) {
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  const { passwordHash: _hidden, ...user } = found;
  return { token: signToken(user), user };
}

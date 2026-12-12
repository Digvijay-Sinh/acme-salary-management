import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors';
import { HrEmployee } from '../models/HrEmployee';
import { hrEmployeeRepository } from '../repositories/hrEmployee.repository';
import { verifyPassword } from '../utils/password';
import {
  AuthenticatedUser,
  AuthUserProfile,
  JwtTokenPayload,
  LoginInput,
  LoginResult,
  RefreshResult,
} from '../types/auth.types';

function toUserProfile(hrEmployee: HrEmployee, lastLoginAtOverride?: Date): AuthUserProfile {
  return {
    id: hrEmployee.id,
    fullName: hrEmployee.fullName,
    email: hrEmployee.email,
    isActive: hrEmployee.isActive,
    lastLoginAt: lastLoginAtOverride ?? hrEmployee.lastLoginAt ?? null,
  };
}

function signToken(
  hrEmployee: Pick<HrEmployee, 'id' | 'email'>,
  type: 'access' | 'refresh',
  secret: string,
  expiresIn: string
): string {
  const payload: JwtTokenPayload = {
    sub: hrEmployee.id,
    email: hrEmployee.email,
    type,
  };

  return jwt.sign(payload, secret, {
    expiresIn: expiresIn as SignOptions['expiresIn'],
  });
}

function verifyToken(
  token: string,
  secret: string,
  expectedType: 'access' | 'refresh'
): JwtTokenPayload {
  try {
    const decoded = jwt.verify(token, secret) as Partial<JwtTokenPayload>;
    if (!decoded || typeof decoded.sub !== 'string' || decoded.type !== expectedType) {
      throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
    }
    return decoded as JwtTokenPayload;
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
  }
}

async function verifyAndLoadActiveEmployee(
  token: string,
  secret: string,
  expectedType: 'access' | 'refresh'
): Promise<HrEmployee> {
  const payload = verifyToken(token, secret, expectedType);
  const hrEmployee = await hrEmployeeRepository.findActiveById(payload.sub);

  if (!hrEmployee) {
    throw new UnauthorizedError('Account is inactive or unavailable', 'ACCOUNT_INACTIVE');
  }

  return hrEmployee;
}

export const authService = {
  async login({ email, password }: LoginInput): Promise<LoginResult> {
    const hrEmployee = await hrEmployeeRepository.findByEmail(email);

    if (!hrEmployee || !hrEmployee.isActive) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await verifyPassword(password, hrEmployee.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const loginTimestamp = new Date();
    await hrEmployeeRepository.updateLastLogin(hrEmployee.id, loginTimestamp);

    return {
      user: toUserProfile(hrEmployee, loginTimestamp),
      accessToken: signToken(
        hrEmployee,
        'access',
        env.JWT_ACCESS_SECRET,
        env.JWT_ACCESS_EXPIRES_IN
      ),
      refreshToken: signToken(
        hrEmployee,
        'refresh',
        env.JWT_REFRESH_SECRET,
        env.JWT_REFRESH_EXPIRES_IN
      ),
    };
  },

  async refreshAccessToken(refreshToken: string): Promise<RefreshResult> {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is missing', 'REFRESH_TOKEN_MISSING');
    }

    const hrEmployee = await verifyAndLoadActiveEmployee(
      refreshToken,
      env.JWT_REFRESH_SECRET,
      'refresh'
    );

    return {
      user: toUserProfile(hrEmployee),
      accessToken: signToken(
        hrEmployee,
        'access',
        env.JWT_ACCESS_SECRET,
        env.JWT_ACCESS_EXPIRES_IN
      ),
    };
  },

  async verifyAccessToken(accessToken: string): Promise<AuthenticatedUser> {
    if (!accessToken) {
      throw new UnauthorizedError('Authentication required', 'AUTH_REQUIRED');
    }

    const hrEmployee = await verifyAndLoadActiveEmployee(
      accessToken,
      env.JWT_ACCESS_SECRET,
      'access'
    );

    return {
      id: hrEmployee.id,
      email: hrEmployee.email,
      fullName: hrEmployee.fullName,
    };
  },

  async getCurrentUser(userId: string): Promise<AuthUserProfile> {
    const hrEmployee = await hrEmployeeRepository.findActiveById(userId);
    if (!hrEmployee) {
      throw new UnauthorizedError('Account is inactive or unavailable', 'ACCOUNT_INACTIVE');
    }

    return toUserProfile(hrEmployee);
  },
};

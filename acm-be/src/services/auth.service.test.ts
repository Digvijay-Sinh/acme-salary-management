import { hashPasswordSync } from '../utils/password';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors';
import { HrEmployee } from '../models/HrEmployee';

const mockFindByEmail = vi.fn();
const mockFindActiveById = vi.fn();
const mockUpdateLastLogin = vi.fn();

vi.mock('../repositories/hrEmployee.repository', () => ({
  hrEmployeeRepository: {
    findByEmail: (...args: unknown[]) => mockFindByEmail(...args),
    findActiveById: (...args: unknown[]) => mockFindActiveById(...args),
    updateLastLogin: (...args: unknown[]) => mockUpdateLastLogin(...args),
  },
}));

import { authService } from './auth.service';

function makeHrEmployee(overrides: Partial<HrEmployee> = {}): HrEmployee {
  const passwordHash = hashPasswordSync('CorrectPass123!');
  return {
    id: 'hr-uuid-1',
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash,
    isActive: true,
    lastLoginAt: null,
    ...overrides,
  } as HrEmployee;
}

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('authenticates an active HR employee and returns tokens', async () => {
      const hr = makeHrEmployee();
      mockFindByEmail.mockResolvedValue(hr);
      mockUpdateLastLogin.mockResolvedValue(undefined);

      const result = await authService.login({
        email: 'maya.lin@acme.com',
        password: 'CorrectPass123!',
      });

      expect(result.user.id).toBe('hr-uuid-1');
      expect(result.user.email).toBe('maya.lin@acme.com');
      expect(result.user.lastLoginAt).toBeInstanceOf(Date);
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(mockUpdateLastLogin).toHaveBeenCalledWith('hr-uuid-1', expect.any(Date));
    });

    it('rejects unknown email with generic UnauthorizedError', async () => {
      mockFindByEmail.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'nobody@acme.com', password: 'any' })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rejects inactive HR employee with generic UnauthorizedError', async () => {
      mockFindByEmail.mockResolvedValue(makeHrEmployee({ isActive: false }));

      await expect(
        authService.login({ email: 'maya.lin@acme.com', password: 'CorrectPass123!' })
      ).rejects.toThrow('Invalid email or password');
    });

    it('rejects wrong password with generic UnauthorizedError', async () => {
      mockFindByEmail.mockResolvedValue(makeHrEmployee());

      await expect(
        authService.login({ email: 'maya.lin@acme.com', password: 'WrongPassword!' })
      ).rejects.toThrow('Invalid email or password');
    });
  });

  describe('refreshAccessToken', () => {
    it('issues a new access token when refresh token and active HR user are valid', async () => {
      const hr = makeHrEmployee();
      mockFindActiveById.mockResolvedValue(hr);

      const refreshToken = jwt.sign(
        { sub: hr.id, email: hr.email, type: 'refresh' },
        env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      );

      const result = await authService.refreshAccessToken(refreshToken);

      expect(result.user.id).toBe(hr.id);
      expect(result.accessToken).toBeTruthy();
    });

    it('rejects an access token passed as a refresh token', async () => {
      const wrongTypeToken = jwt.sign(
        { sub: 'hr-uuid-1', email: 'maya.lin@acme.com', type: 'access' },
        env.JWT_REFRESH_SECRET,
        { expiresIn: '15m' }
      );

      await expect(authService.refreshAccessToken(wrongTypeToken)).rejects.toThrow(
        UnauthorizedError
      );
    });

    it('rejects refresh when HR employee is inactive or not found', async () => {
      mockFindActiveById.mockResolvedValue(null);
      const refreshToken = jwt.sign(
        { sub: 'hr-uuid-1', email: 'maya.lin@acme.com', type: 'refresh' },
        env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      );

      await expect(authService.refreshAccessToken(refreshToken)).rejects.toThrow(
        UnauthorizedError
      );
    });
  });

  describe('verifyAccessToken', () => {
    it('returns authenticated user for valid access token', async () => {
      const hr = makeHrEmployee();
      mockFindActiveById.mockResolvedValue(hr);

      const accessToken = jwt.sign(
        { sub: hr.id, email: hr.email, type: 'access' },
        env.JWT_ACCESS_SECRET,
        { expiresIn: '15m' }
      );

      const user = await authService.verifyAccessToken(accessToken);
      expect(user).toEqual({
        id: 'hr-uuid-1',
        email: 'maya.lin@acme.com',
        fullName: 'Maya Lin',
      });
    });

    it('rejects missing or invalid access token', async () => {
      await expect(authService.verifyAccessToken('')).rejects.toThrow(UnauthorizedError);
      await expect(authService.verifyAccessToken('bad.token.value')).rejects.toThrow(
        UnauthorizedError
      );
    });

    it('rejects access token when HR employee is inactive', async () => {
      mockFindActiveById.mockResolvedValue(null);
      const accessToken = jwt.sign(
        { sub: 'hr-uuid-1', email: 'maya.lin@acme.com', type: 'access' },
        env.JWT_ACCESS_SECRET,
        { expiresIn: '15m' }
      );

      await expect(authService.verifyAccessToken(accessToken)).rejects.toThrow(
        UnauthorizedError
      );
    });
  });

  describe('getCurrentUser', () => {
    it('returns sanitized profile for active HR employee', async () => {
      const hr = makeHrEmployee();
      mockFindActiveById.mockResolvedValue(hr);

      const profile = await authService.getCurrentUser('hr-uuid-1');
      expect(profile).toEqual({
        id: 'hr-uuid-1',
        fullName: 'Maya Lin',
        email: 'maya.lin@acme.com',
        isActive: true,
        lastLoginAt: null,
      });
    });

    it('throws UnauthorizedError when HR employee is inactive or missing', async () => {
      mockFindActiveById.mockResolvedValue(null);

      await expect(authService.getCurrentUser('hr-uuid-1')).rejects.toThrow(UnauthorizedError);
    });
  });
});

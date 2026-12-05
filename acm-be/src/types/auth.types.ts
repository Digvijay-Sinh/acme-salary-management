export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthUserProfile {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: Date | null;
}

export interface JwtTokenPayload {
  sub: string;
  email: string;
  type: 'access' | 'refresh';
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: AuthUserProfile;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResult {
  user: AuthUserProfile;
  accessToken: string;
}

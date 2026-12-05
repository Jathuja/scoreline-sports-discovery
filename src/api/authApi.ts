import axios, { AxiosError } from 'axios';
import { ENV } from '../config/env';
import {
  DummyJsonUsersResponse,
  LoginCredentials,
  LoginResponse,
  RegisterCredentials,
  RegisterResponse,
  User,
} from '../features/auth/types';

export const authApiClient = axios.create({
  baseURL: ENV.AUTH_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const formatAuthErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const serverMessage = axiosError.response?.data?.message;
    if (serverMessage) {
      if (serverMessage.toLowerCase().includes('invalid credentials')) {
        return 'Invalid email or password. Please check your credentials and try again.';
      }
      return serverMessage;
    }
    if (
      axiosError.code === 'ECONNABORTED' ||
      axiosError.code === 'ERR_NETWORK' ||
      !axiosError.response
    ) {
      return 'Network error. Please check your internet connection and try again.';
    }
    if (axiosError.message) {
      return axiosError.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected authentication error occurred. Please try again.';
};

/**
 * Resolve a user's email address to their DummyJSON username because
 * DummyJSON /auth/login accepts username + password rather than email.
 */
export const resolveUsernameByEmailApi = async (
  email: string,
): Promise<string> => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('Please enter a valid email address.');
  }

  const filterResp = await authApiClient.get<DummyJsonUsersResponse>(
    `/users/filter?key=email&value=${encodeURIComponent(normalizedEmail)}`,
  );
  const filteredMatch = filterResp.data?.users?.find(
    u => u.email?.trim().toLowerCase() === normalizedEmail,
  );
  if (filteredMatch?.username) {
    return filteredMatch.username;
  }

  const searchResp = await authApiClient.get<DummyJsonUsersResponse>(
    `/users/search?q=${encodeURIComponent(normalizedEmail)}`,
  );
  const searchedMatch = searchResp.data?.users?.find(
    u => u.email?.trim().toLowerCase() === normalizedEmail,
  );
  if (searchedMatch?.username) {
    return searchedMatch.username;
  }

  throw new Error(
    'Invalid email or password. Please check your credentials and try again.',
  );
};

/**
 * Log in user via DummyJSON /auth/login, resolving email to username first when email is provided.
 */
export const loginApi = async (
  credentials: LoginCredentials,
): Promise<LoginResponse> => {
  const resolvedUsername = credentials.email?.trim()
    ? await resolveUsernameByEmailApi(credentials.email)
    : credentials.username?.trim() || '';

  if (!resolvedUsername) {
    throw new Error('Email address is required.');
  }

  const response = await authApiClient.post<LoginResponse>(
    '/auth/login',
    {
      username: resolvedUsername,
      password: credentials.password,
    },
  );
  return response.data;
};

/**
 * Register user via DummyJSON /users/add.
 * Note: DummyJSON simulates record creation and returns the created entity with an ID
 * without persisting the new user to its remote login directory.
 */
export const registerApi = async (
  credentials: RegisterCredentials,
): Promise<RegisterResponse> => {
  const response = await authApiClient.post<RegisterResponse>(
    '/users/add',
    {
      username: credentials.username.trim(),
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
      firstName: credentials.firstName.trim(),
      lastName: credentials.lastName.trim(),
    },
  );
  if (!response.data || typeof response.data.id !== 'number') {
    throw new Error('Registration did not return a valid account record.');
  }
  return response.data;
};

/**
 * Fetch authenticated user profile via /auth/me
 */
export const getCurrentUserApi = async (token: string): Promise<User> => {
  const response = await authApiClient.get<User>('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

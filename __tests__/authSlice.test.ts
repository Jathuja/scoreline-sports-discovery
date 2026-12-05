import {
  setupStore,
  clearAuthError,
  loginThunk,
  registerThunk,
  logoutThunk,
  restoreSessionThunk,
} from '../src/store';
import * as authApi from '../src/api/authApi';
import * as keychain from '../src/services/keychain';

jest.mock('../src/api/authApi', () => ({
  ...jest.requireActual('../src/api/authApi'),
  loginApi: jest.fn(),
  registerApi: jest.fn(),
  getCurrentUserApi: jest.fn(),
}));

jest.mock('../src/services/keychain');

describe('Redux Toolkit Auth Slice & Thunks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should have correct initial state', () => {
    const store = setupStore();
    expect(store.getState().auth).toEqual({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      isRestoringSession: true,
    });
  });

  it('should handle clearAuthError action', () => {
    const store = setupStore({
      auth: {
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: 'Invalid credentials',
        isRestoringSession: false,
      },
    });

    store.dispatch(clearAuthError());
    expect(store.getState().auth.error).toBeNull();
  });

  it('should handle successful loginThunk and persist token via Keychain', async () => {
    const mockUser = {
      id: 1,
      username: 'emilys',
      email: 'emilys@dummyjson.com',
      firstName: 'Emily',
      lastName: 'Smith',
      accessToken: 'dummy_token_123',
    };
    (authApi.loginApi as jest.Mock).mockResolvedValueOnce(mockUser);
    (keychain.saveAuthTokens as jest.Mock).mockResolvedValueOnce(true);

    const store = setupStore();
    await store.dispatch(loginThunk({ username: 'emilys', password: 'emilyspass' }));

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(true);
    expect(authState.user?.username).toBe('emilys');
    expect(authState.isLoading).toBe(false);
    expect(authState.error).toBeNull();
    expect(keychain.saveAuthTokens).toHaveBeenCalledWith(
      'dummy_token_123',
      undefined,
      'emilys',
    );
  });

  it('should handle failed loginThunk and set error message', async () => {
    (authApi.loginApi as jest.Mock).mockRejectedValueOnce(new Error('Invalid username or password'));

    const store = setupStore();
    await store.dispatch(loginThunk({ username: 'wrong', password: 'bad' }));

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(false);
    expect(authState.user).toBeNull();
    expect(authState.isLoading).toBe(false);
    expect(authState.error).toContain('Invalid username or password');
  });

  it('should reject loginThunk without fake offline bypass when API fails', async () => {
    (authApi.loginApi as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));

    const store = setupStore();
    await store.dispatch(
      loginThunk({ email: 'emily.johnson@x.dummyjson.com', password: 'wrong' }),
    );

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(false);
    expect(authState.user).toBeNull();
    expect(authState.error).toContain('Network Error');
    expect(keychain.saveAuthTokens).not.toHaveBeenCalled();
  });

  it('should handle registerThunk fulfilled without authenticating user', async () => {
    const mockCreatedUser = {
      id: 105,
      username: 'newbie',
      email: 'newbie@example.com',
      firstName: 'New',
      lastName: 'User',
    };
    (authApi.registerApi as jest.Mock).mockResolvedValueOnce(mockCreatedUser);

    const store = setupStore();
    const action = await store.dispatch(
      registerThunk({
        firstName: 'New',
        lastName: 'User',
        username: 'newbie',
        email: 'newbie@example.com',
        password: 'password123',
      }),
    );

    const authState = store.getState().auth;
    expect(registerThunk.fulfilled.match(action)).toBe(true);
    expect(authState.isAuthenticated).toBe(false);
    expect(authState.user).toBeNull();
    expect(authState.isLoading).toBe(false);
    expect(authState.error).toBeNull();
  });

  it('should clear Keychain tokens and stay unauthenticated when restoreSessionThunk receives 401', async () => {
    (keychain.getAuthTokens as jest.Mock).mockResolvedValueOnce({
      accessToken: 'expired_token',
      username: 'emilys',
    });
    const unauthorizedError = {
      isAxiosError: true,
      response: { status: 401 },
    };
    (authApi.getCurrentUserApi as jest.Mock).mockRejectedValueOnce(unauthorizedError);
    (keychain.clearAuthTokens as jest.Mock).mockResolvedValueOnce(true);

    const store = setupStore();
    await store.dispatch(restoreSessionThunk());

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(false);
    expect(authState.user).toBeNull();
    expect(authState.isRestoringSession).toBe(false);
    expect(keychain.clearAuthTokens).toHaveBeenCalled();
  });

  it('should handle restoreSessionThunk when token is present', async () => {
    (keychain.getAuthTokens as jest.Mock).mockResolvedValueOnce({
      accessToken: 'saved_token_123',
      username: 'emilys',
    });
    (authApi.getCurrentUserApi as jest.Mock).mockResolvedValueOnce({
      id: 1,
      username: 'emilys',
      email: 'emilys@dummyjson.com',
      firstName: 'Emily',
      lastName: 'Smith',
    });

    const store = setupStore();
    await store.dispatch(restoreSessionThunk());

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(true);
    expect(authState.user?.username).toBe('emilys');
    expect(authState.isRestoringSession).toBe(false);
  });

  it('should handle logoutThunk by clearing Keychain tokens and resetting state', async () => {
    (keychain.clearAuthTokens as jest.Mock).mockResolvedValueOnce(true);

    const store = setupStore({
      auth: {
        user: {
          id: 1,
          username: 'emilys',
          email: 'emilys@dummyjson.com',
          firstName: 'Emily',
          lastName: 'Smith',
        },
        isAuthenticated: true,
        isLoading: false,
        error: null,
        isRestoringSession: false,
      },
    });

    await store.dispatch(logoutThunk());

    const authState = store.getState().auth;
    expect(authState.isAuthenticated).toBe(false);
    expect(authState.user).toBeNull();
    expect(keychain.clearAuthTokens).toHaveBeenCalled();
  });
});

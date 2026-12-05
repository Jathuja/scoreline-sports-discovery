import {
  loginApi,
  registerApi,
  getCurrentUserApi,
  formatAuthErrorMessage,
  authApiClient,
} from '../src/api/authApi';

jest.mock('axios', () => {
  const actualAxios = jest.requireActual('axios');
  const mockAxiosInstance = {
    post: jest.fn(),
    get: jest.fn(),
  };
  return {
    ...actualAxios,
    create: jest.fn(() => mockAxiosInstance),
    isAxiosError: actualAxios.isAxiosError,
  };
});

describe('DummyJSON Auth API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should resolve email to username and execute login POST request to /auth/login', async () => {
    const mockFilterResponse = {
      data: {
        users: [
          {
            id: 1,
            username: 'emilys',
            email: 'emily.johnson@x.dummyjson.com',
            firstName: 'Emily',
            lastName: 'Johnson',
          },
        ],
      },
    };
    const mockLoginResponse = {
      data: {
        id: 1,
        username: 'emilys',
        email: 'emily.johnson@x.dummyjson.com',
        firstName: 'Emily',
        lastName: 'Johnson',
        accessToken: 'mock_access_token',
      },
    };
    (authApiClient.get as jest.Mock).mockResolvedValueOnce(mockFilterResponse);
    (authApiClient.post as jest.Mock).mockResolvedValueOnce(mockLoginResponse);

    const result = await loginApi({
      email: 'Emily.Johnson@x.dummyjson.com',
      password: 'emilyspass',
    });

    expect(authApiClient.get).toHaveBeenCalledWith(
      '/users/filter?key=email&value=emily.johnson%40x.dummyjson.com',
    );
    expect(authApiClient.post).toHaveBeenCalledWith('/auth/login', {
      username: 'emilys',
      password: 'emilyspass',
    });
    expect(result.username).toBe('emilys');
    expect(result.accessToken).toBe('mock_access_token');
  });

  it('should reject login when email does not resolve to any user', async () => {
    (authApiClient.get as jest.Mock)
      .mockResolvedValueOnce({ data: { users: [] } })
      .mockResolvedValueOnce({ data: { users: [] } });

    await expect(
      loginApi({ email: 'unknown@example.com', password: 'password123' }),
    ).rejects.toThrow(
      'Invalid email or password. Please check your credentials and try again.',
    );
    expect(authApiClient.post).not.toHaveBeenCalled();
  });

  it('should execute login POST request directly when username is provided', async () => {
    const mockResponse = {
      data: {
        id: 1,
        username: 'emilys',
        email: 'emilys@dummyjson.com',
        firstName: 'Emily',
        lastName: 'Smith',
        accessToken: 'mock_access_token',
      },
    };
    (authApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

    const result = await loginApi({ username: 'emilys', password: 'emilyspass' });

    expect(authApiClient.post).toHaveBeenCalledWith('/auth/login', {
      username: 'emilys',
      password: 'emilyspass',
    });
    expect(result.username).toBe('emilys');
    expect(result.accessToken).toBe('mock_access_token');
  });

  it('should execute registration POST request to /users/add', async () => {
    const mockResponse = {
      data: {
        id: 101,
        username: 'alexm',
        email: 'alex@example.com',
        firstName: 'Alex',
        lastName: 'Morgan',
      },
    };
    (authApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

    const result = await registerApi({
      username: 'alexm',
      email: 'alex@example.com',
      password: 'password123',
      firstName: 'Alex',
      lastName: 'Morgan',
    });

    expect(authApiClient.post).toHaveBeenCalledWith('/users/add', {
      username: 'alexm',
      email: 'alex@example.com',
      password: 'password123',
      firstName: 'Alex',
      lastName: 'Morgan',
    });
    expect(result.id).toBe(101);
    expect(result.firstName).toBe('Alex');
  });

  it('should execute get current user GET request to /auth/me with bearer header', async () => {
    const mockResponse = {
      data: {
        id: 1,
        username: 'emilys',
        email: 'emilys@dummyjson.com',
        firstName: 'Emily',
        lastName: 'Smith',
      },
    };
    (authApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

    const result = await getCurrentUserApi('test_bearer_token');

    expect(authApiClient.get).toHaveBeenCalledWith('/auth/me', {
      headers: {
        Authorization: 'Bearer test_bearer_token',
      },
    });
    expect(result.email).toBe('emilys@dummyjson.com');
  });

  it('should format error message from server response or fallback', () => {
    const standardError = new Error('Network timeout');
    expect(formatAuthErrorMessage(standardError)).toBe('Network timeout');

    const unknownError = 'string error';
    expect(formatAuthErrorMessage(unknownError)).toBe(
      'An unexpected authentication error occurred. Please try again.',
    );
  });
});

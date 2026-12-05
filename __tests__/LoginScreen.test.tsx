import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { setupStore } from '../src/store';
import { LoginScreen } from '../src/features/auth/screens/LoginScreen';
import * as authApi from '../src/api/authApi';
import * as keychain from '../src/services/keychain';

jest.mock('../src/api/authApi', () => ({
  ...jest.requireActual('../src/api/authApi'),
  loginApi: jest.fn(),
}));

jest.mock('../src/services/keychain', () => ({
  saveAuthTokens: jest.fn(() => Promise.resolve(true)),
  getAuthTokens: jest.fn(() => Promise.resolve(null)),
  clearAuthTokens: jest.fn(() => Promise.resolve(true)),
}));

describe('LoginScreen Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render email, password, visibility toggle, and Sign In button without demo shortcuts', () => {
    const store = setupStore();
    const { getByTestId, getByText, queryByTestId, queryByText } = render(
      <Provider store={store}>
        <LoginScreen onNavigateToRegister={jest.fn()} />
      </Provider>,
    );

    expect(getByTestId('login-email-input')).toBeTruthy();
    expect(getByTestId('login-password-input')).toBeTruthy();
    expect(getByTestId('login-password-input-toggle-password')).toBeTruthy();
    expect(getByTestId('login-submit-button')).toBeTruthy();
    expect(getByTestId('switch-to-register-button')).toBeTruthy();
    expect(getByText('Sign in to discover teams, leagues & players')).toBeTruthy();

    expect(queryByTestId('demo-credentials-button')).toBeNull();
    expect(queryByText(/Use Demo Account/i)).toBeNull();
  });

  it('should show validation errors when submitted with empty fields', () => {
    const store = setupStore();
    const { getByTestId, getByText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>,
    );

    fireEvent.press(getByTestId('login-submit-button'));

    expect(getByText('Email address is required')).toBeTruthy();
    expect(getByText('Password is required')).toBeTruthy();
  });

  it('should validate invalid email format before submitting', () => {
    const store = setupStore();
    const { getByTestId, getByText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>,
    );

    fireEvent.changeText(getByTestId('login-email-input'), 'not-an-email');
    fireEvent.changeText(getByTestId('login-password-input'), 'secret123');
    fireEvent.press(getByTestId('login-submit-button'));

    expect(getByText('Please enter a valid email address')).toBeTruthy();
    expect(authApi.loginApi).not.toHaveBeenCalled();
  });

  it('should toggle password visibility', () => {
    const store = setupStore();
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>,
    );

    expect(getByTestId('login-password-input').props.secureTextEntry).toBe(true);
    fireEvent.press(getByTestId('login-password-input-toggle-password'));
    expect(getByTestId('login-password-input').props.secureTextEntry).toBe(false);
  });

  it('should authenticate via email and display loading state while preventing duplicate submissions', async () => {
    let resolveLogin: (value: any) => void = () => {};
    (authApi.loginApi as jest.Mock).mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveLogin = resolve;
        }),
    );
    (keychain.saveAuthTokens as jest.Mock).mockResolvedValue(true);

    const store = setupStore();
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>,
    );

    fireEvent.changeText(
      getByTestId('login-email-input'),
      'emily.johnson@x.dummyjson.com',
    );
    fireEvent.changeText(getByTestId('login-password-input'), 'emilyspass');

    fireEvent.press(getByTestId('login-submit-button'));
    fireEvent.press(getByTestId('login-submit-button'));

    expect(authApi.loginApi).toHaveBeenCalledTimes(1);
    expect(authApi.loginApi).toHaveBeenCalledWith({
      email: 'emily.johnson@x.dummyjson.com',
      password: 'emilyspass',
    });

    resolveLogin({
      id: 1,
      username: 'emilys',
      email: 'emily.johnson@x.dummyjson.com',
      firstName: 'Emily',
      lastName: 'Johnson',
      accessToken: 'jwt_token',
    });

    await waitFor(() => {
      expect(store.getState().auth.isAuthenticated).toBe(true);
    });
  });

  it('should navigate to register when Sign Up is pressed', () => {
    const store = setupStore();
    const handleNavigate = jest.fn();
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen onNavigateToRegister={handleNavigate} />
      </Provider>,
    );

    fireEvent.press(getByTestId('switch-to-register-button'));
    expect(handleNavigate).toHaveBeenCalledTimes(1);
  });
});

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { setupStore } from '../src/store';
import { RegisterScreen } from '../src/features/auth/screens/RegisterScreen';
import * as authApi from '../src/api/authApi';

jest.mock('../src/api/authApi', () => ({
  ...jest.requireActual('../src/api/authApi'),
  registerApi: jest.fn(),
}));

describe('RegisterScreen Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render all registration fields and create account button', () => {
    const store = setupStore();
    const { getByTestId, getByText } = render(
      <Provider store={store}>
        <RegisterScreen />
      </Provider>,
    );

    expect(getByTestId('register-firstname-input')).toBeTruthy();
    expect(getByTestId('register-lastname-input')).toBeTruthy();
    expect(getByTestId('register-username-input')).toBeTruthy();
    expect(getByTestId('register-email-input')).toBeTruthy();
    expect(getByTestId('register-password-input')).toBeTruthy();
    expect(getByTestId('register-confirm-password-input')).toBeTruthy();
    expect(getByTestId('register-submit-button')).toBeTruthy();
    expect(getByText('Create your sports discovery account')).toBeTruthy();
  });

  it('should validate email format, password length, and confirm password match', () => {
    const store = setupStore();
    const { getByTestId, getByText } = render(
      <Provider store={store}>
        <RegisterScreen />
      </Provider>,
    );

    fireEvent.changeText(getByTestId('register-firstname-input'), 'Jane');
    fireEvent.changeText(getByTestId('register-lastname-input'), 'Doe');
    fireEvent.changeText(getByTestId('register-username-input'), 'janedoe');
    fireEvent.changeText(getByTestId('register-email-input'), 'invalid-email');
    fireEvent.changeText(getByTestId('register-password-input'), '123');
    fireEvent.changeText(getByTestId('register-confirm-password-input'), '456');

    fireEvent.press(getByTestId('register-submit-button'));

    expect(getByText('Please enter a valid email address')).toBeTruthy();
    expect(getByText('Password must be at least 6 characters')).toBeTruthy();
    expect(getByText('Passwords do not match')).toBeTruthy();
  });

  it('should display honest success banner only after API succeeds', async () => {
    (authApi.registerApi as jest.Mock).mockResolvedValueOnce({
      id: 209,
      firstName: 'Alex',
      lastName: 'Morgan',
      username: 'alexmorgan',
      email: 'alex@example.com',
    });

    const store = setupStore();
    const handleNavigate = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <Provider store={store}>
        <RegisterScreen onNavigateToLogin={handleNavigate} />
      </Provider>,
    );

    expect(queryByTestId('register-success-banner')).toBeNull();

    fireEvent.changeText(getByTestId('register-firstname-input'), 'Alex');
    fireEvent.changeText(getByTestId('register-lastname-input'), 'Morgan');
    fireEvent.changeText(getByTestId('register-username-input'), 'alexmorgan');
    fireEvent.changeText(getByTestId('register-email-input'), 'alex@example.com');
    fireEvent.changeText(getByTestId('register-password-input'), 'password123');
    fireEvent.changeText(
      getByTestId('register-confirm-password-input'),
      'password123',
    );

    fireEvent.press(getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(getByTestId('register-success-banner')).toBeTruthy();
    });

    fireEvent.press(getByTestId('register-success-signin-button'));
    expect(handleNavigate).toHaveBeenCalledTimes(1);
  });

  it('should trigger navigation back to login screen', () => {
    const store = setupStore();
    const handleNavigate = jest.fn();
    const { getByTestId } = render(
      <Provider store={store}>
        <RegisterScreen onNavigateToLogin={handleNavigate} />
      </Provider>,
    );

    fireEvent.press(getByTestId('switch-to-login-button'));
    expect(handleNavigate).toHaveBeenCalledTimes(1);
  });
});

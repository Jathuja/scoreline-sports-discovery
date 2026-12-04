import React from 'react';
import { Linking } from 'react-native';
import { render, waitFor, act } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setupStore, setUser } from '../src/store';
import { RootNavigator, rootNavigationRef } from '../src/navigation/RootNavigator';

jest.mock('../src/services/keychain', () => ({
  getAuthTokens: jest.fn(() => Promise.resolve(null)),
  saveAuthTokens: jest.fn(() => Promise.resolve(true)),
  clearAuthTokens: jest.fn(() => Promise.resolve(true)),
  hasValidSession: jest.fn(() => Promise.resolve(false)),
}));

jest.mock('../src/api/authApi', () => ({
  loginApi: jest.fn(),
  registerApi: jest.fn(),
  getCurrentUserApi: jest.fn(),
  formatAuthErrorMessage: jest.fn(() => 'Auth error'),
}));

jest.mock('../src/api/sportsApi', () => ({
  searchTeamsApi: jest.fn(() => Promise.resolve([])),
  searchLeaguesApi: jest.fn(() => Promise.resolve([])),
  searchPlayersApi: jest.fn(() => Promise.resolve([])),
  getTeamDetailsApi: jest.fn(() => Promise.resolve(null)),
  getLeagueDetailsApi: jest.fn(() => Promise.resolve(null)),
  getPlayerDetailsApi: jest.fn(() => Promise.resolve(null)),
  getAllSportsApi: jest.fn(() => Promise.resolve([])),
  getLeagueTeamsApi: jest.fn(() => Promise.resolve([])),
  getTeamPlayersApi: jest.fn(() => Promise.resolve([])),
  formatSportsErrorMessage: jest.fn(() => 'Sports error'),
}));

describe('RootNavigator Initialization & Deferred Deep Linking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  it('hydrates persisted favourites on startup once authenticated', async () => {
    const persisted = [
      { id: '133604', name: 'Arsenal', type: 'team' },
    ];
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
      if (key === '@scoreline/favourites') {
        return Promise.resolve(JSON.stringify(persisted));
      }
      return Promise.resolve(null);
    });

    const { getAuthTokens } = require('../src/services/keychain');
    (getAuthTokens as jest.Mock).mockResolvedValueOnce({
      accessToken: 'token_abc',
      username: 'emilys',
    });
    const { getCurrentUserApi } = require('../src/api/authApi');
    (getCurrentUserApi as jest.Mock).mockResolvedValueOnce({
      id: 1,
      username: 'emilys',
      email: 'emilys@dummyjson.com',
      firstName: 'Emily',
      lastName: 'Smith',
    });

    const store = setupStore();
    render(
      <Provider store={store}>
        <RootNavigator />
      </Provider>,
    );

    await waitFor(() => {
      expect(store.getState().auth.isAuthenticated).toBe(true);
      expect(store.getState().favourites.isLoaded).toBe(true);
      expect(store.getState().favourites.items).toEqual(persisted);
    });
  });

  it('defers incoming deep link while logged out and navigates after login without bypassing auth', async () => {
    const getInitialSpy = jest
      .spyOn(Linking, 'getInitialURL')
      .mockResolvedValueOnce('scoreline://team/133604');
    const isReadySpy = jest
      .spyOn(rootNavigationRef, 'isReady')
      .mockReturnValue(true);
    const navigateSpy = jest
      .spyOn(rootNavigationRef, 'navigate')
      .mockImplementation(() => undefined);

    const store = setupStore();
    render(
      <Provider store={store}>
        <RootNavigator />
      </Provider>,
    );

    // Must remain unauthenticated and not navigate before login
    await waitFor(() => {
      expect(store.getState().auth.isRestoringSession).toBe(false);
    });
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(navigateSpy).not.toHaveBeenCalled();

    // Simulate user completing login
    await act(async () => {
      store.dispatch(
        setUser({
          id: 1,
          username: 'emilys',
          email: 'emilys@dummyjson.com',
          firstName: 'Emily',
          lastName: 'Smith',
        }),
      );
    });

    await waitFor(() => {
      expect(navigateSpy).toHaveBeenCalledWith('TeamDetails', {
        id: '133604',
      });
    });

    getInitialSpy.mockRestore();
    isReadySpy.mockRestore();
    navigateSpy.mockRestore();
  });
});

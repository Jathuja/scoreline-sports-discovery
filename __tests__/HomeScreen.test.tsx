import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { setupStore } from '../src/store';
import { HomeScreen } from '../src/features/home/screens/HomeScreen';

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
  formatSportsErrorMessage: jest.fn((e: unknown) =>
    e instanceof Error ? e.message : String(e),
  ),
}));

const {
  getAllSportsApi,
  searchLeaguesApi,
} = require('../src/api/sportsApi');

const renderWithStore = async (preloadedDiscovery = {}) => {
  const testStore = setupStore({
    discovery: {
      sports: [],
      searchTeams: [],
      searchLeagues: [],
      searchPlayers: [],
      selectedTeam: null,
      selectedLeague: null,
      selectedPlayer: null,
      leagueTeams: [],
      teamPlayers: [],
      isSearching: false,
      isLoadingDetails: false,
      searchError: null,
      detailsError: null,
      ...preloadedDiscovery,
    },
  });
  const utils = render(
    <Provider store={testStore}>
      <HomeScreen />
    </Provider>,
  );
  await waitFor(() => {
    expect(getAllSportsApi).toHaveBeenCalled();
  });
  return {
    ...utils,
    store: testStore,
  };
};

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAllSportsApi.mockResolvedValue([]);
    searchLeaguesApi.mockResolvedValue([]);
  });

  it('renders without crashing', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('home-screen-container')).toBeTruthy();
  });

  it('renders brand name', async () => {
    const { getByText } = await renderWithStore();
    expect(getByText('Scoreline')).toBeTruthy();
  });

  it('renders index number 234089P', async () => {
    const { getByText } = await renderWithStore();
    expect(getByText('Index Number: 234089P')).toBeTruthy();
  });

  it('renders discovery card', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('home-overview-card')).toBeTruthy();
  });

  it('renders Search Sports button', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('home-explore-search-button')).toBeTruthy();
  });

  it('renders Quick Jump card for deep link demo', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('home-quick-links-card')).toBeTruthy();
  });

  it('renders Arsenal deep link button', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('quick-team-button')).toBeTruthy();
  });

  it('renders Premier League deep link button', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('quick-league-button')).toBeTruthy();
  });

  it('renders sports categories section and default Soccer chip', async () => {
    const { getByTestId } = await renderWithStore();
    expect(getByTestId('home-categories-card')).toBeTruthy();
    expect(getByTestId('sport-chip-Soccer')).toBeTruthy();
  });

  it('shows error state with retry when sport league loading fails', async () => {
    searchLeaguesApi.mockRejectedValueOnce(new Error('Rate limit exceeded'));
    const { getByTestId } = await renderWithStore();
    fireEvent.press(getByTestId('sport-chip-Soccer'));
    await waitFor(() => {
      expect(getByTestId('home-leagues-error')).toBeTruthy();
    });

    searchLeaguesApi.mockResolvedValueOnce([
      { idLeague: '4328', strLeague: 'Premier League', strSport: 'Soccer' },
    ]);
    fireEvent.press(getByTestId('home-leagues-error-retry-button'));
    await waitFor(() => {
      expect(searchLeaguesApi).toHaveBeenCalledTimes(2);
      expect(getByTestId('home-league-4328')).toBeTruthy();
    });
  });

  it('shows empty state when no leagues match selected sport', async () => {
    searchLeaguesApi.mockResolvedValueOnce([]);
    const { getByTestId } = await renderWithStore();
    fireEvent.press(getByTestId('sport-chip-Cricket'));
    await waitFor(() => {
      expect(getByTestId('home-leagues-empty')).toBeTruthy();
    });
  });
});

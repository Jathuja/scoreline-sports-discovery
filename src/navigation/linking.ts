import { getStateFromPath, type LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';
import { ENV } from '../config/env';

export type PendingDeepLink =
  | { name: 'TeamDetails'; params: { id: string } }
  | { name: 'LeagueDetails'; params: { id: string } }
  | { name: 'PlayerDetails'; params: { id: string } };

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    `${ENV.APP_SCHEME}://`,
    'scoreline://',
    'https://scoreline.app',
  ],
  config: {
    screens: {
      Main: {
        screens: {
          HomeTab: 'home',
          SearchTab: 'search',
          FavouritesTab: 'favourites',
          ProfileTab: 'profile',
        },
      },
      TeamDetails: 'team/:id',
      LeagueDetails: 'league/:id',
      PlayerDetails: 'player/:id',
    },
  },
};

/**
 * Parses an incoming deep link URL into a typed detail screen target,
 * or null if the URL does not match a known detail route.
 */
export const parseDeepLinkUrl = (url: string): PendingDeepLink | null => {
  if (!url) {
    return null;
  }

  const matchedPrefix = linking.prefixes.find(prefix => url.startsWith(prefix));
  if (!matchedPrefix) {
    return null;
  }

  const rawPath = url.slice(matchedPrefix.length).replace(/^\/+/, '');
  if (!rawPath) {
    return null;
  }

  const state = getStateFromPath(rawPath, linking.config);
  const route = state?.routes?.[state.routes.length - 1];
  if (!route) {
    return null;
  }

  const id = (route.params as { id?: string } | undefined)?.id;
  if (
    id &&
    (route.name === 'TeamDetails' ||
      route.name === 'LeagueDetails' ||
      route.name === 'PlayerDetails')
  ) {
    return { name: route.name, params: { id } };
  }

  return null;
};

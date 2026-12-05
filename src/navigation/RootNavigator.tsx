import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, StatusBar } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  createNavigationContainerRef,
} from '@react-navigation/native';
import {
  useAppDispatch,
  useAppSelector,
  restoreSessionThunk,
  loadThemeThunk,
  loadFavouritesThunk,
} from '../store';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { linking, parseDeepLinkUrl, type PendingDeepLink } from './linking';
import type { RootStackParamList } from './types';
import { ThemeProvider, useAppTheme } from '../theme';
import { ScreenContainer } from '../components/common/ScreenContainer';
import { LoadingView } from '../components/feedback/LoadingView';

export const rootNavigationRef =
  createNavigationContainerRef<RootStackParamList>();

const RootNavigatorContent: React.FC = () => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, isRestoringSession } = useAppSelector(
    state => state.auth,
  );
  const activeTheme = useAppTheme();
  const [pendingDeepLink, setPendingDeepLink] =
    useState<PendingDeepLink | null>(null);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const checkedInitialUrlRef = useRef(false);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    dispatch(loadThemeThunk());
    dispatch(restoreSessionThunk());
  }, [dispatch]);

  // Hydrate persisted favourites as soon as the user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(loadFavouritesThunk());
    }
  }, [dispatch, isAuthenticated]);

  // Capture incoming warm-start deep links while logged out so we navigate after login
  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (!isAuthenticatedRef.current) {
        const parsed = parseDeepLinkUrl(url);
        if (parsed) {
          setPendingDeepLink(parsed);
        }
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);

  // Capture cold-start deep link if session restoration completes unauthenticated
  useEffect(() => {
    if (isRestoringSession || checkedInitialUrlRef.current) {
      return;
    }
    checkedInitialUrlRef.current = true;
    if (!isAuthenticated) {
      Linking.getInitialURL()
        .then(url => {
          if (url) {
            const parsed = parseDeepLinkUrl(url);
            if (parsed) {
              setPendingDeepLink(parsed);
            }
          }
        })
        .catch(() => {
          // Ignore malformed initial URL errors
        });
    }
  }, [isRestoringSession, isAuthenticated]);

  const flushPendingDeepLink = useCallback(() => {
    if (
      isAuthenticated &&
      pendingDeepLink &&
      rootNavigationRef.isReady()
    ) {
      const target = pendingDeepLink;
      setPendingDeepLink(null);
      rootNavigationRef.navigate(target.name, target.params);
    }
  }, [isAuthenticated, pendingDeepLink]);

  useEffect(() => {
    flushPendingDeepLink();
  }, [flushPendingDeepLink]);

  if (isRestoringSession) {
    return (
      <ScreenContainer testID="session-restoring-container">
        <LoadingView message="Checking secure authentication session..." />
      </ScreenContainer>
    );
  }

  const navTheme = {
    ...(activeTheme.isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(activeTheme.isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: activeTheme.colors.background,
      card: activeTheme.colors.surface,
      text: activeTheme.colors.textPrimary,
      border: activeTheme.colors.border,
      primary: activeTheme.colors.primary,
    },
  };

  return (
    <>
      <StatusBar
        barStyle={activeTheme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={activeTheme.colors.surface}
      />
      <NavigationContainer
        key={isAuthenticated ? 'main-nav' : 'auth-nav'}
        ref={rootNavigationRef}
        linking={isAuthenticated ? linking : undefined}
        theme={navTheme}
        onReady={flushPendingDeepLink}>
        {isAuthenticated ? <MainNavigator /> : <AuthNavigator />}
      </NavigationContainer>
    </>
  );
};

export const RootNavigator: React.FC = () => {
  const themeMode = useAppSelector(state => state.app.themeMode);

  return (
    <ThemeProvider mode={themeMode}>
      <RootNavigatorContent />
    </ThemeProvider>
  );
};

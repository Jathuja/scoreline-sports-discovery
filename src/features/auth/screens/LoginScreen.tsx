import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TextInput,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useAppDispatch, useAppSelector } from '../../../store';
import { loginThunk, clearAuthError } from '../slices/authSlice';
import { theme, useAppTheme } from '../../../theme';
import { Typography } from '../../../components/common/Typography';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/Input';
import { ScreenContainer } from '../../../components/common/ScreenContainer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginScreenProps {
  onNavigateToRegister?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToRegister,
}) => {
  const dispatch = useAppDispatch();
  const activeTheme = useAppTheme();
  const { isLoading, error } = useAppSelector(state => state.auth);

  const passwordInputRef = useRef<TextInput>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clientErrors, setClientErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const validate = (): boolean => {
    const errs: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errs.email = 'Email address is required';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!password) {
      errs.password = 'Password is required';
    }
    setClientErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    if (isLoading) {
      return;
    }
    Keyboard.dismiss();
    dispatch(clearAuthError());
    if (!validate()) {
      return;
    }
    await dispatch(
      loginThunk({
        email: email.trim().toLowerCase(),
        password,
      }),
    );
  };

  const handleNavigateRegister = () => {
    if (isLoading) {
      return;
    }
    Keyboard.dismiss();
    dispatch(clearAuthError());
    onNavigateToRegister?.();
  };

  return (
    <ScreenContainer noPadding testID="login-screen-container">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          testID="login-screen-scroll">
          <View style={styles.header}>
            <View
              style={[
                styles.brandBadge,
                { backgroundColor: activeTheme.colors.primary },
              ]}>
              <Icon
                name="award"
                size={28}
                color={activeTheme.colors.textInverse}
              />
            </View>
            <Typography variant="h1" color="primary" align="center">
              Scoreline
            </Typography>
            <Typography
              variant="body"
              color="secondary"
              align="center"
              style={styles.subtitle}>
              Sign in to discover teams, leagues & players
            </Typography>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: activeTheme.colors.surface,
                borderColor: activeTheme.colors.border,
              },
            ]}>
            <Typography variant="h3" style={styles.cardTitle}>
              Welcome Back
            </Typography>

            {error ? (
              <View
                testID="login-error-banner"
                accessibilityRole="alert"
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: `${activeTheme.colors.error}18`,
                    borderColor: `${activeTheme.colors.error}45`,
                  },
                ]}>
                <Icon
                  name="alert-circle"
                  size={16}
                  color={activeTheme.colors.error}
                  style={styles.bannerIcon}
                />
                <Typography
                  variant="bodySmall"
                  color="error"
                  style={styles.bannerText}>
                  {error}
                </Typography>
              </View>
            ) : null}

            <Input
              testID="login-email-input"
              label="Email Address"
              placeholder="name@example.com"
              leftIcon="mail"
              value={email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!isLoading}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              onChangeText={text => {
                setEmail(text);
                if (error) {
                  dispatch(clearAuthError());
                }
                if (clientErrors.email) {
                  setClientErrors(prev => ({ ...prev, email: undefined }));
                }
              }}
              error={clientErrors.email}
            />

            <Input
              ref={passwordInputRef}
              testID="login-password-input"
              label="Password"
              placeholder="Enter your password"
              leftIcon="lock"
              value={password}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              returnKeyType="go"
              editable={!isLoading}
              onSubmitEditing={handleLogin}
              onChangeText={text => {
                setPassword(text);
                if (error) {
                  dispatch(clearAuthError());
                }
                if (clientErrors.password) {
                  setClientErrors(prev => ({ ...prev, password: undefined }));
                }
              }}
              error={clientErrors.password}
            />

            <Button
              testID="login-submit-button"
              title="Sign In"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              variant="primary"
              style={styles.submitButton}
            />
          </View>

          {onNavigateToRegister ? (
            <View style={styles.footer}>
              <Typography variant="bodySmall" color="secondary">
                Don't have an account?
              </Typography>
              <Pressable
                testID="switch-to-register-button"
                accessibilityRole="button"
                accessibilityLabel="Sign Up"
                disabled={isLoading}
                hitSlop={activeTheme.layout.hitSlop}
                onPress={handleNavigateRegister}
                style={({ pressed }) => [
                  styles.linkButton,
                  pressed && styles.linkPressed,
                ]}>
                <Typography
                  variant="bodySmall"
                  style={[styles.linkText, { color: activeTheme.colors.primary }]}>
                  Sign Up
                </Typography>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  brandBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    marginTop: theme.spacing.xs,
    maxWidth: 300,
  },
  card: {
    padding: theme.spacing.lg,
    borderRadius: theme.layout.borderRadius.md,
    borderWidth: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  cardTitle: {
    marginBottom: theme.spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: theme.spacing.md,
    borderRadius: theme.layout.borderRadius.sm,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  bannerIcon: {
    marginRight: theme.spacing.sm,
    marginTop: 2,
  },
  bannerText: {
    flex: 1,
  },
  submitButton: {
    marginTop: theme.spacing.sm,
  },
  footer: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  linkButton: {
    minHeight: theme.layout.touchTargets.minHeight,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
  },
  linkPressed: {
    opacity: 0.7,
  },
  linkText: {
    fontWeight: theme.typography.fontWeights.semiBold,
  },
});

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
import { registerThunk, clearAuthError } from '../slices/authSlice';
import { theme, useAppTheme } from '../../../theme';
import { Typography } from '../../../components/common/Typography';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/Input';
import { ScreenContainer } from '../../../components/common/ScreenContainer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;

export interface RegisterScreenProps {
  onNavigateToLogin?: () => void;
  onRegistrationSuccess?: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onNavigateToLogin,
  onRegistrationSuccess,
}) => {
  const dispatch = useAppDispatch();
  const activeTheme = useAppTheme();
  const { isLoading, error } = useAppSelector(state => state.auth);

  const lastNameRef = useRef<TextInput>(null);
  const usernameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [clientErrors, setClientErrors] = useState<
    Record<string, string | undefined>
  >({});
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) {
      errs.firstName = 'First name is required';
    }
    if (!lastName.trim()) {
      errs.lastName = 'Last name is required';
    }
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      errs.username = 'Username is required';
    } else if (trimmedUsername.length < 3) {
      errs.username = 'Username must be at least 3 characters';
    } else if (!USERNAME_REGEX.test(trimmedUsername)) {
      errs.username =
        'Username may only contain letters, numbers, dots, underscores, or hyphens';
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errs.email = 'Email address is required';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password';
    } else if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match';
    }
    setClientErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const clearFieldError = (field: string) => {
    if (error) {
      dispatch(clearAuthError());
    }
    if (createdNotice) {
      setCreatedNotice(null);
    }
    if (clientErrors[field]) {
      setClientErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleRegister = async () => {
    if (isLoading) {
      return;
    }
    Keyboard.dismiss();
    dispatch(clearAuthError());
    setCreatedNotice(null);
    if (!validate()) {
      return;
    }

    const action = await dispatch(
      registerThunk({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    );

    if (registerThunk.fulfilled.match(action)) {
      setCreatedNotice(
        `Registration response received for ${action.payload.email} (ID #${action.payload.id}). Note: DummyJSON simulates new user creation without persisting accounts for sign-in, so please sign in using an active DummyJSON account.`,
      );
      setFirstName('');
      setLastName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setClientErrors({});
      if (onRegistrationSuccess) {
        onRegistrationSuccess();
      }
    }
  };

  const handleNavigateLogin = () => {
    if (isLoading) {
      return;
    }
    Keyboard.dismiss();
    dispatch(clearAuthError());
    onNavigateToLogin?.();
  };

  return (
    <ScreenContainer noPadding testID="register-screen-container">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          testID="register-screen-scroll">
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
              Create your sports discovery account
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
              Create Account
            </Typography>

            {createdNotice ? (
              <View
                testID="register-success-banner"
                accessibilityRole="alert"
                style={[
                  styles.successBanner,
                  {
                    backgroundColor: `${activeTheme.colors.success}18`,
                    borderColor: `${activeTheme.colors.success}45`,
                  },
                ]}>
                <Icon
                  name="check-circle"
                  size={16}
                  color={activeTheme.colors.success}
                  style={styles.bannerIcon}
                />
                <View style={styles.bannerTextContainer}>
                  <Typography variant="bodySmall" color="success">
                    {createdNotice}
                  </Typography>
                  {onNavigateToLogin ? (
                    <Button
                      testID="register-success-signin-button"
                      title="Go to Sign In"
                      variant="outline"
                      size="sm"
                      onPress={handleNavigateLogin}
                      style={styles.successAction}
                    />
                  ) : null}
                </View>
              </View>
            ) : null}

            {error ? (
              <View
                testID="register-error-banner"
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
                  style={styles.bannerTextContainer}>
                  {error}
                </Typography>
              </View>
            ) : null}

            <Input
              testID="register-firstname-input"
              label="First Name"
              placeholder="Alex"
              leftIcon="user"
              value={firstName}
              autoCapitalize="words"
              returnKeyType="next"
              editable={!isLoading}
              onSubmitEditing={() => lastNameRef.current?.focus()}
              onChangeText={text => {
                setFirstName(text);
                clearFieldError('firstName');
              }}
              error={clientErrors.firstName}
            />

            <Input
              ref={lastNameRef}
              testID="register-lastname-input"
              label="Last Name"
              placeholder="Morgan"
              leftIcon="user"
              value={lastName}
              autoCapitalize="words"
              returnKeyType="next"
              editable={!isLoading}
              onSubmitEditing={() => usernameRef.current?.focus()}
              onChangeText={text => {
                setLastName(text);
                clearFieldError('lastName');
              }}
              error={clientErrors.lastName}
            />

            <Input
              ref={usernameRef}
              testID="register-username-input"
              label="Username"
              placeholder="alexmorgan"
              leftIcon="at-sign"
              value={username}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              editable={!isLoading}
              onSubmitEditing={() => emailRef.current?.focus()}
              onChangeText={text => {
                setUsername(text);
                clearFieldError('username');
              }}
              error={clientErrors.username}
            />

            <Input
              ref={emailRef}
              testID="register-email-input"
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
              onSubmitEditing={() => passwordRef.current?.focus()}
              onChangeText={text => {
                setEmail(text);
                clearFieldError('email');
              }}
              error={clientErrors.email}
            />

            <Input
              ref={passwordRef}
              testID="register-password-input"
              label="Password"
              placeholder="Minimum 6 characters"
              leftIcon="lock"
              value={password}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="next"
              editable={!isLoading}
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
              onChangeText={text => {
                setPassword(text);
                clearFieldError('password');
              }}
              error={clientErrors.password}
            />

            <Input
              ref={confirmPasswordRef}
              testID="register-confirm-password-input"
              label="Confirm Password"
              placeholder="Re-enter your password"
              leftIcon="lock"
              value={confirmPassword}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="go"
              editable={!isLoading}
              onSubmitEditing={handleRegister}
              onChangeText={text => {
                setConfirmPassword(text);
                clearFieldError('confirmPassword');
              }}
              error={clientErrors.confirmPassword}
            />

            <Button
              testID="register-submit-button"
              title="Create Account"
              onPress={handleRegister}
              loading={isLoading}
              disabled={isLoading}
              variant="primary"
              style={styles.submitButton}
            />
          </View>

          {onNavigateToLogin ? (
            <View style={styles.footer}>
              <Typography variant="bodySmall" color="secondary">
                Already have an account?
              </Typography>
              <Pressable
                testID="switch-to-login-button"
                accessibilityRole="button"
                accessibilityLabel="Sign In"
                disabled={isLoading}
                hitSlop={activeTheme.layout.hitSlop}
                onPress={handleNavigateLogin}
                style={({ pressed }) => [
                  styles.linkButton,
                  pressed && styles.linkPressed,
                ]}>
                <Typography
                  variant="bodySmall"
                  style={[styles.linkText, { color: activeTheme.colors.primary }]}>
                  Sign In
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
  successBanner: {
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
  bannerTextContainer: {
    flex: 1,
  },
  successAction: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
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

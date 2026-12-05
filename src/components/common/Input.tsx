import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  TextInputProps,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { theme, useAppTheme } from '../../theme';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  isPassword?: boolean;
  leftIcon?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  labelStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export const Input = React.forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      hint,
      isPassword = false,
      leftIcon,
      containerStyle,
      inputStyle,
      labelStyle,
      testID,
      secureTextEntry,
      accessibilityLabel,
      onFocus,
      onBlur,
      ...restProps
    },
    ref,
  ) => {
    const activeTheme = useAppTheme();
    const [isSecure, setIsSecure] = useState(isPassword || !!secureTextEntry);
    const [isFocused, setIsFocused] = useState(false);

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? (
          <Text
            style={[
              styles.label,
              { color: activeTheme.colors.textPrimary },
              labelStyle,
            ]}>
            {label}
          </Text>
        ) : null}

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: activeTheme.colors.surfaceSubtle,
              borderColor: activeTheme.colors.border,
            },
            isFocused && {
              borderColor: activeTheme.colors.primary,
              backgroundColor: activeTheme.colors.surface,
            },
            !!error && { borderColor: activeTheme.colors.error },
          ]}>
          {leftIcon ? (
            <Icon
              name={leftIcon}
              size={18}
              color={
                error
                  ? activeTheme.colors.error
                  : isFocused
                    ? activeTheme.colors.primary
                    : activeTheme.colors.textSecondary
              }
              style={styles.leftIcon}
            />
          ) : null}

          <TextInput
            ref={ref}
            testID={testID}
            accessibilityLabel={accessibilityLabel || label}
            placeholderTextColor={activeTheme.colors.textTertiary}
            secureTextEntry={isPassword ? isSecure : false}
            textAlignVertical="center"
            onFocus={e => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={e => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            style={[
              styles.input,
              { color: activeTheme.colors.textPrimary },
              inputStyle,
            ]}
            {...restProps}
          />

          {isPassword ? (
            <Pressable
              testID={`${testID || 'input'}-toggle-password`}
              accessibilityRole="button"
              accessibilityLabel={isSecure ? 'Show password' : 'Hide password'}
              hitSlop={activeTheme.layout.hitSlop}
              style={styles.eyeButton}
              onPress={() => setIsSecure(prev => !prev)}>
              <Icon
                name={isSecure ? 'eye' : 'eye-off'}
                size={20}
                color={activeTheme.colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <Text
            testID={`${testID || 'input'}-error`}
            accessibilityRole="alert"
            style={[styles.errorText, { color: activeTheme.colors.error }]}>
            {error}
          </Text>
        ) : hint ? (
          <Text
            style={[styles.hintText, { color: activeTheme.colors.textSecondary }]}>
            {hint}
          </Text>
        ) : null}
      </View>
    );
  },
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  label: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.medium,
    lineHeight: theme.typography.lineHeights.sm,
    marginBottom: theme.spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: theme.layout.borderRadius.sm,
    minHeight: theme.layout.touchTargets.minHeight,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.xs,
  },
  leftIcon: {
    marginRight: theme.spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: theme.layout.touchTargets.minHeight,
    fontSize: theme.typography.fontSizes.md,
    paddingVertical: theme.spacing.xs,
    paddingRight: theme.spacing.xs,
  },
  eyeButton: {
    minHeight: theme.layout.touchTargets.minHeight,
    minWidth: theme.layout.touchTargets.minWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: theme.typography.fontSizes.xs,
    marginTop: theme.spacing.xs,
  },
  hintText: {
    fontSize: theme.typography.fontSizes.xs,
    marginTop: theme.spacing.xs,
  },
});

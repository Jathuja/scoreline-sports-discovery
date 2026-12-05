import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, StatusBar } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme';

export interface ScreenContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: readonly Edge[];
  noPadding?: boolean;
  testID?: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  style,
  edges,
  noPadding = false,
  testID = 'screen-container',
}) => {
  const activeTheme = useAppTheme();

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: activeTheme.colors.background }]}
      testID={testID}>
      <StatusBar
        barStyle={activeTheme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={activeTheme.colors.background}
      />
      <View
        style={[
          styles.container,
          !noPadding && {
            paddingHorizontal: activeTheme.spacing.md,
            paddingVertical: activeTheme.spacing.sm,
          },
          style,
        ]}>
        {children}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
});

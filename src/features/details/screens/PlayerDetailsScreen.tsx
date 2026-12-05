import React, { useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Text,
} from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '../../../store';
import {
  getPlayerDetailsThunk,
  clearSelectedPlayer,
} from '../../discovery/slices/discoverySlice';
import { toggleFavouriteThunk } from '../../favourites/slices/favouritesSlice';
import { sharePlayer } from '../../../services/share';
import { theme, useAppTheme } from '../../../theme';
import { LoadingView, ErrorView, EmptyStateView } from '../../../components';
import { RootStackParamList } from '../../../navigation/types';
import {
  DetailsScrollContainer,
  DetailsActionBar,
  DetailsInfoRow,
  DeepLinkBanner,
} from '../components/DetailsShared';

type PlayerDetailsRouteProp = RouteProp<RootStackParamList, 'PlayerDetails'>;
type PlayerDetailsNavProp = NativeStackNavigationProp<RootStackParamList>;

export const PlayerDetailsScreen: React.FC = () => {
  const route = useRoute<PlayerDetailsRouteProp>();
  const navigation = useNavigation<PlayerDetailsNavProp>();
  const dispatch = useAppDispatch();
  const activeTheme = useAppTheme();
  const { selectedPlayer, isLoadingDetails, detailsError } = useAppSelector(
    state => state.discovery,
  );
  const favourites = useAppSelector(state => state.favourites.items);

  const { id, name } = route.params;
  const isFavourite = favourites.some(f => f.id === id);

  const loadDetails = useCallback(() => {
    dispatch(getPlayerDetailsThunk(id));
  }, [dispatch, id]);

  useEffect(() => {
    loadDetails();
    return () => {
      dispatch(clearSelectedPlayer());
    };
  }, [dispatch, loadDetails]);

  useEffect(() => {
    if (selectedPlayer?.strPlayer && typeof navigation.setOptions === 'function') {
      navigation.setOptions({ title: selectedPlayer.strPlayer });
    }
  }, [navigation, selectedPlayer?.strPlayer]);

  const handleShare = useCallback(async () => {
    try {
      await sharePlayer(id, selectedPlayer?.strPlayer ?? name ?? 'Player');
    } catch {
      // cancelled
    }
  }, [id, selectedPlayer, name]);

  const handleToggleFavourite = useCallback(() => {
    dispatch(
      toggleFavouriteThunk({
        id,
        name: selectedPlayer?.strPlayer ?? name ?? 'Player',
        type: 'player',
        badge: selectedPlayer?.strThumb,
      }),
    );
  }, [dispatch, id, selectedPlayer, name]);

  if (isLoadingDetails) {
    return <LoadingView testID="player-details-loading" />;
  }
  if (detailsError) {
    return (
      <ErrorView
        testID="player-details-error"
        message={detailsError}
        onRetry={loadDetails}
      />
    );
  }
  if (!selectedPlayer) {
    return (
      <EmptyStateView
        testID="player-details-empty"
        title="Player Not Found"
        message="No details are available for this player."
        actionText="Retry"
        onAction={loadDetails}
      />
    );
  }

  const player = selectedPlayer;
  const cardSurfaceStyle = {
    backgroundColor: activeTheme.colors.surface,
    borderColor: activeTheme.colors.border,
  };
  const infoRows = [
    player.strPosition ? { label: 'Position', value: player.strPosition, testID: 'player-position' } : null,
    player.strTeam ? { label: 'Team', value: player.strTeam, testID: 'player-team' } : null,
    player.strNationality ? { label: 'Nationality', value: player.strNationality, testID: 'player-nationality' } : null,
    player.dateBorn ? { label: 'Born', value: player.dateBorn, testID: 'player-dob' } : null,
    player.strHeight ? { label: 'Height', value: player.strHeight, testID: 'player-height' } : null,
    player.strWeight ? { label: 'Weight', value: player.strWeight, testID: 'player-weight' } : null,
    player.strNumber ? { label: 'Number', value: `#${player.strNumber}`, testID: 'player-number' } : null,
  ].filter((row): row is { label: string; value: string; testID: string } => row !== null);

  return (
    <DetailsScrollContainer testID="player-details-screen">
      {player.strThumb ? (
        <Image
          testID="player-thumb"
          source={{ uri: player.strThumb }}
          style={[
            styles.thumb,
            { backgroundColor: activeTheme.colors.surfaceSubtle },
          ]}
          resizeMode="cover"
        />
      ) : (
        <View
          testID="player-thumb-placeholder"
          style={[
            styles.thumbPlaceholder,
            { backgroundColor: `${activeTheme.colors.primary}20` },
          ]}>
          <Text
            style={[styles.thumbInitial, { color: activeTheme.colors.primary }]}>
            {player.strPlayer?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
      )}

      <Text
        testID="player-name"
        style={[styles.name, { color: activeTheme.colors.textPrimary }]}>
        {player.strPlayer}
      </Text>

      <DetailsActionBar
        onShare={handleShare}
        onToggleFavourite={handleToggleFavourite}
        isFavourite={isFavourite}
      />

      {infoRows.length > 0 ? (
        <View testID="player-info" style={[styles.card, cardSurfaceStyle]}>
          {infoRows.map((row, idx) => (
            <DetailsInfoRow
              key={row.testID}
              label={row.label}
              value={row.value}
              testID={row.testID}
              isLast={idx === infoRows.length - 1}
            />
          ))}
        </View>
      ) : null}

      {player.strDescriptionEN ? (
        <View style={[styles.card, cardSurfaceStyle]}>
          <Text
            style={[styles.cardTitle, { color: activeTheme.colors.textPrimary }]}>
            About
          </Text>
          <Text
            testID="player-description"
            style={[styles.description, { color: activeTheme.colors.textSecondary }]}>
            {player.strDescriptionEN}
          </Text>
        </View>
      ) : null}

      <DeepLinkBanner uri={`scoreline://player/${id}`} />
    </DetailsScrollContainer>
  );
};

const styles = StyleSheet.create({
  thumb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
  },
  thumbPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbInitial: { fontSize: 44, fontWeight: '700' },
  name: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  card: {
    borderRadius: theme.layout.borderRadius.md,
    borderWidth: 1,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: theme.spacing.sm,
  },
  description: { fontSize: 14, lineHeight: 22 },
});

export default PlayerDetailsScreen;

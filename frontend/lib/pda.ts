import { PublicKey } from '@solana/web3.js';

/**
 * Derives the PDA for a leaderboard account
 */
export function getLeaderboardPDA(
  programId: PublicKey,
  leaderboardId: string
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('leaderboard'), Buffer.from(leaderboardId)],
    programId
  );
}

/**
 * Derives the PDA for a player score account
 */
export function getPlayerScorePDA(
  programId: PublicKey,
  player: PublicKey,
  leaderboardId: string
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from('player_score'),
      player.toBuffer(),
      Buffer.from(leaderboardId),
    ],
    programId
  );
}

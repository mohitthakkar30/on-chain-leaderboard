import { PublicKey } from '@solana/web3.js';

/**
 * Derives the PDA for a leaderboard account
 * @param programId - The leaderboard program ID
 * @param leaderboardId - The unique leaderboard identifier
 * @returns [PDA public key, bump seed]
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
 * @param programId - The leaderboard program ID
 * @param player - The player's public key
 * @param leaderboardId - The unique leaderboard identifier
 * @returns [PDA public key, bump seed]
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

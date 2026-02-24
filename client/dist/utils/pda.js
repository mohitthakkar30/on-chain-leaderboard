"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLeaderboardPDA = getLeaderboardPDA;
exports.getPlayerScorePDA = getPlayerScorePDA;
const web3_js_1 = require("@solana/web3.js");
/**
 * Derives the PDA for a leaderboard account
 * @param programId - The leaderboard program ID
 * @param leaderboardId - The unique leaderboard identifier
 * @returns [PDA public key, bump seed]
 */
function getLeaderboardPDA(programId, leaderboardId) {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('leaderboard'), Buffer.from(leaderboardId)], programId);
}
/**
 * Derives the PDA for a player score account
 * @param programId - The leaderboard program ID
 * @param player - The player's public key
 * @param leaderboardId - The unique leaderboard identifier
 * @returns [PDA public key, bump seed]
 */
function getPlayerScorePDA(programId, player, leaderboardId) {
    return web3_js_1.PublicKey.findProgramAddressSync([
        Buffer.from('player_score'),
        player.toBuffer(),
        Buffer.from(leaderboardId),
    ], programId);
}

import { Command } from 'commander';
import { PublicKey } from '@solana/web3.js';
import { loadWallet, setupProvider, loadProgram } from '../utils/connection';
import { getPlayerScorePDA } from '../utils/pda';
import { displayPlayerStats, displayError } from '../utils/display';
import * as config from '../../config.json';

export function statsCommand(program: Command) {
  program
    .command('stats')
    .description('View player statistics')
    .requiredOption('-i, --id <string>', 'Leaderboard ID')
    .option('-p, --player <string>', 'Player public key (defaults to your wallet)')
    .option('-c, --cluster <string>', 'Cluster (devnet/mainnet)', 'devnet')
    .action(async (options) => {
      try {
        const cluster = options.cluster as 'devnet' | 'mainnet';
        const rpcUrl = config[cluster].rpcUrl;
        const programId = new PublicKey(config[cluster].programId);

        // Load wallet and setup
        const wallet = loadWallet();
        const { provider } = setupProvider(rpcUrl, wallet);
        const program = loadProgram(provider, programId);

        // Determine player public key
        const playerPubkey = options.player
          ? new PublicKey(options.player)
          : wallet.publicKey;

        // Derive player score PDA
        const [playerScorePDA] = getPlayerScorePDA(
          programId,
          playerPubkey,
          options.id
        );

        console.log(`\nFetching player stats...`);
        console.log(`Player: ${playerPubkey.toString()}`);
        console.log(`Leaderboard: ${options.id}`);
        console.log(`Address: ${playerScorePDA.toString()}\n`);

        // Fetch player score data
        const playerData = await program.account.playerScore.fetch(
          playerScorePDA
        );

        // Display stats
        displayPlayerStats(playerData, playerPubkey.toString());
      } catch (error: any) {
        if (error.message.includes('Account does not exist')) {
          displayError(
            `Player has not submitted any scores to "${options.id}" yet.`
          );
        } else {
          displayError('Failed to fetch player stats', error);
        }
        process.exit(1);
      }
    });
}

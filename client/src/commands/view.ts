import { Command } from 'commander';
import { PublicKey } from '@solana/web3.js';
import { loadWallet, setupProvider, loadProgram } from '../utils/connection';
import { getLeaderboardPDA } from '../utils/pda';
import { displayLeaderboard, displayError } from '../utils/display';
import * as config from '../../config.json';

export function viewCommand(program: Command) {
  program
    .command('view')
    .description('View leaderboard rankings')
    .requiredOption('-i, --id <string>', 'Leaderboard ID')
    .option('-l, --limit <number>', 'Number of entries to show', '10')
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

        // Derive leaderboard PDA
        const [leaderboardPDA] = getLeaderboardPDA(programId, options.id);

        console.log(`\nFetching leaderboard: ${options.id}`);
        console.log(`Address: ${leaderboardPDA.toString()}\n`);

        // Fetch leaderboard data
        const leaderboardData = await program.account.leaderboard.fetch(
          leaderboardPDA
        );

        // Display leaderboard
        displayLeaderboard(leaderboardData, parseInt(options.limit));
      } catch (error: any) {
        if (error.message.includes('Account does not exist')) {
          displayError(
            `Leaderboard "${options.id}" not found. Initialize it first with: init -i ${options.id}`
          );
        } else {
          displayError('Failed to fetch leaderboard', error);
        }
        process.exit(1);
      }
    });
}

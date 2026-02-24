import { Command } from 'commander';
import { SystemProgram, PublicKey } from '@solana/web3.js';
import { loadWallet, setupProvider, loadProgram } from '../utils/connection';
import { getLeaderboardPDA } from '../utils/pda';
import { displaySuccess, displayError } from '../utils/display';
import * as config from '../../config.json';

export function initCommand(program: Command) {
  program
    .command('init')
    .description('Initialize a new leaderboard')
    .requiredOption('-i, --id <string>', 'Leaderboard ID (max 32 bytes)')
    .option('-n, --max-entries <number>', 'Maximum entries', '100')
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

        console.log(`\nInitializing leaderboard...`);
        console.log(`  ID: ${options.id}`);
        console.log(`  Max entries: ${options.maxEntries}`);
        console.log(`  Address: ${leaderboardPDA.toString()}`);

        // Send transaction
        const tx = await program.methods
          .initializeLeaderboard(options.id, parseInt(options.maxEntries))
          .accounts({
            leaderboard: leaderboardPDA,
            authority: wallet.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        displaySuccess(
          `Leaderboard initialized!`,
          tx,
          cluster
        );

        console.log(`   Leaderboard ID: ${options.id}`);
        console.log(`   Max entries: ${options.maxEntries}`);
        console.log(`   Address: ${leaderboardPDA.toString()}`);
      } catch (error: any) {
        displayError('Failed to initialize leaderboard', error);
        process.exit(1);
      }
    });
}

import { Command } from 'commander';
import { PublicKey } from '@solana/web3.js';
import { loadWallet, setupProvider, loadProgram } from '../utils/connection';
import { getPlayerScorePDA } from '../utils/pda';
import { displaySuccess, displayError, displayInfo } from '../utils/display';
import * as config from '../../config.json';

export function closeCommand(program: Command) {
  program
    .command('close')
    .description('Close player score account and reclaim rent')
    .requiredOption('-i, --id <string>', 'Leaderboard ID')
    .option('-c, --cluster <string>', 'Cluster (devnet/mainnet)', 'devnet')
    .action(async (options) => {
      try {
        const cluster = options.cluster as 'devnet' | 'mainnet';
        const rpcUrl = config[cluster].rpcUrl;
        const programId = new PublicKey(config[cluster].programId);

        // Load wallet and setup
        const wallet = loadWallet();
        const { connection, provider } = setupProvider(rpcUrl, wallet);
        const program = loadProgram(provider, programId);

        // Derive player score PDA
        const [playerScorePDA] = getPlayerScorePDA(
          programId,
          wallet.publicKey,
          options.id
        );

        // Get balance before closing
        const balanceBefore = await connection.getBalance(wallet.publicKey);

        console.log(`\nClosing player score account...`);
        console.log(`  Player: ${wallet.publicKey.toString()}`);
        console.log(`  Leaderboard: ${options.id}`);
        console.log(`  Address: ${playerScorePDA.toString()}`);

        displayInfo('Warning: This will delete your score history for this leaderboard!');

        // Send transaction
        const tx = await program.methods
          .closePlayerScore()
          .accounts({
            playerScore: playerScorePDA,
            player: wallet.publicKey,
          })
          .rpc();

        // Get balance after closing
        const balanceAfter = await connection.getBalance(wallet.publicKey);
        const rentReclaimed = (balanceAfter - balanceBefore) / 1e9; // Convert lamports to SOL

        displaySuccess('Account closed successfully!', tx, cluster);

        console.log(`   💰 Rent reclaimed: ${rentReclaimed.toFixed(4)} SOL`);
        console.log();
      } catch (error: any) {
        if (error.message.includes('Account does not exist')) {
          displayError(
            `Player score account for "${options.id}" not found. Nothing to close.`
          );
        } else {
          displayError('Failed to close account', error);
        }
        process.exit(1);
      }
    });
}

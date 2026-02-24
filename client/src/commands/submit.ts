import { Command } from 'commander';
import { SystemProgram, PublicKey } from '@solana/web3.js';
import { BN } from 'bn.js';
import { loadWallet, setupProvider, loadProgram } from '../utils/connection';
import { getLeaderboardPDA, getPlayerScorePDA } from '../utils/pda';
import { displaySuccess, displayError } from '../utils/display';
import * as config from '../../config.json';

export function submitCommand(program: Command) {
  program
    .command('submit')
    .description('Submit a score to the leaderboard')
    .requiredOption('-i, --id <string>', 'Leaderboard ID')
    .requiredOption('-s, --score <number>', 'Score to submit')
    .option('-m, --metadata <string>', 'Metadata (hex string)', '')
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

        // Derive PDAs
        const [leaderboardPDA] = getLeaderboardPDA(programId, options.id);
        const [playerScorePDA] = getPlayerScorePDA(
          programId,
          wallet.publicKey,
          options.id
        );

        // Parse metadata (pad to 32 bytes)
        const metadata = Buffer.alloc(32);
        if (options.metadata) {
          const metadataBytes = Buffer.from(options.metadata, 'hex');
          metadataBytes.copy(metadata, 0, 0, Math.min(32, metadataBytes.length));
        }

        console.log(`\nSubmitting score...`);
        console.log(`  Leaderboard: ${options.id}`);
        console.log(`  Score: ${options.score}`);
        console.log(`  Player: ${wallet.publicKey.toString()}`);

        // Send transaction
        const tx = await program.methods
          .submitScore(new BN(options.score), Array.from(metadata))
          .accounts({
            leaderboard: leaderboardPDA,
            playerScore: playerScorePDA,
            player: wallet.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        displaySuccess('Score submitted!', tx, cluster);

        // Fetch and display updated stats
        try {
          const playerData = await program.account.playerScore.fetch(playerScorePDA);
          console.log(`   Best Score: ${playerData.bestScore.toString()}`);
          console.log(`   Average: ${playerData.averageScore.toString()}`);
          console.log(`   Total Submissions: ${playerData.totalSubmissions}`);
        } catch (e) {
          // Player score might not exist yet, that's okay
        }

        console.log();
      } catch (error: any) {
        displayError('Failed to submit score', error);
        process.exit(1);
      }
    });
}

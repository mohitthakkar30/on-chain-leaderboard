"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitCommand = submitCommand;
const web3_js_1 = require("@solana/web3.js");
const bn_js_1 = require("bn.js");
const connection_1 = require("../utils/connection");
const pda_1 = require("../utils/pda");
const display_1 = require("../utils/display");
const config = __importStar(require("../../config.json"));
function submitCommand(program) {
    program
        .command('submit')
        .description('Submit a score to the leaderboard')
        .requiredOption('-i, --id <string>', 'Leaderboard ID')
        .requiredOption('-s, --score <number>', 'Score to submit')
        .option('-m, --metadata <string>', 'Metadata (hex string)', '')
        .option('-c, --cluster <string>', 'Cluster (devnet/mainnet)', 'devnet')
        .action(async (options) => {
        try {
            const cluster = options.cluster;
            const rpcUrl = config[cluster].rpcUrl;
            const programId = new web3_js_1.PublicKey(config[cluster].programId);
            // Load wallet and setup
            const wallet = (0, connection_1.loadWallet)();
            const { provider } = (0, connection_1.setupProvider)(rpcUrl, wallet);
            const program = (0, connection_1.loadProgram)(provider, programId);
            // Derive PDAs
            const [leaderboardPDA] = (0, pda_1.getLeaderboardPDA)(programId, options.id);
            const [playerScorePDA] = (0, pda_1.getPlayerScorePDA)(programId, wallet.publicKey, options.id);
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
                .submitScore(new bn_js_1.BN(options.score), Array.from(metadata))
                .accounts({
                leaderboard: leaderboardPDA,
                playerScore: playerScorePDA,
                player: wallet.publicKey,
                systemProgram: web3_js_1.SystemProgram.programId,
            })
                .rpc();
            (0, display_1.displaySuccess)('Score submitted!', tx, cluster);
            // Fetch and display updated stats
            try {
                const playerData = await program.account.playerScore.fetch(playerScorePDA);
                console.log(`   Best Score: ${playerData.bestScore.toString()}`);
                console.log(`   Average: ${playerData.averageScore.toString()}`);
                console.log(`   Total Submissions: ${playerData.totalSubmissions}`);
            }
            catch (e) {
                // Player score might not exist yet, that's okay
            }
            console.log();
        }
        catch (error) {
            (0, display_1.displayError)('Failed to submit score', error);
            process.exit(1);
        }
    });
}

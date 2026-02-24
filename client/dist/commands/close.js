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
exports.closeCommand = closeCommand;
const web3_js_1 = require("@solana/web3.js");
const connection_1 = require("../utils/connection");
const pda_1 = require("../utils/pda");
const display_1 = require("../utils/display");
const config = __importStar(require("../../config.json"));
function closeCommand(program) {
    program
        .command('close')
        .description('Close player score account and reclaim rent')
        .requiredOption('-i, --id <string>', 'Leaderboard ID')
        .option('-c, --cluster <string>', 'Cluster (devnet/mainnet)', 'devnet')
        .action(async (options) => {
        try {
            const cluster = options.cluster;
            const rpcUrl = config[cluster].rpcUrl;
            const programId = new web3_js_1.PublicKey(config[cluster].programId);
            // Load wallet and setup
            const wallet = (0, connection_1.loadWallet)();
            const { connection, provider } = (0, connection_1.setupProvider)(rpcUrl, wallet);
            const program = (0, connection_1.loadProgram)(provider, programId);
            // Derive player score PDA
            const [playerScorePDA] = (0, pda_1.getPlayerScorePDA)(programId, wallet.publicKey, options.id);
            // Get balance before closing
            const balanceBefore = await connection.getBalance(wallet.publicKey);
            console.log(`\nClosing player score account...`);
            console.log(`  Player: ${wallet.publicKey.toString()}`);
            console.log(`  Leaderboard: ${options.id}`);
            console.log(`  Address: ${playerScorePDA.toString()}`);
            (0, display_1.displayInfo)('Warning: This will delete your score history for this leaderboard!');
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
            (0, display_1.displaySuccess)('Account closed successfully!', tx, cluster);
            console.log(`   💰 Rent reclaimed: ${rentReclaimed.toFixed(4)} SOL`);
            console.log();
        }
        catch (error) {
            if (error.message.includes('Account does not exist')) {
                (0, display_1.displayError)(`Player score account for "${options.id}" not found. Nothing to close.`);
            }
            else {
                (0, display_1.displayError)('Failed to close account', error);
            }
            process.exit(1);
        }
    });
}

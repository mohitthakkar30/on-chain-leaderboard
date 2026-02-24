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
exports.initCommand = initCommand;
const web3_js_1 = require("@solana/web3.js");
const connection_1 = require("../utils/connection");
const pda_1 = require("../utils/pda");
const display_1 = require("../utils/display");
const config = __importStar(require("../../config.json"));
function initCommand(program) {
    program
        .command('init')
        .description('Initialize a new leaderboard')
        .requiredOption('-i, --id <string>', 'Leaderboard ID (max 32 bytes)')
        .option('-n, --max-entries <number>', 'Maximum entries', '100')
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
            // Derive leaderboard PDA
            const [leaderboardPDA] = (0, pda_1.getLeaderboardPDA)(programId, options.id);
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
                systemProgram: web3_js_1.SystemProgram.programId,
            })
                .rpc();
            (0, display_1.displaySuccess)(`Leaderboard initialized!`, tx, cluster);
            console.log(`   Leaderboard ID: ${options.id}`);
            console.log(`   Max entries: ${options.maxEntries}`);
            console.log(`   Address: ${leaderboardPDA.toString()}`);
        }
        catch (error) {
            (0, display_1.displayError)('Failed to initialize leaderboard', error);
            process.exit(1);
        }
    });
}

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
exports.statsCommand = statsCommand;
const web3_js_1 = require("@solana/web3.js");
const connection_1 = require("../utils/connection");
const pda_1 = require("../utils/pda");
const display_1 = require("../utils/display");
const config = __importStar(require("../../config.json"));
function statsCommand(program) {
    program
        .command('stats')
        .description('View player statistics')
        .requiredOption('-i, --id <string>', 'Leaderboard ID')
        .option('-p, --player <string>', 'Player public key (defaults to your wallet)')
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
            // Determine player public key
            const playerPubkey = options.player
                ? new web3_js_1.PublicKey(options.player)
                : wallet.publicKey;
            // Derive player score PDA
            const [playerScorePDA] = (0, pda_1.getPlayerScorePDA)(programId, playerPubkey, options.id);
            console.log(`\nFetching player stats...`);
            console.log(`Player: ${playerPubkey.toString()}`);
            console.log(`Leaderboard: ${options.id}`);
            console.log(`Address: ${playerScorePDA.toString()}\n`);
            // Fetch player score data
            const playerData = await program.account.playerScore.fetch(playerScorePDA);
            // Display stats
            (0, display_1.displayPlayerStats)(playerData, playerPubkey.toString());
        }
        catch (error) {
            if (error.message.includes('Account does not exist')) {
                (0, display_1.displayError)(`Player has not submitted any scores to "${options.id}" yet.`);
            }
            else {
                (0, display_1.displayError)('Failed to fetch player stats', error);
            }
            process.exit(1);
        }
    });
}

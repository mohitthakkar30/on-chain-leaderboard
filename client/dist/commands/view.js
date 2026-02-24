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
exports.viewCommand = viewCommand;
const web3_js_1 = require("@solana/web3.js");
const connection_1 = require("../utils/connection");
const pda_1 = require("../utils/pda");
const display_1 = require("../utils/display");
const config = __importStar(require("../../config.json"));
function viewCommand(program) {
    program
        .command('view')
        .description('View leaderboard rankings')
        .requiredOption('-i, --id <string>', 'Leaderboard ID')
        .option('-l, --limit <number>', 'Number of entries to show', '10')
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
            console.log(`\nFetching leaderboard: ${options.id}`);
            console.log(`Address: ${leaderboardPDA.toString()}\n`);
            // Fetch leaderboard data
            const leaderboardData = await program.account.leaderboard.fetch(leaderboardPDA);
            // Display leaderboard
            (0, display_1.displayLeaderboard)(leaderboardData, parseInt(options.limit));
        }
        catch (error) {
            if (error.message.includes('Account does not exist')) {
                (0, display_1.displayError)(`Leaderboard "${options.id}" not found. Initialize it first with: init -i ${options.id}`);
            }
            else {
                (0, display_1.displayError)('Failed to fetch leaderboard', error);
            }
            process.exit(1);
        }
    });
}

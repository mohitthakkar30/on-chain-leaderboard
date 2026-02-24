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
exports.loadWallet = loadWallet;
exports.setupProvider = setupProvider;
exports.loadProgram = loadProgram;
const web3_js_1 = require("@solana/web3.js");
const anchor_1 = require("@coral-xyz/anchor");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
/**
 * Load wallet from filesystem
 */
function loadWallet() {
    const keypairPath = path.join(os.homedir(), '.config/solana/id.json');
    if (!fs.existsSync(keypairPath)) {
        throw new Error(`Wallet not found at ${keypairPath}. Run 'solana-keygen new' to create one.`);
    }
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
    return web3_js_1.Keypair.fromSecretKey(new Uint8Array(keypairData));
}
/**
 * Setup connection and provider
 */
function setupProvider(rpcUrl, wallet) {
    const connection = new web3_js_1.Connection(rpcUrl, 'confirmed');
    const walletWrapper = new anchor_1.Wallet(wallet);
    const provider = new anchor_1.AnchorProvider(connection, walletWrapper, {
        commitment: 'confirmed',
    });
    return { connection, provider };
}
/**
 * Load program from IDL
 */
function loadProgram(provider, programId) {
    // Load IDL from build artifacts
    const idlPath = path.join(__dirname, '../../../target/idl/leaderboard.json');
    if (!fs.existsSync(idlPath)) {
        throw new Error(`IDL not found at ${idlPath}. Run 'anchor build' first.`);
    }
    const idl = JSON.parse(fs.readFileSync(idlPath, 'utf-8'));
    // Set the program ID in the IDL metadata
    idl.address = programId.toString();
    const program = new anchor_1.Program(idl, provider);
    return program;
}

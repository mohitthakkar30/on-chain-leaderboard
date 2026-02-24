import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { Program, AnchorProvider, Wallet } from '@coral-xyz/anchor';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Load wallet from filesystem
 */
export function loadWallet(): Keypair {
  const keypairPath = path.join(os.homedir(), '.config/solana/id.json');

  if (!fs.existsSync(keypairPath)) {
    throw new Error(
      `Wallet not found at ${keypairPath}. Run 'solana-keygen new' to create one.`
    );
  }

  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

/**
 * Setup connection and provider
 */
export function setupProvider(rpcUrl: string, wallet: Keypair) {
  const connection = new Connection(rpcUrl, 'confirmed');
  const walletWrapper = new Wallet(wallet);
  const provider = new AnchorProvider(connection, walletWrapper, {
    commitment: 'confirmed',
  });

  return { connection, provider };
}

/**
 * Load program from IDL
 */
export function loadProgram(provider: AnchorProvider, programId: PublicKey) {
  // Load IDL from build artifacts
  const idlPath = path.join(
    __dirname,
    '../../../target/idl/leaderboard.json'
  );

  if (!fs.existsSync(idlPath)) {
    throw new Error(
      `IDL not found at ${idlPath}. Run 'anchor build' first.`
    );
  }

  const idl = JSON.parse(fs.readFileSync(idlPath, 'utf-8'));

  // Set the program ID in the IDL metadata
  idl.address = programId.toString();

  const program = new Program(idl as any, provider);

  return program as any;
}

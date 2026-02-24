import { PublicKey } from '@solana/web3.js';

export const PROGRAM_ID = new PublicKey('9SR8kkfgyGKyn75LxnPkCJrSAnkhSWpyhxL2pBjmYtZ4');

export const RPC_ENDPOINT = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';

export const CLUSTER = 'devnet';

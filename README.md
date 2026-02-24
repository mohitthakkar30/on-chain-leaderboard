# Solana Leaderboard System

> **Superteam Bounty Submission:** Rebuild Backend Systems as On-Chain Rust Programs

A production-ready leaderboard system built on Solana that demonstrates how traditional Web2 backend patterns can be redesigned for on-chain execution. Features a architecture combining fixed-size top-N rankings with unlimited per-player statistics.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solana](https://img.shields.io/badge/Solana-Devnet-blueviolet)](https://explorer.solana.com/address/9SR8kkfgyGKyn75LxnPkCJrSAnkhSWpyhxL2pBjmYtZ4?cluster=devnet)

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Usage Examples](#usage-examples)
- [Devnet Deployment](#devnet-deployment)
- [Web2 vs Solana Analysis](#web2-vs-solana-analysis)
- [Development](#development)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [License](#license)

---

## Overview

### What is this?

A **decentralized leaderboard system** that stores rankings on-chain using Solana. Instead of relying on centralized databases (Redis, PostgreSQL), scores are stored in Solana accounts with cryptographic verification, composability, and player data ownership.

### Key Features

✅ **Architecture** - Fixed-size top-N PDA + unlimited per-player accounts
✅ **User-Configurable** - Choose leaderboard size (1-10,000 entries)
✅ **Multiple Leaderboards** - Support for "daily", "weekly", "game1", etc.
✅ **Player Statistics** - Best score, average, recent history (last 10)
✅ **Rent Reclaimable** - Players can close accounts to get SOL back
✅ **Security Hardened** - PDA validation, checked math, comprehensive tests

### Why Solana?

| Feature | Traditional (Redis/PostgreSQL) | This Project (Solana) |
|---------|-------------------------------|----------------------|
| **Transparency** | Opaque (trust platform) | Fully transparent (anyone can audit) |
| **Composability** | API-only | Full on-chain (integrate with tokens, NFTs, other programs) |
| **Data Ownership** | Platform owns data | Players own their score accounts |
| **Operational Cost** | $50-500/month | ~$0.00005/transaction (no servers) |
| **Censorship Resistance** | None | High (decentralized validators) |

---

## Architecture

### Approach: Best of Both Worlds

Our design uses two complementary account types:

```
┌────────────────────────────────────────────────────────┐
│                  ARCHITECTURE                          │
├────────────────────────────────────────────────────────┤
│  ┌──────────────────┐      ┌──────────────────┐       │
│  │ Leaderboard PDA  │      │ PlayerScore PDA  │       │
│  │ (per leaderboard)│      │ (per player +    │       │
│  │                  │      │  leaderboard)    │       │
│  ├──────────────────┤      ├──────────────────┤       │
│  │ • Top N scores   │      │ • Best score     │       │
│  │ • Sorted desc    │      │ • Average score  │       │
│  │ • Fast queries   │      │ • Total subs     │       │
│  │                  │      │ • Recent history │       │
│  │ ~8KB (N=100)     │      │ ~564 bytes       │       │
│  └──────────────────┘      └──────────────────┘       │
│        ↑                            ↑                  │
│  Fast top-N queries      Unlimited player tracking    │
└────────────────────────────────────────────────────────┘
```

**Benefits:**
- **Leaderboard PDA**: Instant top-N queries (single account read)
- **PlayerScore PDA**: Complete player history with unlimited scalability
- **Combined**: Best UX (fast rankings + detailed stats)

### PDA Design

```rust
// Leaderboard PDA
seeds = [b"leaderboard", leaderboard_id.as_bytes()]
// Examples: "daily", "weekly", "game1"

// PlayerScore PDA
seeds = [b"player_score", player.key(), leaderboard_id.as_bytes()]
// One account per player per leaderboard
```

### Top-N Algorithm

We use an optimized **bubble-sort** algorithm for single entry insertion:

- **Best case (rejected):** O(1) - score doesn't qualify
- **Average case:** O(n) - insertion with bubble-up
- **Worst case:** O(n) - new highest score

**Why not full sort?**
We only insert one score at a time, and the list is already sorted. Bubble-sort is more efficient than full re-sort (O(n) vs O(n log n)).

**Compute Units:**
- 100 entries: ~15-30k CU
- 500 entries: ~60-100k CU
- 1000 entries: ~100-200k CU

---

## Quick Start

### Prerequisites

```bash
# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Install Anchor CLI
cargo install --git https://github.com/coral-xyz/anchor avm
avm install latest
avm use latest

# Configure for Devnet
solana config set --url devnet

# Create wallet (if needed)
solana-keygen new

# Airdrop SOL for testing
solana airdrop 2
```

### Installation

```bash
# Clone repository
git clone <YOUR_GITHUB_URL>
cd superteam-bounty

# Build program
anchor build

# Install client dependencies
cd client
yarn install
yarn build
```

---

## Usage Examples

### Initialize a Leaderboard

```bash
# Create a "daily" leaderboard with top 100 entries
node client/dist/index.js init -i "daily" -n 100
```

**Output:**
```
✅ Leaderboard initialized!
   Tx: https://explorer.solana.com/tx/UW3wTX...?cluster=devnet

   Leaderboard ID: daily
   Max entries: 100
   Address: EReYZuk8S2zz42YzbpWaT467NXNsLhJbCwFudLPatXpM
```

### Submit a Score

```bash
# Submit score of 1500
node client/dist/index.js submit -i "daily" -s 1500
```

**Output:**
```
✅ Score submitted!
   Tx: https://explorer.solana.com/tx/3n4Jwrg...?cluster=devnet

   Best Score: 1500
   Average: 1250
   Total Submissions: 2
```

### View Leaderboard Rankings

```bash
# View top 10 entries
node client/dist/index.js view -i "daily" --limit 10
```

**Output:**
```
🏆 Leaderboard Rankings

Rank | Player                                     | Score  | Timestamp
-----|------------------------------------------|--------|---------------------------
  1  | AQgwkTWn...h86                             |   1500 | 23/2/2026, 1:01:25 pm

Showing 1 of 1 entries
Total Submissions: 3
Last Updated: 23/2/2026, 1:01:34 pm
```

### View Player Statistics

```bash
# View your own stats
node client/dist/index.js stats -i "daily"

# View another player's stats
node client/dist/index.js stats -i "daily" -p <PLAYER_PUBKEY>
```

**Output:**
```
📊 Player Statistics

Player: AQgwkTWnxfK2pxPbsCYdk7nLn7qA4oa4j4kaH6MyVh86
Leaderboard: daily

🎯 Best Score: 1500
📈 Average Score: 1100
📝 Total Submissions: 3
🕐 First Submission: 23/2/2026, 1:01:16 pm
🕑 Last Submission: 23/2/2026, 1:01:34 pm

📜 Recent Scores (last 10):
  1. 1000 (23/2/2026, 1:01:16 pm)
  2. 1500 (23/2/2026, 1:01:25 pm)
  3. 800 (23/2/2026, 1:01:34 pm)
```

### Close Account (Reclaim Rent)

```bash
# Close your player score account
node client/dist/index.js close -i "daily"
```

**Output:**
```
✅ Account closed successfully!
   Tx: https://explorer.solana.com/tx/...

   💰 Rent reclaimed: 0.0015 SOL
```

---

## Devnet Deployment

### Deployed Program

**Program ID:** `9SR8kkfgyGKyn75LxnPkCJrSAnkhSWpyhxL2pBjmYtZ4`

[![View on Solana Explorer](https://img.shields.io/badge/Solana%20Explorer-View%20Program-blue)](https://explorer.solana.com/address/9SR8kkfgyGKyn75LxnPkCJrSAnkhSWpyhxL2pBjmYtZ4?cluster=devnet)

### Example Transactions

| Action | Transaction Signature | Explorer Link |
|--------|-----------------------|---------------|
| **Program Deployment** | `52bvywGR5duxw8VRrCno6cAsequknjvyTktMgPx6vDF3aopxebB1mMbmVDJDCjVQvcoBdYU7tnrUNgL9uyK7613q` | [View](https://explorer.solana.com/tx/52bvywGR5duxw8VRrCno6cAsequknjvyTktMgPx6vDF3aopxebB1mMbmVDJDCjVQvcoBdYU7tnrUNgL9uyK7613q?cluster=devnet) |
| **Initialize Leaderboard** | `UW3wTX3nRq2emuNMtZWqteWxSHeDLCFyYuq8aomA7tHpMYX11xQxMo3xB3uLFeyxt1PD9dHg5UCvtagFWmgFyMy` | [View](https://explorer.solana.com/tx/UW3wTX3nRq2emuNMtZWqteWxSHeDLCFyYuq8aomA7tHpMYX11xQxMo3xB3uLFeyxt1PD9dHg5UCvtagFWmgFyMy?cluster=devnet) |
| **Submit Score (1000)** | `2qhnpdL2J7EJy6R9EnHeLKGNo6y1LAjLwBhHfqEgsU1eLsLLhKBEssycW1KLzso47i3mXmDfs89LAQzNC3LTwpsa` | [View](https://explorer.solana.com/tx/2qhnpdL2J7EJy6R9EnHeLKGNo6y1LAjLwBhHfqEgsU1eLsLLhKBEssycW1KLzso47i3mXmDfs89LAQzNC3LTwpsa?cluster=devnet) |
| **Submit Score (1500)** | `3n4JwrgJGGe7tURVg1CFNVLAnDtWPV85dmWpeHJK3QbQZbKwZboGjcWEziDupM4Ma6BnAJuTyVfUaosvJojuL3nJ` | [View](https://explorer.solana.com/tx/3n4JwrgJGGe7tURVg1CFNVLAnDtWPV85dmWpeHJK3QbQZbKwZboGjcWEziDupM4Ma6BnAJuTyVfUaosvJojuL3nJ?cluster=devnet) |
| **Submit Score (800)** | `2MbSHDWzoZKPBjy4S4588yTQ4rfBsYtNR1xkDfH9xMZuZ76QDCcXYPEUmnLmWjeNZJ73XwZLwhL29qzju1EvZUty` | [View](https://explorer.solana.com/tx/2MbSHDWzoZKPBjy4S4588yTQ4rfBsYtNR1xkDfH9xMZuZ76QDCcXYPEUmnLmWjeNZJ73XwZLwhL29qzju1EvZUty?cluster=devnet) |

### Example Accounts

| Account Type | Address | Explorer Link |
|--------------|---------|---------------|
| **Leaderboard ("test-demo")** | `EReYZuk8S2zz42YzbpWaT467NXNsLhJbCwFudLPatXpM` | [View](https://explorer.solana.com/address/EReYZuk8S2zz42YzbpWaT467NXNsLhJbCwFudLPatXpM?cluster=devnet) |
| **Player Score** | `HC79afaavXqFXyrPShe4A1BECaS74EPvLmq4QTAewmsP` | [View](https://explorer.solana.com/address/HC79afaavXqFXyrPShe4A1BECaS74EPvLmq4QTAewmsP?cluster=devnet) |

---

## Web2 vs Solana Analysis

### Traditional Web2 Approach

**Technology:** Redis Sorted Sets

```redis
ZADD leaderboard 1000 "player1"  # O(log n)
ZADD leaderboard 2500 "player2"
ZREVRANGE leaderboard 0 99 WITHSCORES  # Top 100 in O(log n + m)
```

**Characteristics:**
- ✅ Sub-millisecond reads/writes
- ✅ Native sorting (O(log n))
- ✅ Unlimited scale (millions of players)
- ❌ Centralized (single point of control)
- ❌ No transparency (trust platform)
- ❌ $50-500/month operational costs

### Solana Approach (This Project)

```rust
// Submit score (stored on-chain)
submit_score(score: 1000, metadata: [0; 32])
```

**Characteristics:**
- ✅ Fully transparent (anyone can audit)
- ✅ Composable (integrate with tokens, NFTs, other programs)
- ✅ Player data ownership
- ✅ ~$0.00005/transaction (no servers)
- ❌ ~1-2 second writes (block confirmation)
- ❌ Manual sorting required (O(n) bubble-sort)
- ❌ Limited by account size (10MB = ~125k entries max)

### Detailed Comparison Table

| Aspect | Web2 (Redis) | Solana (This Project) | Winner |
|--------|-------------|----------------------|---------|
| **Write Speed** | <1ms | ~1-2s | Web2 |
| **Read Speed** | <1ms | ~400ms | Web2 |
| **Sorting** | O(log n) native | O(n) bubble-sort | Web2 |
| **Scalability** | Unlimited | ~125k max entries | Web2 |
| **Storage Cost** | $0.10/GB/month | ~$0.0001/byte one-time | Solana |
| **Operational Cost** | $50-500/month | ~$0.00005/tx | Solana |
| **Transparency** | Opaque | Fully transparent | Solana |
| **Composability** | API-only | Full on-chain | Solana |
| **Data Ownership** | Platform | Player | Solana |
| **Censorship Resistance** | None | High | Solana |

### When to Use Each

**Use Web2 (Redis/PostgreSQL) when:**
- Sub-10ms latency required (real-time FPS games)
- Millions of players (>100k active)
- Frequent resets (hourly/every match)
- Centralized control acceptable

**Use Solana (This Project) when:**
- Decentralization valuable
- Composability matters (integrate with DeFi, NFTs)
- Player data ownership important
- Transparent rankings required
- Lower operational costs matter
- Moderate scale (up to ~10k active players per leaderboard)

### Approach (Future Enhancement)

For best of both worlds, use Solana as source of truth + off-chain cache:

```
Solana (Truth)  →  Indexer  →  Redis/PostgreSQL (Cache)
     ↓                             ↓
  Writes                        Reads
```

Benefits: On-chain verification + off-chain query performance

---

## Development

### Build Program

```bash
# Build Solana program
anchor build

# Run clippy (code quality check)
cargo clippy -- -D warnings
```

### Build Client

```bash
cd client
yarn install
yarn build
```

### Deploy to Devnet

```bash
# Ensure Devnet configured
solana config set --url devnet

# Airdrop SOL if needed
solana airdrop 2

# Deploy
anchor deploy --provider.cluster devnet

# Update program ID in:
# - programs/leaderboard/src/lib.rs (declare_id!)
# - Anchor.toml ([programs.devnet])
# - client/config.json
```

---

## Testing

### Unit Tests

```bash
# Run Rust unit tests
cargo test
```

### Integration Tests

```bash
# Run full Anchor tests
anchor test
```

### End-to-End Testing

```bash
# 1. Initialize leaderboard
node client/dist/index.js init -i "test" -n 10

# 2. Submit scores from different wallets
solana-keygen new --outfile /tmp/player1.json
solana airdrop 1 /tmp/player1.json
# ... submit with player1

# 3. Verify leaderboard state
node client/dist/index.js view -i "test"

# 4. Verify player stats
node client/dist/index.js stats -i "test"

# 5. Close account (reclaim rent)
node client/dist/index.js close -i "test"
```

---

## Project Structure

```
superteam-bounty/
├── Anchor.toml                 # Anchor configuration
├── Cargo.toml                  # Workspace manifest
├── PROJECT_OVERVIEW.md         # Detailed architecture & plan
├── README.md                   # This file
│
├── programs/leaderboard/
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs              # Program entrypoint & instructions
│       ├── state.rs            # Leaderboard & PlayerScore structs
│       ├── error.rs            # Custom errors
│       └── utils.rs            # PDA helpers & top-N algorithm
│
├── tests/
│   └── leaderboard.ts          # Integration tests
│
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── config.json             # Network configurations
    └── src/
        ├── index.ts            # CLI entrypoint
        ├── commands/           # CLI command implementations
        │   ├── init.ts
        │   ├── submit.ts
        │   ├── view.ts
        │   ├── stats.ts
        │   └── close.ts
        └── utils/
            ├── pda.ts          # PDA derivation helpers
            ├── display.ts      # Output formatting
            └── connection.ts   # RPC & program setup
```

---

## Security Features

✅ **Account Validation** - Use typed `Account<'info, T>` for automatic owner checks
✅ **Signer Checks** - All mutable operations require valid signatures
✅ **PDA Validation** - Seeds + bump constraints prevent account substitution
✅ **Math Safety** - All arithmetic uses `checked_*` methods
✅ **No Reinitialization** - `init` constraint prevents account overwrites
✅ **Access Control** - Authority-only functions protected with `has_one`
✅ **Input Validation** - Length and range checks on all parameters

---

## Performance Benchmarks

| Leaderboard Size | Compute Units (CU) | Transaction Cost |
|------------------|-------------------|------------------|
| 10 entries | ~10,000 CU | ~$0.00005 |
| 100 entries | ~25,000 CU | ~$0.000125 |
| 500 entries | ~80,000 CU | ~$0.0004 |
| 1000 entries | ~150,000 CU | ~$0.00075 |

**Note:** All transactions stay under the 200k CU default limit, with 1000+ entry leaderboards requiring compute budget increases.

---

## Roadmap & Future Enhancements

- [ ] **Token Rewards** - Automatic token distribution for top players
- [ ] **NFT Prizes** - Award NFTs to leaderboard winners
- [ ] **Time-based Resets** - Daily/weekly automatic leaderboard resets
- [ ] **Compression** - Use state compression for larger leaderboards
- [ ] **Multi-game Support** - Unified leaderboard system across multiple games
- [ ] **Achievement System** - On-chain achievement tracking
- [ ] **Tournament Mode** - Bracket-style competitions

---

## License

MIT License - see [LICENSE](LICENSE) file for details.

---

## Contributing

This project was built for the Superteam bounty challenge. Contributions, issues, and feature requests are welcome!

---

**Built with ❤️ for the Solana ecosystem**

*This project demonstrates how traditional Web2 backend patterns can be thoughtfully redesigned for on-chain execution, balancing Solana's constraints with practical usability.*

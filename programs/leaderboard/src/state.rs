use anchor_lang::prelude::*;

/// Leaderboard account - stores top N scores in sorted descending order
#[account]
pub struct Leaderboard {
    /// Authority that can manage the leaderboard (admin features)
    pub authority: Pubkey,

    /// Unique identifier for this leaderboard (e.g., "daily", "weekly", "game1")
    /// Max 32 bytes
    pub leaderboard_id: String,

    /// Maximum number of top entries to store
    pub max_entries: u16,

    /// Current number of entries (can be less than max_entries)
    pub current_entries: u16,

    /// Minimum score to enter this leaderboard (optimization for quick rejection)
    pub min_score: u64,

    /// Total submissions received (for analytics)
    pub total_submissions: u64,

    /// Timestamp of last update
    pub last_updated: i64,

    /// Top N entries sorted by score (descending)
    pub entries: Vec<LeaderboardEntry>,
}

/// Individual entry in the leaderboard
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct LeaderboardEntry {
    /// Player's public key
    pub player: Pubkey,

    /// Score achieved
    pub score: u64,

    /// Timestamp when this score was submitted
    pub timestamp: i64,

    /// Metadata (e.g., level, game mode) - 32 bytes for game-specific data
    pub metadata: [u8; 32],
}

impl Leaderboard {
    /// Maximum leaderboard ID length in bytes
    pub const LEADERBOARD_ID_LEN: usize = 32;

    /// Calculate space needed for a leaderboard account
    /// Formula: 8 (discriminator) + fixed fields + Vec overhead + entries
    pub fn space(max_entries: u16) -> usize {
        8 + // discriminator
        32 + // authority
        4 + Self::LEADERBOARD_ID_LEN + // leaderboard_id (String with 4-byte length prefix)
        2 + // max_entries
        2 + // current_entries
        8 + // min_score
        8 + // total_submissions
        8 + // last_updated
        4 + (max_entries as usize * LeaderboardEntry::SPACE) // Vec<LeaderboardEntry> (4-byte length + data)
    }
}

impl LeaderboardEntry {
    /// Space required for one leaderboard entry
    pub const SPACE: usize =
        32 + // player (Pubkey)
        8 +  // score
        8 +  // timestamp
        32;  // metadata
}

/// PlayerScore account - individual player statistics per leaderboard
#[account]
pub struct PlayerScore {
    /// Player's public key
    pub player: Pubkey,

    /// Associated leaderboard ID
    pub leaderboard_id: String,

    /// Best score achieved by this player
    pub best_score: u64,

    /// Total number of submissions by this player
    pub total_submissions: u32,

    /// Average score (for analytics)
    pub average_score: u64,

    /// First submission timestamp
    pub first_submission: i64,

    /// Last submission timestamp
    pub last_submission: i64,

    /// Recent scores history (last 10 scores, circular buffer)
    pub recent_scores: Vec<ScoreRecord>,
}

/// Individual score record for player history
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct ScoreRecord {
    /// Score achieved
    pub score: u64,

    /// Timestamp of submission
    pub timestamp: i64,

    /// Metadata for this score
    pub metadata: [u8; 32],
}

impl PlayerScore {
    /// Maximum number of recent scores to keep
    pub const MAX_RECENT_SCORES: usize = 10;

    /// Maximum leaderboard ID length
    pub const LEADERBOARD_ID_LEN: usize = 32;

    /// Calculate space needed for a player score account
    pub fn space() -> usize {
        8 + // discriminator
        32 + // player
        4 + Self::LEADERBOARD_ID_LEN + // leaderboard_id (String with 4-byte length prefix)
        8 + // best_score
        4 + // total_submissions
        8 + // average_score
        8 + // first_submission
        8 + // last_submission
        4 + (Self::MAX_RECENT_SCORES * ScoreRecord::SPACE) // recent_scores (Vec with 4-byte length + data)
    }
}

impl ScoreRecord {
    /// Space required for one score record
    pub const SPACE: usize =
        8 + // score
        8 + // timestamp
        32; // metadata
}

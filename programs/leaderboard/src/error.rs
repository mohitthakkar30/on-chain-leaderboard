use anchor_lang::prelude::*;

/// Custom error codes for the leaderboard program
#[error_code]
pub enum LeaderboardError {
    #[msg("Math overflow occurred during calculation")]
    MathOverflow,

    #[msg("Leaderboard ID too long (max 32 bytes)")]
    LeaderboardIdTooLong,

    #[msg("Max entries must be between 1 and 10000")]
    InvalidMaxEntries,

    #[msg("Score cannot be zero")]
    InvalidScore,

    #[msg("Unauthorized: only authority can perform this action")]
    Unauthorized,
}

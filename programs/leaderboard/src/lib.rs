use anchor_lang::prelude::*;

mod error;
mod state;
mod utils;

use error::LeaderboardError;
use state::{Leaderboard, PlayerScore, ScoreRecord};
use utils::{get_leaderboard_seeds, get_player_score_seeds, update_leaderboard_entries};

declare_id!("9SR8kkfgyGKyn75LxnPkCJrSAnkhSWpyhxL2pBjmYtZ4");

#[program]
pub mod leaderboard {
    use super::*;

    /// Initialize a new leaderboard
    ///
    /// # Arguments
    /// * `leaderboard_id` - Unique identifier (max 32 bytes)
    /// * `max_entries` - Maximum number of top entries to store (1-10000)
    pub fn initialize_leaderboard(
        ctx: Context<InitializeLeaderboard>,
        leaderboard_id: String,
        max_entries: u16,
    ) -> Result<()> {
        // Validate leaderboard_id length
        require!(
            leaderboard_id.as_bytes().len() <= Leaderboard::LEADERBOARD_ID_LEN,
            LeaderboardError::LeaderboardIdTooLong
        );

        // Validate max_entries range
        require!(
            max_entries >= 1 && max_entries <= 10000,
            LeaderboardError::InvalidMaxEntries
        );

        let leaderboard = &mut ctx.accounts.leaderboard;
        let clock = Clock::get()?;

        leaderboard.authority = ctx.accounts.authority.key();
        leaderboard.leaderboard_id = leaderboard_id;
        leaderboard.max_entries = max_entries;
        leaderboard.current_entries = 0;
        leaderboard.min_score = 0;
        leaderboard.total_submissions = 0;
        leaderboard.last_updated = clock.unix_timestamp;
        leaderboard.entries = Vec::new();

        msg!("Leaderboard initialized with max_entries: {}", max_entries);
        Ok(())
    }

    /// Submit a score for a player
    ///
    /// # Arguments
    /// * `score` - Score value (must be > 0)
    /// * `metadata` - Game-specific metadata (32 bytes)
    pub fn submit_score(
        ctx: Context<SubmitScore>,
        score: u64,
        metadata: [u8; 32],
    ) -> Result<()> {
        // Validate score
        require!(score > 0, LeaderboardError::InvalidScore);

        let leaderboard = &mut ctx.accounts.leaderboard;
        let player_score = &mut ctx.accounts.player_score;
        let player = ctx.accounts.player.key();
        let clock = Clock::get()?;

        // Update PlayerScore account
        if player_score.total_submissions == 0 {
            // First submission - initialize player score account
            player_score.player = player;
            player_score.leaderboard_id = leaderboard.leaderboard_id.clone();
            player_score.first_submission = clock.unix_timestamp;
            player_score.best_score = score;
            player_score.average_score = score;
            player_score.recent_scores = Vec::new();
        } else {
            // Update best score if higher
            if score > player_score.best_score {
                player_score.best_score = score;
            }

            // Update average score using checked math
            let total_score = (player_score.average_score as u128)
                .checked_mul(player_score.total_submissions as u128)
                .ok_or(LeaderboardError::MathOverflow)?
                .checked_add(score as u128)
                .ok_or(LeaderboardError::MathOverflow)?;

            let new_count = (player_score.total_submissions as u128)
                .checked_add(1)
                .ok_or(LeaderboardError::MathOverflow)?;

            player_score.average_score = total_score
                .checked_div(new_count)
                .ok_or(LeaderboardError::MathOverflow)? as u64;
        }

        // Update recent scores (circular buffer, max 10)
        let score_record = ScoreRecord {
            score,
            timestamp: clock.unix_timestamp,
            metadata,
        };

        if player_score.recent_scores.len() < PlayerScore::MAX_RECENT_SCORES {
            player_score.recent_scores.push(score_record);
        } else {
            // Rotate left (remove oldest) and add new
            player_score.recent_scores.rotate_left(1);
            let last_idx = player_score.recent_scores.len() - 1;
            player_score.recent_scores[last_idx] = score_record;
        }

        player_score.total_submissions = player_score
            .total_submissions
            .checked_add(1)
            .ok_or(LeaderboardError::MathOverflow)?;
        player_score.last_submission = clock.unix_timestamp;

        // Update Leaderboard (Top-N logic)
        update_leaderboard_entries(leaderboard, player, score, clock.unix_timestamp, metadata)?;

        leaderboard.total_submissions = leaderboard
            .total_submissions
            .checked_add(1)
            .ok_or(LeaderboardError::MathOverflow)?;
        leaderboard.last_updated = clock.unix_timestamp;

        msg!(
            "Score submitted: player={}, score={}, best={}, avg={}",
            player,
            score,
            player_score.best_score,
            player_score.average_score
        );

        Ok(())
    }

    /// Update leaderboard settings (admin only)
    ///
    /// # Arguments
    /// * `new_max_entries` - New maximum entries (optional)
    pub fn update_leaderboard(
        ctx: Context<UpdateLeaderboard>,
        new_max_entries: Option<u16>,
    ) -> Result<()> {
        let leaderboard = &mut ctx.accounts.leaderboard;

        if let Some(max_entries) = new_max_entries {
            require!(
                max_entries >= 1 && max_entries <= 10000,
                LeaderboardError::InvalidMaxEntries
            );
            leaderboard.max_entries = max_entries;

            // Trim entries if new max is smaller
            if leaderboard.entries.len() > max_entries as usize {
                leaderboard.entries.truncate(max_entries as usize);
                leaderboard.current_entries = max_entries;

                // Update min_score
                if !leaderboard.entries.is_empty() {
                    leaderboard.min_score =
                        leaderboard.entries[leaderboard.entries.len() - 1].score;
                }
            }
        }

        msg!("Leaderboard updated");
        Ok(())
    }

    /// Close player score account and reclaim rent
    pub fn close_player_score(_ctx: Context<ClosePlayerScore>) -> Result<()> {
        msg!("Player score account closed");
        Ok(())
    }
}

// ============================================================================
// Account Validation Contexts
// ============================================================================

#[derive(Accounts)]
#[instruction(leaderboard_id: String, max_entries: u16)]
pub struct InitializeLeaderboard<'info> {
    #[account(
        init,
        payer = authority,
        space = Leaderboard::space(max_entries),
        seeds = [b"leaderboard", leaderboard_id.as_bytes()],
        bump
    )]
    pub leaderboard: Account<'info, Leaderboard>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SubmitScore<'info> {
    #[account(
        mut,
        seeds = [b"leaderboard", leaderboard.leaderboard_id.as_bytes()],
        bump
    )]
    pub leaderboard: Account<'info, Leaderboard>,

    #[account(
        init_if_needed,
        payer = player,
        space = PlayerScore::space(),
        seeds = [
            b"player_score",
            player.key().as_ref(),
            leaderboard.leaderboard_id.as_bytes()
        ],
        bump
    )]
    pub player_score: Account<'info, PlayerScore>,

    #[account(mut)]
    pub player: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateLeaderboard<'info> {
    #[account(
        mut,
        has_one = authority @ LeaderboardError::Unauthorized,
        seeds = [b"leaderboard", leaderboard.leaderboard_id.as_bytes()],
        bump
    )]
    pub leaderboard: Account<'info, Leaderboard>,

    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct ClosePlayerScore<'info> {
    #[account(
        mut,
        close = player,
        has_one = player,
        seeds = [
            b"player_score",
            player.key().as_ref(),
            player_score.leaderboard_id.as_bytes()
        ],
        bump
    )]
    pub player_score: Account<'info, PlayerScore>,

    #[account(mut)]
    pub player: Signer<'info>,
}

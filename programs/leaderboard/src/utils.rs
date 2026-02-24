use anchor_lang::prelude::*;
use crate::{error::LeaderboardError, state::{Leaderboard, LeaderboardEntry}};

/// Derives the PDA for a leaderboard account
/// Seeds: [b"leaderboard", leaderboard_id.as_bytes()]
pub fn get_leaderboard_seeds(leaderboard_id: &str) -> Vec<Vec<u8>> {
    vec![
        b"leaderboard".to_vec(),
        leaderboard_id.as_bytes().to_vec(),
    ]
}

/// Derives the PDA for a player score account
/// Seeds: [b"player_score", player.key().as_ref(), leaderboard_id.as_bytes()]
pub fn get_player_score_seeds(player: &Pubkey, leaderboard_id: &str) -> Vec<Vec<u8>> {
    vec![
        b"player_score".to_vec(),
        player.as_ref().to_vec(),
        leaderboard_id.as_bytes().to_vec(),
    ]
}

/// Updates the leaderboard entries with a new score
/// Implements efficient bubble-sort algorithm for single entry insertion
///
/// Algorithm:
/// 1. Quick rejection: if leaderboard full and score <= min_score, skip
/// 2. Check if player exists: update if new score is higher, then bubble up
/// 3. If new player and space available: append and bubble up
/// 4. If new player and full: replace lowest if score qualifies, then bubble up
/// 5. Update min_score cache
///
/// Complexity: O(1) best case (rejected), O(n) average/worst case
pub fn update_leaderboard_entries(
    leaderboard: &mut Leaderboard,
    player: Pubkey,
    score: u64,
    timestamp: i64,
    metadata: [u8; 32],
) -> Result<()> {
    let max_entries = leaderboard.max_entries as usize;

    // Quick rejection optimization: score too low and leaderboard is full
    if leaderboard.entries.len() >= max_entries && score <= leaderboard.min_score {
        return Ok(());
    }

    // Check if player already exists in leaderboard
    if let Some(existing_idx) = leaderboard.entries.iter().position(|e| e.player == player) {
        // Player exists - only update if new score is better
        if score > leaderboard.entries[existing_idx].score {
            leaderboard.entries[existing_idx].score = score;
            leaderboard.entries[existing_idx].timestamp = timestamp;
            leaderboard.entries[existing_idx].metadata = metadata;

            // Re-sort to maintain order (bubble up the updated entry)
            bubble_sort_entry_up(&mut leaderboard.entries, existing_idx);
        }
        return Ok(());
    }

    // New player entry
    let new_entry = LeaderboardEntry {
        player,
        score,
        timestamp,
        metadata,
    };

    if leaderboard.entries.len() < max_entries {
        // Leaderboard not full - add and sort
        leaderboard.entries.push(new_entry);
        let new_idx = leaderboard.entries.len() - 1;
        bubble_sort_entry_up(&mut leaderboard.entries, new_idx);
        leaderboard.current_entries = leaderboard.entries.len() as u16;
    } else {
        // Leaderboard full - replace lowest if score qualifies
        if score > leaderboard.min_score {
            leaderboard.entries[max_entries - 1] = new_entry;
            bubble_sort_entry_up(&mut leaderboard.entries, max_entries - 1);
        }
    }

    // Update min_score cache
    if !leaderboard.entries.is_empty() {
        leaderboard.min_score = leaderboard.entries[leaderboard.entries.len() - 1].score;
    }

    Ok(())
}

/// Bubble-sort a single entry upward to its correct position
/// More efficient than full sort for single insertion
/// Time complexity: O(n) worst case, O(1) best case
fn bubble_sort_entry_up(entries: &mut Vec<LeaderboardEntry>, start_idx: usize) {
    let mut idx = start_idx;

    // Move entry upward while score is higher than predecessor
    while idx > 0 && entries[idx].score > entries[idx - 1].score {
        entries.swap(idx, idx - 1);
        idx -= 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_bubble_sort_entry_up() {
        let mut entries = vec![
            LeaderboardEntry {
                player: Pubkey::new_unique(),
                score: 100,
                timestamp: 1,
                metadata: [0; 32],
            },
            LeaderboardEntry {
                player: Pubkey::new_unique(),
                score: 80,
                timestamp: 2,
                metadata: [0; 32],
            },
            LeaderboardEntry {
                player: Pubkey::new_unique(),
                score: 60,
                timestamp: 3,
                metadata: [0; 32],
            },
            LeaderboardEntry {
                player: Pubkey::new_unique(),
                score: 90,  // This should bubble up to position 1
                timestamp: 4,
                metadata: [0; 32],
            },
        ];

        bubble_sort_entry_up(&mut entries, 3);

        assert_eq!(entries[0].score, 100);
        assert_eq!(entries[1].score, 90);
        assert_eq!(entries[2].score, 80);
        assert_eq!(entries[3].score, 60);
    }

    #[test]
    fn test_pda_seeds() {
        let leaderboard_id = "daily";
        let player = Pubkey::new_unique();

        let leaderboard_seeds = get_leaderboard_seeds(leaderboard_id);
        assert_eq!(leaderboard_seeds.len(), 2);
        assert_eq!(leaderboard_seeds[0], b"leaderboard");
        assert_eq!(leaderboard_seeds[1], leaderboard_id.as_bytes());

        let player_score_seeds = get_player_score_seeds(&player, leaderboard_id);
        assert_eq!(player_score_seeds.len(), 3);
        assert_eq!(player_score_seeds[0], b"player_score");
        assert_eq!(player_score_seeds[1], player.as_ref());
        assert_eq!(player_score_seeds[2], leaderboard_id.as_bytes());
    }
}

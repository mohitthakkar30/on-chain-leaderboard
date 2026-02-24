"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.displayLeaderboard = displayLeaderboard;
exports.displayPlayerStats = displayPlayerStats;
exports.displaySuccess = displaySuccess;
exports.displayError = displayError;
exports.displayInfo = displayInfo;
const chalk_1 = __importDefault(require("chalk"));
/**
 * Display leaderboard rankings in a formatted table
 */
function displayLeaderboard(data, limit = 10) {
    console.log(chalk_1.default.bold.yellow('\n🏆 Leaderboard Rankings\n'));
    if (!data.entries || data.entries.length === 0) {
        console.log(chalk_1.default.gray('No entries yet. Be the first to submit a score!\n'));
        return;
    }
    // Header
    console.log(chalk_1.default.gray('Rank | Player                                     | Score  | Timestamp'));
    console.log(chalk_1.default.gray('-----|------------------------------------------|--------|---------------------------'));
    // Entries (limited to specified amount)
    const entriesToShow = data.entries.slice(0, limit);
    entriesToShow.forEach((entry, idx) => {
        const rank = chalk_1.default.bold.white((idx + 1).toString().padStart(4));
        const player = entry.player.toString().slice(0, 8) + '...' + entry.player.toString().slice(-3);
        const score = chalk_1.default.green(entry.score.toString().padStart(6));
        const timestamp = new Date(entry.timestamp.toNumber() * 1000).toLocaleString();
        console.log(`${rank} | ${player.padEnd(42)} | ${score} | ${timestamp}`);
    });
    // Footer
    console.log(chalk_1.default.gray(`\nShowing ${entriesToShow.length} of ${data.entries.length} entries`));
    console.log(chalk_1.default.gray(`Total Submissions: ${data.totalSubmissions.toString()}`));
    console.log(chalk_1.default.gray(`Last Updated: ${new Date(data.lastUpdated.toNumber() * 1000).toLocaleString()}`));
    console.log();
}
/**
 * Display player statistics
 */
function displayPlayerStats(data, playerKey) {
    console.log(chalk_1.default.bold.cyan('\n📊 Player Statistics\n'));
    console.log(chalk_1.default.white(`Player: ${playerKey}`));
    console.log(chalk_1.default.white(`Leaderboard: ${data.leaderboardId}\n`));
    console.log(chalk_1.default.green(`🎯 Best Score: ${data.bestScore.toString()}`));
    console.log(chalk_1.default.blue(`📈 Average Score: ${data.averageScore.toString()}`));
    console.log(chalk_1.default.yellow(`📝 Total Submissions: ${data.totalSubmissions}`));
    console.log(chalk_1.default.gray(`🕐 First Submission: ${new Date(data.firstSubmission.toNumber() * 1000).toLocaleString()}`));
    console.log(chalk_1.default.gray(`🕑 Last Submission: ${new Date(data.lastSubmission.toNumber() * 1000).toLocaleString()}`));
    if (data.recentScores && data.recentScores.length > 0) {
        console.log(chalk_1.default.bold.white('\n📜 Recent Scores (last 10):'));
        data.recentScores.forEach((record, idx) => {
            const date = new Date(record.timestamp.toNumber() * 1000).toLocaleString();
            console.log(chalk_1.default.gray(`  ${idx + 1}. ${chalk_1.default.white(record.score.toString())} (${date})`));
        });
    }
    console.log();
}
/**
 * Display success message with transaction link
 */
function displaySuccess(message, signature, cluster = 'devnet') {
    console.log(chalk_1.default.bold.green(`\n✅ ${message}`));
    if (signature) {
        console.log(chalk_1.default.gray(`   Tx: https://explorer.solana.com/tx/${signature}?cluster=${cluster}`));
    }
    console.log();
}
/**
 * Display error message
 */
function displayError(message, error) {
    console.log(chalk_1.default.bold.red(`\n❌ Error: ${message}`));
    if (error) {
        console.log(chalk_1.default.gray(`   ${error.message || error}`));
    }
    console.log();
}
/**
 * Display info message
 */
function displayInfo(message) {
    console.log(chalk_1.default.bold.blue(`\nℹ️  ${message}\n`));
}

import chalk from 'chalk';

/**
 * Display leaderboard rankings in a formatted table
 */
export function displayLeaderboard(data: any, limit: number = 10) {
  console.log(chalk.bold.yellow('\n🏆 Leaderboard Rankings\n'));

  if (!data.entries || data.entries.length === 0) {
    console.log(chalk.gray('No entries yet. Be the first to submit a score!\n'));
    return;
  }

  // Header
  console.log(
    chalk.gray(
      'Rank | Player                                     | Score  | Timestamp'
    )
  );
  console.log(
    chalk.gray(
      '-----|------------------------------------------|--------|---------------------------'
    )
  );

  // Entries (limited to specified amount)
  const entriesToShow = data.entries.slice(0, limit);
  entriesToShow.forEach((entry: any, idx: number) => {
    const rank = chalk.bold.white((idx + 1).toString().padStart(4));
    const player = entry.player.toString().slice(0, 8) + '...' + entry.player.toString().slice(-3);
    const score = chalk.green(entry.score.toString().padStart(6));
    const timestamp = new Date(entry.timestamp.toNumber() * 1000).toLocaleString();

    console.log(`${rank} | ${player.padEnd(42)} | ${score} | ${timestamp}`);
  });

  // Footer
  console.log(
    chalk.gray(
      `\nShowing ${entriesToShow.length} of ${data.entries.length} entries`
    )
  );
  console.log(
    chalk.gray(`Total Submissions: ${data.totalSubmissions.toString()}`)
  );
  console.log(
    chalk.gray(
      `Last Updated: ${new Date(data.lastUpdated.toNumber() * 1000).toLocaleString()}`
    )
  );
  console.log();
}

/**
 * Display player statistics
 */
export function displayPlayerStats(data: any, playerKey: string) {
  console.log(chalk.bold.cyan('\n📊 Player Statistics\n'));

  console.log(chalk.white(`Player: ${playerKey}`));
  console.log(chalk.white(`Leaderboard: ${data.leaderboardId}\n`));

  console.log(chalk.green(`🎯 Best Score: ${data.bestScore.toString()}`));
  console.log(chalk.blue(`📈 Average Score: ${data.averageScore.toString()}`));
  console.log(chalk.yellow(`📝 Total Submissions: ${data.totalSubmissions}`));
  console.log(
    chalk.gray(
      `🕐 First Submission: ${new Date(data.firstSubmission.toNumber() * 1000).toLocaleString()}`
    )
  );
  console.log(
    chalk.gray(
      `🕑 Last Submission: ${new Date(data.lastSubmission.toNumber() * 1000).toLocaleString()}`
    )
  );

  if (data.recentScores && data.recentScores.length > 0) {
    console.log(chalk.bold.white('\n📜 Recent Scores (last 10):'));
    data.recentScores.forEach((record: any, idx: number) => {
      const date = new Date(record.timestamp.toNumber() * 1000).toLocaleString();
      console.log(
        chalk.gray(
          `  ${idx + 1}. ${chalk.white(record.score.toString())} (${date})`
        )
      );
    });
  }

  console.log();
}

/**
 * Display success message with transaction link
 */
export function displaySuccess(
  message: string,
  signature?: string,
  cluster: string = 'devnet'
) {
  console.log(chalk.bold.green(`\n✅ ${message}`));
  if (signature) {
    console.log(
      chalk.gray(
        `   Tx: https://explorer.solana.com/tx/${signature}?cluster=${cluster}`
      )
    );
  }
  console.log();
}

/**
 * Display error message
 */
export function displayError(message: string, error?: any) {
  console.log(chalk.bold.red(`\n❌ Error: ${message}`));
  if (error) {
    console.log(chalk.gray(`   ${error.message || error}`));
  }
  console.log();
}

/**
 * Display info message
 */
export function displayInfo(message: string) {
  console.log(chalk.bold.blue(`\nℹ️  ${message}\n`));
}

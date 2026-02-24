#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { submitCommand } from './commands/submit';
import { viewCommand } from './commands/view';
import { statsCommand } from './commands/stats';
import { closeCommand } from './commands/close';

const program = new Command();

program
  .name('leaderboard-cli')
  .description('CLI client for Solana Leaderboard program')
  .version('1.0.0');

// Add commands
initCommand(program);
submitCommand(program);
viewCommand(program);
statsCommand(program);
closeCommand(program);

program.parse();

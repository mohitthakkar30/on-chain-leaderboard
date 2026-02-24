#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const init_1 = require("./commands/init");
const submit_1 = require("./commands/submit");
const view_1 = require("./commands/view");
const stats_1 = require("./commands/stats");
const close_1 = require("./commands/close");
const program = new commander_1.Command();
program
    .name('leaderboard-cli')
    .description('CLI client for Solana Leaderboard program')
    .version('1.0.0');
// Add commands
(0, init_1.initCommand)(program);
(0, submit_1.submitCommand)(program);
(0, view_1.viewCommand)(program);
(0, stats_1.statsCommand)(program);
(0, close_1.closeCommand)(program);
program.parse();

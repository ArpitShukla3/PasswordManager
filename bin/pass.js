#!/usr/bin/env node

import { program } from 'commander';
import { init } from '../src/commands/init.js';
import { unlock } from '../src/commands/unlock.js';
import { add } from '../src/commands/add.js';
import { find } from '../src/commands/find.js';
import { reset } from '../src/commands/reset.js';
import { update } from '../src/commands/update.js';

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pkg = require('../package.json');

program
    .name('pass')
    .description('Local Password Manager CLI')
    .version(pkg.version);

program.command('init')
    .description('Initialize the password vault')
    .action(init);

program.command('unlock')
    .description('Unlock the vault for a session')
    .action(unlock);

program.command('add <username>')
    .description('Add a new password')
    .option('--tags <tags...>', 'Tags for the password')
    .option('--len <length>', 'Length of password', '64')
    .action((username, options) => add(username, options));

program.command('find <query>')
    .description('Find passwords by username or tag')
    .action(find);

program.command('reset <username>')
    .description('Reset password for a user')
    .option('--len <length>', 'Length of password', '64')
    .action((username, options) => reset(username, options));

program.command('update <username>')
    .description('Update tags for a user')
    .option('--tags <tags...>', 'New tags')
    .action((username, options) => update(username, options));

program.parse(process.argv);

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = __dirname;

// ANSI Color codes for clean and beautiful terminal output
const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  blue: '\x1b[34m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

function logHeader(title) {
  console.log(`\n${COLORS.bold}${COLORS.cyan}======================================================================${COLORS.reset}`);
  console.log(`${COLORS.bold}${COLORS.cyan}>>> ${title}${COLORS.reset}`);
  console.log(`${COLORS.bold}${COLORS.cyan}======================================================================${COLORS.reset}\n`);
}

function logSuccess(message) {
  console.log(`${COLORS.bold}${COLORS.green}✔ ${message}${COLORS.reset}`);
}

function logError(message) {
  console.error(`${COLORS.bold}${COLORS.red}✘ ${message}${COLORS.reset}`);
}

function logInfo(message) {
  console.log(`${COLORS.bold}${COLORS.blue}ℹ ${message}${COLORS.reset}`);
}

// 1. Scan for MCP repositories (folders containing package.json, excluding node_modules/git/task)
function getMcpRepos() {
  const items = fs.readdirSync(rootDir);
  const repos = [];

  for (const item of items) {
    const fullPath = path.join(rootDir, item);
    if (!fs.statSync(fullPath).isDirectory()) continue;
    if (['node_modules', '.git', '.task'].includes(item)) continue;

    const pkgPath = path.join(fullPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      repos.push({
        name: item,
        path: fullPath,
        isCore: item.includes('core')
      });
    }
  }

  // Sort: core first, then others alphabetically
  repos.sort((a, b) => {
    if (a.isCore && !b.isCore) return -1;
    if (!a.isCore && b.isCore) return 1;
    return a.name.localeCompare(b.name);
  });

  return repos;
}

// Helper to run a command in a directory
function runCommand(commandString, cwd) {
  execSync(commandString, {
    cwd,
    stdio: 'inherit'
  });
}

// Action: Install dependencies
function actionInstall(repos) {
  logHeader('Installing dependencies for all repositories...');
  for (const repo of repos) {
    logInfo(`Running 'npm install' in: ${repo.name}`);
    try {
      runCommand('npm install', repo.path);
      logSuccess(`Installed successfully in: ${repo.name}`);
    } catch (error) {
      logError(`Failed to install in: ${repo.name}`);
      process.exit(1);
    }
  }
  logHeader('All dependencies installed successfully!');
}

// Action: Build all packages
function actionBuild(repos) {
  logHeader('Building all repositories...');
  for (const repo of repos) {
    logInfo(`Running 'npm run build' in: ${repo.name}`);
    try {
      runCommand('npm run build', repo.path);
      logSuccess(`Built successfully: ${repo.name}`);
    } catch (error) {
      logError(`Failed to build: ${repo.name}`);
      process.exit(1);
    }
  }
  logHeader('All repositories built successfully!');
}

// Action: Clean dist folders
function actionCleanDist(repos) {
  logHeader('Cleaning build output (dist) folders...');
  for (const repo of repos) {
    const distPath = path.join(repo.path, 'dist');
    if (fs.existsSync(distPath)) {
      logInfo(`Removing dist folder in: ${repo.name}`);
      try {
        fs.rmSync(distPath, { recursive: true, force: true });
        logSuccess(`Cleaned dist in: ${repo.name}`);
      } catch (error) {
        logError(`Failed to clean dist in: ${repo.name}. Details: ${error.message}`);
      }
    } else {
      logInfo(`No dist folder found in: ${repo.name}`);
    }
  }
  logHeader('Clean build output completed!');
}

// Action: Git pull in each repository
function actionPull(repos) {
  logHeader('Running git pull for all repositories...');
  const results = { success: [], failed: [], skipped: [] };

  for (const repo of repos) {
    const gitPath = path.join(repo.path, '.git');
    if (!fs.existsSync(gitPath)) {
      logInfo(`Skipped: ${repo.name} (Not a git repository)`);
      results.skipped.push(repo.name);
      continue;
    }

    logInfo(`Running 'git pull' in: ${repo.name}`);
    try {
      runCommand('git pull', repo.path);
      logSuccess(`Pulled successfully in: ${repo.name}`);
      results.success.push(repo.name);
    } catch (error) {
      logError(`Failed to run git pull in: ${repo.name}. Details: ${error.message}`);
      results.failed.push(repo.name);
    }
  }

  logHeader('Git Pull Summary');
  if (results.success.length > 0) {
    console.log(`${COLORS.bold}${COLORS.green}Updated successfully (${results.success.length}):${COLORS.reset}`);
    results.success.forEach(name => console.log(`  ✔ ${name}`));
  }
  if (results.failed.length > 0) {
    console.log(`\n${COLORS.bold}${COLORS.red}Failed to update (${results.failed.length}):${COLORS.reset}`);
    results.failed.forEach(name => console.log(`  ✘ ${name}`));
  }
  if (results.skipped.length > 0) {
    console.log(`\n${COLORS.bold}${COLORS.yellow}Skipped (No .git folder) (${results.skipped.length}):${COLORS.reset}`);
    results.skipped.forEach(name => console.log(`  - ${name}`));
  }
  console.log();

  if (results.failed.length > 0) {
    process.exit(1);
  }
}

// Main entrypoint
const args = process.argv.slice(2);
const action = args[0] || 'build';

const repos = getMcpRepos();

if (repos.length === 0) {
  logError('No MCP repositories containing package.json were found in the root directory.');
  process.exit(1);
}

logInfo(`Found ${repos.length} repositories to process:`);
repos.forEach((r, idx) => {
  console.log(`  ${idx + 1}. ${r.name} ${r.isCore ? COLORS.yellow + '(Core)' + COLORS.reset : ''}`);
});

switch (action) {
  case 'install':
    actionInstall(repos);
    break;
  case 'build':
    actionBuild(repos);
    break;
  case 'clean-dist':
    actionCleanDist(repos);
    break;
  case 'pull':
    actionPull(repos);
    break;
  default:
    logError(`Unknown action: ${action}`);
    console.log('Available actions: install, build, clean-dist, pull');
    process.exit(1);
}

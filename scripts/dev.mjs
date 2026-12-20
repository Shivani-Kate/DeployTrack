import { spawn as nodeSpawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createConcurrently,
  KillOnSignal,
  KillOthers,
  LogError,
  LogExit,
  Logger,
  LogOutput,
} from 'concurrently';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Direct Node spawn avoids cmd.exe ENOENT when cmd.exe is unavailable on Windows
const directNodeSpawn = (command, options) => {
  const args = command.trim().split(/\s+/);
  return nodeSpawn(process.execPath, args, { ...options, shell: false });
};

const logger = new Logger({ prefixFormat: 'name' });
const abortController = new AbortController();

const { result } = createConcurrently(
  [
    {
      name: 'server',
      command: 'node_modules/nodemon/bin/nodemon.js src/server.js',
      cwd: path.join(rootDir, 'server'),
      prefixColor: 'cyan',
    },
    {
      name: 'client',
      command: 'node_modules/vite/bin/vite.js',
      cwd: path.join(rootDir, 'client'),
      prefixColor: 'magenta',
    },
  ],
  {
    logger,
    outputStream: process.stdout,
    abortSignal: abortController.signal,
    spawn: directNodeSpawn,
    controllers: [
      new LogError({ logger }),
      new LogOutput({ logger }),
      new LogExit({ logger }),
      new KillOnSignal({ process, abortController }),
      new KillOthers({ logger, abortController, conditions: ['failure', 'success'] }),
    ],
  }
);

result.catch((err) => {
  if (err) {
    console.error(err);
  }
  process.exit(1);
});

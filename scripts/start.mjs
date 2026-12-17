import { spawn } from 'node:child_process';
import path from 'node:path';
import { appEnvironment, packageRoot } from './runtime.mjs';

const service = spawn(process.execPath, [path.join(packageRoot, 'bin', 'cli.js')], {
  env: appEnvironment(),
  stdio: 'inherit',
});
service.on('error', error => { console.error(error.message); process.exitCode = 1; });
service.on('exit', code => { process.exitCode = code ?? 1; });

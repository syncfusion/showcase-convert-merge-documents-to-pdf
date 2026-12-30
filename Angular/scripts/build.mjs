// Builds the app for production. Hosting settings come from the environment, all optional:
//   BASE_PATH                public path of the app, such as /tools/pdf/ (default /)
//   API_BASE_URL             address of the conversion API
//   SYNCFUSION_LICENSE_KEY   Syncfusion license key. Visitors can see it.
// The last two replace the values in src/environments/environment.ts.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { BASE_PATH, API_BASE_URL, SYNCFUSION_LICENSE_KEY } = process.env;
const args = ['build', ...process.argv.slice(2)];
if (BASE_PATH) args.push('--base-href', BASE_PATH, '--deploy-url', BASE_PATH);
args.push('--define', `API_BASE_URL=${JSON.stringify(API_BASE_URL ?? '')}`);
args.push('--define', `SYNCFUSION_LICENSE_KEY=${JSON.stringify(SYNCFUSION_LICENSE_KEY ?? '')}`);

const cli = createRequire(import.meta.url).resolve('@angular/cli/bin/ng.js');
process.exit(spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit' }).status ?? 1);

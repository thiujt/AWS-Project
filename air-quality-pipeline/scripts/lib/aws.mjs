import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

/** Shared CLI options for all scripts. */
export function cliArgs(extraOptions = {}) {
  const { values } = parseArgs({
    options: {
      stack: { type: 'string', default: process.env.STACK_NAME || 'aqi-pipeline' },
      region: { type: 'string', default: process.env.AWS_REGION || 'ap-southeast-2' },
      profile: { type: 'string', default: 'fcaj-workshop' },
      ...extraOptions,
    },
  });
  return values;
}

/** Run the AWS CLI with an argument array (no shell, so no quoting issues on Windows). */
export function aws(args, { region, profile, json = true, quiet = false }) {
  const full = [...args, '--region', region, '--profile', profile, '--no-cli-pager'];
  if (json) full.push('--output', 'json');
  const out = execFileSync('aws', full, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', quiet ? 'pipe' : 'inherit'],
    maxBuffer: 32 * 1024 * 1024,
  });
  return json && out.trim() ? JSON.parse(out) : out;
}

export function stackOutputs(stack, awsOptions) {
  const res = aws(['cloudformation', 'describe-stacks', '--stack-name', stack], awsOptions);
  const outputs = res.Stacks?.[0]?.Outputs ?? [];
  return Object.fromEntries(outputs.map((o) => [o.OutputKey, o.OutputValue]));
}

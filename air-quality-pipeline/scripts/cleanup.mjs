// Remove every resource created by the stack.
//   1. Stop new ingest runs (reserved concurrency = 0) and wait for running ones to finish
//   2. Empty both buckets (CloudFormation cannot delete non-empty buckets)
//   3. Delete the stack and wait (CloudFront takes several minutes)
//   4. Verify nothing is left
//
//   node scripts/cleanup.mjs [--stack aqi-pipeline] [--region ap-southeast-2] [--profile fcaj-workshop] [--yes]
import { createInterface } from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { aws, cliArgs, stackOutputs } from './lib/aws.mjs';

const args = cliArgs({ yes: { type: 'boolean', default: false } });
const { stack, region, profile } = args;
const awsOptions = { region, profile };

const out = stackOutputs(stack, awsOptions);
console.log(`Stack ${stack} (${region}) will be DELETED, including:`);
for (const key of ['WebsiteUrl', 'DataBucketName', 'WebBucketName', 'IngestFunctionName', 'AthenaWorkGroupName']) {
  console.log(`  ${key}: ${out[key]}`);
}

if (!args.yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Type the stack name (${stack}) to confirm: `);
  rl.close();
  if (answer.trim() !== stack) {
    console.log('Aborted.');
    process.exit(1);
  }
}

console.log('1/4 stopping ingest Lambda (reserved concurrency 0) ...');
aws(['lambda', 'put-function-concurrency', '--function-name', out.IngestFunctionName, '--reserved-concurrent-executions', '0'], awsOptions);
await sleep(15_000); // an hourly run takes a few seconds; let any in-flight run finish

const emptyBuckets = () => {
  for (const bucket of [out.DataBucketName, out.WebBucketName]) {
    console.log(`    emptying s3://${bucket}`);
    aws(['s3', 'rm', `s3://${bucket}`, '--recursive', '--only-show-errors'], { ...awsOptions, json: false });
  }
};

console.log('2/4 emptying buckets ...');
emptyBuckets();

console.log('3/4 deleting stack (CloudFront can take 5-15 minutes) ...');
for (let attempt = 1; attempt <= 2; attempt++) {
  aws(['cloudformation', 'delete-stack', '--stack-name', stack], { ...awsOptions, json: false });
  try {
    aws(['cloudformation', 'wait', 'stack-delete-complete', '--stack-name', stack], { ...awsOptions, json: false });
    break;
  } catch (err) {
    if (attempt === 2) throw err;
    console.log('    delete did not complete; emptying buckets again and retrying ...');
    emptyBuckets();
  }
}

console.log('4/4 verifying ...');
try {
  aws(['cloudformation', 'describe-stacks', '--stack-name', stack], { ...awsOptions, quiet: true });
  console.log('    WARNING: stack still exists, check the CloudFormation console.');
} catch {
  console.log('    stack deleted.');
}
console.log('Done. Also check: AWS Budgets (delete if unused) and Billing after 24-48h.');
console.log('SAM keeps deployment artifacts in the "aws-sam-cli-managed-default" stack/bucket; delete it too if you no longer use SAM.');

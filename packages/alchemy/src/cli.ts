/**
 * The drift report as a command. Run it with tsx, so that the stack file can be loaded:
 *
 *   tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod
 *   tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod --stack infra/alchemy.run.ts
 *   tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod --ignore created,modified,etag
 */
import { parseArgs } from 'node:util';
import { logDrift } from './drift.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { stack: { type: 'string' }, ignore: { type: 'string' } },
});
const [stage] = positionals;
if (stage === undefined) {
  console.error('usage: tsx cli.ts <stage> [--stack <file>] [--ignore <name,name>]');
  process.exit(1);
}
await logDrift({
  stage,
  ...(values.stack === undefined ? {} : { stack: values.stack }),
  ...(values.ignore === undefined ? {} : { ignore: values.ignore.split(',') }),
});

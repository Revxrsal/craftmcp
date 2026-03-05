// noinspection ExceptionCaughtLocallyJS

import { createGenerator } from 'ts-json-schema-generator';
import path from 'path';
import { returnValue } from './ipc';

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { ALL_CAPABILITIES, Capability } from './capabilities';
import { patchModule } from './module-patch';

const argv = yargs(hideBin(process.argv))
  .command('schema <file>', 'Generate schema')
  .command('execute <file> <params>', 'Execute user script')
  .option('cap', {
    type: 'array',
    string: true,
    describe: 'Granted capabilities',
    choices: ALL_CAPABILITIES,
  })
  .strict()
  .parseSync();

export const operation = argv._[0] as 'schema' | 'execute';
export const userFilePath = argv.file as string;
export const capabilities = (argv.cap ?? []) as Capability[];
export const paramsString = argv.params as string | undefined;

async function main() {
  try {
    if (operation === 'schema') {
      const generator = createGenerator({
        path: userFilePath,
        type: 'Params',
        skipTypeCheck: true,
      });
      returnValue({
        success: true,
        result: generator.createSchema('Params'),
      });
      return;
    }

    if (operation === 'execute') {
      await require('typescript');
      await require('ts-node').register({
        transpileOnly: true,
        compilerOptions: { module: 'commonjs', target: 'ES2022' },
      });
      const originalRequire = patchModule(capabilities);
      const userModule = originalRequire(path.resolve(userFilePath));
      if (typeof userModule.run !== 'function') {
        throw new Error(
          `User module must export run() (found ${JSON.stringify(userModule)})`
        );
      }
      const params = JSON.parse(paramsString ?? '{}');
      const result = await userModule.run(params);
      returnValue({
        success: true,
        result: result === undefined ? null : result,
      });
      return;
    }

    throw new Error(`Unknown operation "${operation}"`);
  } catch (err: any) {
    returnValue({ success: false, error: err.message });
    process.exit(1);
  }
}

void main();

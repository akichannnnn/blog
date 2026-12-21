import { watchDiagrams } from './prepare-d2.ts';
import './prepare-covers.ts';

watchDiagrams();

const hugo = Bun.spawn(['hugo', 'server', ...process.argv.slice(2)], {
  stdin: 'inherit',
  stdout: 'inherit',
  stderr: 'inherit',
});

process.exit(await hugo.exited);

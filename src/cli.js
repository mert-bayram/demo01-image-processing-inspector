import { parseArgs } from 'node:util';
import { observeFile } from './observe.js';

const { values } = parseArgs({ options: {
  image: { type: 'string' }, json: { type: 'string' }, marked: { type: 'string' },
  'product-code': { type: 'string', default: 'DEMO-01' },
}});
if (!values.image || !values.json || !values.marked) {
  console.error('Kullanım: node src/cli.js --image foto.png --json sonuc.json --marked isaretli.png [--product-code DEMO-01]');
  process.exit(2);
}
console.log(JSON.stringify(observeFile(values.image, values.json, values.marked, values['product-code']), null, 2));

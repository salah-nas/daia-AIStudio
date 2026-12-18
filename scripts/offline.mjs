import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';

const root = new URL('../dist/',import.meta.url);
const template = readFileSync(new URL('./worker.js',import.meta.url),'utf8');
const files = readdirSync(root,{recursive:true})
  .map(name=>name.replaceAll('\\','/'))
  .filter(name=>name!=='sw.js' && /\.(woff2|html|js|css|webmanifest|png|svg|webp)$/.test(name))
  .sort();
const hash = createHash('sha256').update(template);
const manifest = files.map(name=>{
  const data = readFileSync(new URL(name,root));
  hash.update(name).update(data);
  const integrity = 'sha256-'+createHash('sha256').update(data).digest('base64');
  return {name,integrity};
});
const version = hash.digest('hex').slice(0,20);
writeFileSync(new URL('sw.js',root),template
  .replace('"__VERSION__"',JSON.stringify(version))
  .replace('"__ASSETS__"',JSON.stringify(manifest)));
console.log('Recursos para uso sin conexión',files.length,version);

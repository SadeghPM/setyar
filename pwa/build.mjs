import {build} from 'esbuild'
import {readFileSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
copyFileSync('app/globals.css','app.css')
const opts={bundle:true,minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}}
await build({...opts,stdin:{contents:"import {createRoot} from 'react-dom/client';import Page from './app/page.jsx';createRoot(document.getElementById('app')).render(<Page/>)",loader:'jsx',resolveDir:process.cwd()},outfile:'app.js'})
const hash=createHash('sha256')
for(const name of ['pwa/worker.js','index.html','app.js','app.css','manifest.webmanifest','0.webp','1.webp','2.webp','Dastkhat-Variable.woff2','icon-512.png'])hash.update(readFileSync(name))
await build({...opts,entryPoints:['pwa/worker.js'],define:{...opts.define,BUILD:JSON.stringify(hash.digest('hex').slice(0,16))},outfile:'sw.js'})

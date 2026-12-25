import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
test('the Pages path contains the font, install icons and browser entry points',()=>{
 const base=new URL('https://example.org/setyar/')
 const css=readFileSync('app/globals.css','utf8')
 const html=readFileSync('index.html','utf8')
 const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'))
 const font=css.match(/url\(([^)]*woff2)\)/)[1]
 assert.equal(new URL(font,base).pathname,'/setyar/Dastkhat-Variable.woff2')
 for(const src of [font,...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(x=>typeof x==='string'?x:x[1]).concat(manifest.icons.map(x=>x.src))){
  assert.ok(new URL(src,base).pathname.startsWith('/setyar/'))
  if(!['./app.js','./app.css'].includes(src))assert.ok(existsSync(src))
 }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const bundle=await build({
 stdin:{contents:`import Markdown from './app/Markdown';import {renderToStaticMarkup} from 'react-dom/server';export const render=text=>renderToStaticMarkup(<Markdown text={text}/>);`,loader:'jsx',resolveDir:process.cwd()},
 jsx:'automatic',platform:'node',bundle:true,format:'cjs',write:false
})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
const {render}=mod.exports

test('renders bold, italic and nested lists',()=>{
 const html=render('* **اسکوات:** *آرام*\n    * ۳ ست\n* پرس')
 assert.match(html,/<ul><li><strong>اسکوات:<\/strong> <em>آرام<\/em><ul><li>۳ ست<\/li><\/ul><\/li><li>پرس<\/li><\/ul>/)
})

test('keeps numbering and headings',()=>{
 const html=render('## برنامه\n\n۲. اول\n۳. دوم')
 assert.match(html,/<h3 dir="auto">برنامه<\/h3><ol start="2">/)
})

test('does not run HTML or unsafe links',()=>{
 const html=render('<img src=x onerror=alert(1)> [x](javascript:alert(1)) 3*10*2')
 assert.doesNotMatch(html,/<img|<a |<em>/)
})

// Small, safe Markdown renderer for AI replies. It builds React elements only (no innerHTML).
const INLINE=/(`[^`\n]+`)|\*\*(?=\S)([\s\S]*?\S)\*\*|(?<![\p{L}\p{N}*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\p{L}\p{N}*])|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gu

function inline(text){
 const out=[]
 let last=0
 for(const m of text.matchAll(INLINE)){
  if(m.index>last)out.push(text.slice(last,m.index))
  const key=m.index
  if(m[1])out.push(<code key={key} dir="ltr">{m[1].slice(1,-1)}</code>)
  else if(m[2])out.push(<strong key={key}>{inline(m[2])}</strong>)
  else if(m[3])out.push(<em key={key}>{inline(m[3])}</em>)
  else out.push(<a key={key} href={m[5]} target="_blank" rel="noopener noreferrer">{m[4]}</a>)
  last=m.index+m[0].length
 }
 if(last<text.length)out.push(text.slice(last))
 return out
}

const ITEM=/^(\s*)([-*+•]|[0-9۰-۹]+[.)])\s+(.*)$/
const HEADING=/^\s*(#{1,6})\s+(.*)$/
const FENCE=/^\s*```/
const RULE=/^\s*([-*_])(\s*\1){2,}\s*$/
const isBlock=l=>!l.trim()||ITEM.test(l)||HEADING.test(l)||FENCE.test(l)||RULE.test(l)
const toNumber=s=>Number(s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g,''))

function list(items,key){
 const first=items[0]
 const Tag=first.ordered?'ol':'ul'
 const groups=[]
 for(const item of items){
  if(groups.length&&item.indent>first.indent)groups.at(-1).children.push(item)
  else groups.push({...item,children:[]})
 }
 return <Tag key={key} start={first.ordered?first.number:undefined}>
  {groups.map((g,i)=><li key={i}>{inline(g.text)}{g.children.length>0&&list(g.children,'sub')}</li>)}
 </Tag>
}

function blocks(source){
 const lines=source.replace(/\r\n?/g,'\n').split('\n')
 const out=[]
 let i=0
 while(i<lines.length){
  const line=lines[i],key=i
  let m
  if(!line.trim()){i++}
  else if(FENCE.test(line)){
   const code=[]
   for(i++;i<lines.length&&!FENCE.test(lines[i]);i++)code.push(lines[i])
   i++
   out.push(<pre key={key} dir="ltr"><code>{code.join('\n')}</code></pre>)
  }else if(RULE.test(line)){out.push(<hr key={key}/>);i++}
  else if(m=line.match(HEADING)){
   const Tag=m[1].length<3?'h3':'h4'
   out.push(<Tag key={key} dir="auto">{inline(m[2])}</Tag>);i++
  }else if(ITEM.test(line)){
   const items=[]
   const ordered=/\d|[۰-۹]/.test(line.match(ITEM)[2])
   while(i<lines.length){
    const item=lines[i].match(ITEM)
    if(item){
     const next={indent:item[1].length,ordered:/[0-9۰-۹]/.test(item[2]),number:toNumber(item[2]),text:item[3]}
     // A change of list type at the top level starts a new list.
     if(items.length&&next.indent<=items[0].indent&&next.ordered!==ordered)break
     items.push(next);i++
    }else if(!lines[i].trim()&&ITEM.test(lines[i+1]||'')){i++}
    else if(/^\s+\S/.test(lines[i])&&!FENCE.test(lines[i])){items.at(-1).text+=' '+lines[i].trim();i++}
    else break
   }
   out.push(list(items,key))
  }else{
   const para=[line]
   for(i++;i<lines.length&&!isBlock(lines[i]);i++)para.push(lines[i])
   out.push(<p key={key} dir="auto">{inline(para.join('\n'))}</p>)
  }
 }
 return out
}

export default function Markdown({text}){
 return <div className="chatText chatMarkdown">{blocks(String(text||''))}</div>
}

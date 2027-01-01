import {useState} from 'react'
import {BookOpen,ChevronLeft,Search,ZoomIn,ZoomOut,WifiOff,RotateCcw} from 'lucide-react'
import {muscleLabels,groups,gearLabels,gearText,searchMoves} from './catalog'
import SmartGuide from './SmartGuide'

export function Equipment({profile,change}){
 const selected=profile.equipment||[]
 const active=k=>selected.includes(k)
 return <div className="equipment">
 <h3>وسایل در دسترس</h3>
 <small>بدون انتخاب، برای خانه و فضای باز فقط وزن بدن و برای باشگاه همهٔ وسایل در نظر گرفته می‌شود. وزن بدن همیشه مجاز است.</small>
 <div className="chips">{Object.entries(gearLabels).map(([k,label])=><button type="button" key={k} aria-pressed={active(k)} onClick={()=>change('equipment',active(k)?selected.filter(v=>v!==k):k==='x'?['x']:[...selected.filter(v=>v!=='x'),k])}>{k==='x'?'فقط وزن بدن':label}</button>)}</div>
 </div>
}

export function Library({cat,open}){
 const [query,Q]=useState(''),[group,G]=useState(''),[gear,T]=useState('')
 const items=searchMoves(cat.items(),query,group,gear)
 function clear(){Q('');G('');T('')}
 return <section className="library">
 <div className="flex"><h1>کتابخانهٔ حرکات</h1><span className="resultCount" aria-live="polite">{items.length.toLocaleString('fa-IR')} حرکت</span></div>
 <div className="filters">
 <label><Search size={19}/><input aria-label="جست‌وجوی حرکت" type="search" dir="auto" placeholder="نام فارسی یا انگلیسی حرکت" value={query} onChange={e=>Q(e.target.value)}/></label>
 <select aria-label="گروه عضلانی" value={group} onChange={e=>G(e.target.value)}><option value="">همهٔ عضلات</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <select aria-label="وسیله" value={gear} onChange={e=>T(e.target.value)}><option value="">همهٔ وسایل</option>{Object.entries(gearLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 </div>
 {(query||gear||group)&&<button className="guide" onClick={clear}><RotateCcw size={16}/>پاک کردن فیلترها</button>}
 <div className="moveGrid">{items.map(m=><button key={m.id} onClick={()=>open(m.id)}>
 <span><b>{m.fa}</b><small dir="ltr">{m.en}</small><em>{groups[m.group]} · {gearText(m)}</em></span>
 <ChevronLeft size={18}/></button>)}</div>
 {!items.length&&<p>حرکتی پیدا نشد. نام کوتاه‌تر یا فیلتر دیگری را امتحان کن.</p>}
 </section>
}

export function Movement({move,pic,db,busy,B,saveDevice}){
 const [failed,F]=useState(false),[large,L]=useState(false)
 const zoom=large?'نمای کنار هم':'بزرگ‌نمایی'
 return <div className="movement">
 <small dir="ltr">{move.en}</small>
 <div className="meta">{groups[move.group]} · {gearText(move)}</div>
 {pic&&<div className="custom"><img src={pic} alt={move.fa} width="450" height="450"/></div>}
 {move.image&&(failed?<button className="guide" onClick={()=>F(false)}><WifiOff/>تصویر در دسترس نیست · تلاش دوباره</button>:
 <figure>
 <button type="button" className={'diagramPair'+(large?' large':'')} onClick={()=>L(!large)} aria-label={zoom+' تصویر '+move.fa}>
 {['شروع','پایان'].map(label=><span className="diagramFrame" key={label}>
 <img src={'./'+move.image} alt={label+' حرکت '+move.fa} width="900" height="450" onError={()=>F(true)}/>{label}
 </span>)}
 </button>
 <figcaption style={{padding:0}}><button type="button" className="diagramToggle" onClick={()=>L(!large)}>{large?<ZoomOut size={17}/>:<ZoomIn size={17}/>}{zoom}</button></figcaption>
 </figure>)}
 {move.targets?.length>0&&<p className="muscleKey">عضلهٔ هدف · {move.targets.map(t=>muscleLabels[t]).join('، ')}</p>}
 <h3><BookOpen size={19}/> روش اجرا</h3>
 {move.steps?.length>0&&<ol className="formSteps">{move.steps.map((step,i)=><li key={i}>{step}</li>)}</ol>}
 {move.tip?<p className="formTip"><b>نکتهٔ اجرا</b> {move.tip}</p>:!move.steps?.length&&<p>هنوز توضیحی برای این حرکت ثبت نشده است.</p>}
 {move.instructions?.length>0&&<details className="sourceSteps"><summary>متن اصلی انگلیسی</summary>
 <ol lang="en" dir="ltr">{move.instructions.map((step,i)=><li key={i}>{step}</li>)}</ol></details>}
 <SmartGuide {...{move,db,busy,B,saveDevice}}/>
 </div>
}

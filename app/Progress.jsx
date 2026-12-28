import {useState} from 'react'
import {Award} from 'lucide-react'
import {groups,muscleLabels} from './catalog'
import {exerciseStats,muscleVolume} from './analytics'

const periods=[['week','هفتهٔ انتخاب‌شده'],['recent','۴ هفتهٔ اخیر'],['all','کل سوابق']]
const chartModes=[['max','بیشترین وزنه (کیلوگرم)'],['e1rm','تخمین ۱RM (کیلوگرم)'],['volume','حجم کل (کیلوگرم)']]

export default function Progress({db,cat,week,history,choices,selected,onSelect,fmt,fa}){
 const [period,setPeriod]=useState('week')
 const [chartMode,setChartMode]=useState('max')
 const vol=muscleVolume(db,cat,period==='week'?{week}:period==='recent'?{weeks:4}:{})
 const groupRows=Object.entries(groups).map(([k,label])=>[k,label,vol.byGroup[k]||0]).filter(([k,,v])=>k!=='other'||v>0).sort((a,b)=>b[2]-a[2])
 const maxGroup=Math.max(1,...groupRows.map(r=>r[2]))
 const muscleRows=Object.entries(vol.byMuscle).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
 const {rows:stats,prs}=exerciseStats(history,selected)
 const chartMax=Math.max(1,...stats.slice(0,10).map(s=>s[chartMode]))
 const hasNewPr=prs.newWeight||prs.newE1rm||prs.newVolume

 return <>
  <h1>روند پیشرفت</h1>
  <div className="statGrid">
   <section className="panel statCard"><strong>{fa(history.filter(s=>s.entries.length===s.list.length).length)}</strong><small>جلسات کامل‌شده</small></section>
   <section className="panel statCard"><strong>{fa(history.reduce((n,s)=>n+s.entries.length,0))}</strong><small>حرکات انجام‌شده</small></section>
  </div>

  <section className="panel volumePanel">
   <div className="flex heading">
    <h2>حجم عضلات (ست کاری)</h2>
    <small>{fa(vol.totalSets)} ست</small>
   </div>
   <div className="historyTabs">
    {periods.map(([k,label])=><button type="button" key={k} aria-pressed={period===k} onClick={()=>setPeriod(k)}>{label}</button>)}
   </div>
   {vol.totalSets?<div className="muscleBars">
    {groupRows.map(([k,label,sets])=><div className="muscleBarRow" key={k}>
     <span>{label}</span>
     <div className="muscleBarTrack"><div style={{width:(sets/maxGroup*100)+'%'}}/></div>
     <b>{fa(sets)}</b>
    </div>)}
   </div>:<p>در این بازه ست کاری انجام‌شده‌ای ثبت نشده است.</p>}
   {vol.balanceNotes.map((note,i)=><p className="balanceNote" key={i}>{note}</p>)}
   {muscleRows.length>0&&<details className="targetDetails">
    <summary>تفکیک عضلات دقیق ({fa(muscleRows.length)})</summary>
    <div className="muscleTagGrid">
     {muscleRows.map(([k,sets])=><div className="muscleTag" key={k}><span>{muscleLabels[k]||k}</span><b>{fa(sets)} ست</b></div>)}
    </div>
   </details>}
  </section>

  {choices.length?<>
   <select aria-label="انتخاب حرکت" value={selected} onChange={e=>onSelect(e.target.value)}>{choices.map(x=><option key={x}>{x}</option>)}</select>
   <div className="prGrid">
    <section className={'panel prCard'+(prs.newWeight?' newPr':'')}><small>بهترین وزنه</small><strong>{fa(prs.bestWeight)} کیلو</strong></section>
    <section className={'panel prCard'+(prs.newE1rm?' newPr':'')}><small>تخمین ۱RM</small><strong>{fa(prs.bestE1rm)} کیلو</strong></section>
    <section className={'panel prCard'+(prs.newVolume?' newPr':'')}><small>بهترین حجم جلسه</small><strong>{fa(prs.bestVolume)} کیلو</strong></section>
   </div>
   {hasNewPr&&<p className="prBanner"><Award size={18}/> رکورد جدید در آخرین جلسهٔ این حرکت ثبت شد!</p>}
   <section className="panel">
    <div className="historyTabs">
     {chartModes.map(([k,label])=><button type="button" key={k} aria-pressed={chartMode===k} onClick={()=>setChartMode(k)}>{label.split(' (')[0]}</button>)}
    </div>
    <h3>{chartModes.find(([k])=>k===chartMode)?.[1]}</h3>
    <div className="chart">{stats.slice(0,10).map((s,j)=><div key={j}>{fa(s[chartMode])}<div style={{height:4+130*s[chartMode]/chartMax}}/>{fmt(s.date)}</div>)}</div>
   </section>
   {stats.map((s,j)=><section className="panel statRow" key={j}><div><strong>{fmt(s.date,true)}</strong><small>{fa(s.reps)} تکرار · تخمین ۱RM: {fa(s.e1rm)} کیلو</small></div><div className="statVolume"><b>{fa(s.volume)}</b><small>کیلوگرم حجم</small></div></section>)}
  </>:<p>برای دیدن نمودار، وزنه و تکرار یک حرکت را ثبت کن.</p>}
 </>
}

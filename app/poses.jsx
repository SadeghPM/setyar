export const names=['پرس سینه هالتر','پرس بالا سینه دمبل','قفسه سینه دمبل','پشت بازو سیم‌کش','پشت بازو دمبل بالای سر','لت سیم‌کش','قایقی سیم‌کش','زیربغل دمبل خم','جلو بازو دمبل','جلو بازو چکشی','اسکوات هالتر','ددلیفت رومانیایی','ساق پا ایستاده','پرس سرشانه دمبل','نشر جانب دمبل','کرانچ شکم','کرانچ معکوس','ددباگ']
export const tips=['میله را به‌آرامی به بخش میانی سینه نزدیک کن و دوباره بالا ببر. کف پاها روی زمین بماند.','نیمکت را حدود ۳۰ درجه تنظیم کن. دمبل‌ها را از کنار بالای سینه به سمت بالا فشار بده.','با آرنج کمی خم، دست‌ها را تا امتداد سینه باز کن و در یک مسیر قوسی بالا بیاور.','آرنج‌ها کنار بدن ثابت باشند. با باز کردن آرنج، میله را به سمت ران پایین ببر.','دمبل را با دو دست نگه دار. بازوها کنار سر بمانند و با باز کردن آرنج دمبل را بالا ببر.','میله را به سمت بالای سینه بکش و آرنج‌ها را به سمت پایین هدایت کن.','تنه ثابت باشد. دسته را به سمت شکم بکش و آرام برگردان.','با دست آزاد به نیمکت تکیه بده. دمبل را نزدیک بدن به سمت لگن بکش.','کف دست‌ها رو به جلو و آرنج‌ها کنار تنه باشند. دمبل‌ها را بدون تاب دادن بدن بالا بیاور.','کف دست‌ها رو به هم بمانند. با خم کردن آرنج‌ها دمبل‌ها را بالا ببر.','میله روی عضلات بالای پشت باشد. زانوها هم‌جهت با پنجه‌ها و کف پاها روی زمین بمانند.','زانوها کمی خم باشند. لگن را عقب ببر و میله را نزدیک پاها پایین بیاور. کمر را در حالت طبیعی نگه دار.','با تکیه به یک سطح ثابت، پاشنه‌ها را بالا ببر و آرام پایین بیاور.','دمبل‌ها را از دو طرف شانه به بالای سر ببر. کمر را بیش از حد گود نکن.','با آرنج کمی خم، دمبل‌ها را از کنار بدن تا ارتفاع شانه بالا بیاور.','با زانوهای خم و کف پا روی زمین، شانه‌ها را کمی بلند کن. گردن را نکش و آرام برگرد.','با زانوهای خم، لگن را کمی از زمین جدا کن و زانوها را به سمت سینه بیاور. پاها را تاب نده.','به پشت دراز بکش. دست و پای مخالف را آرام باز کن و برگردان. کمر را ثابت نگه دار و سمت دیگر را انجام بده. تکرارها برای هر سمت است.']
function CorePose({i,end}){
 const crunch=i===15&&end,reverse=i===16&&end,extend=i===17&&end
 const shoulder=crunch?[34,57]:[30,72], hip=reverse?[59,61]:[62,73]
 const head=crunch?[25,46]:[15,70]
 const knee=i===15?[80,48]:[62,39]
 const foot=i===15?[98,78]:[94,39]
 const line=(pts,c,w)=><polyline points={pts.join(' ')} stroke={c} strokeWidth={w}/>
 return <svg viewBox="0 0 110 112" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 <path d="M5 83H105" stroke="#667585" strokeWidth="4"/>
 {!reverse&&line([hip,knee,foot],'#718293',9)}
 {line([hip,reverse?[39,34]:extend?[83,62]:knee,reverse?[66,19]:extend?[104,65]:foot],'#bbc9d3',9)}
 {reverse&&line([hip,[42,35],[69,22]],'#bbc9d3',9)}
 {line([head,shoulder,hip],'#8b9aa5',12)}
 {line([shoulder,hip],'#9cabb6',16)}
 {line([[46,crunch?63:reverse?66:73],hip],'#45ebc3',14)}
 <circle cx={head[0]} cy={head[1]} r="8" fill="#d2dae0"/>
 {i===17&&line([shoulder,[30,33]],'#7f8e98',7)}
 {line([shoulder,i===15?(crunch?[52,48]:[49,59]):i===16?[48,78]:extend?[15,55]:[34,54],i===15?(crunch?[38,52]:[33,63]):i===16?[69,78]:extend?[4,45]:[34,33]],'#dce4ec',6)}
 </svg>
}

export function Pose({i,end=false}){
if(i>=15)return <CorePose i={i} end={end}/>
let a=end,front=[2,5,13,14].includes(i),head=[44,24],s=[45,36],h=[45,63],k=[49,81],f=[46,100],e=[49,54],w=[53,70],bench='',cable='',bar=[0,10,11].includes(i)
switch(i){
case 0:case 1:
let b=i===1;head=[17,b?37:61];s=[30,b?44:62];h=[65,65];k=[87,65];f=[92,91];e=a?[32,b?26:40]:[46,b?57:73];w=a?[34,b?8:18]:[46,b?35:49];bench=b?'M10 41L60 73H82M28 52V95M72 73V95':'M7 73H80M22 73V95M70 73V95';break
case 2:head=[55,24];s=[65,37];h=[55,67];k=[73,79];f=[75,98];e=a?[64,20]:[85,40];w=a?[59,6]:[103,34];bench='M55 14V95';break
case 3:e=[48,53];w=a?[57,70]:[66,46];cable='M80 5L'+w.join(' ');break
case 4:e=[40,14];w=a?[57,6]:[25,27];break
case 5:case 13:head=[55,36];s=[66,49];h=[55,76];k=[73,79];f=[74,100];e=a?[88,56]:[78,28];w=a?[89,36]:[87,8];if(i===13){e=a?[74,29]:[87,55];w=a?[70,8]:[88,34]}else cable='M55 0V'+w[1]+'M12 '+w[1]+'H98';bench='M31 83H79M55 83V103';break
case 6:head=[28,31];s=[29,44];h=[30,78];k=[59,73];f=[88,89];e=a?[16,61]:[48,51];w=a?[39,65]:[67,58];bench='M10 86H48M28 86V102';cable='M106 65L'+w.join(' ');break
case 7:head=[86,37];s=[73,44];h=[34,58];k=[42,78];f=[31,100];e=a?[50,36]:[73,65];w=a?[53,57]:[73,85];bench='M79 80H107M92 80V103';break
case 8:case 9:w=a?[60,35]:[56,72];break
case 10:if(a){head=[62,42];s=[54,53];h=[29,80];k=[63,76];f=[51,100]}e=[s[0]-10,s[1]+13];w=[s[0]-3,s[1]-3];break
case 11:if(a){head=[80,50];s=[68,55];h=[31,60];k=[50,77];f=[41,100];e=[68,74];w=[66,92]}break
case 12:if(a){[head,s,h,k].forEach(p=>p[1]-=7);f=[44,93]}e=[62,43];w=[80,38];bench='M85 17V103';break
case 14:head=[55,24];s=[65,36];h=[55,65];k=[65,82];f=[67,101];e=a?[84,36]:[73,55];w=a?[103,32]:[76,76]
}
let mint='#45ebc3',skin='#c4cbd2',leg=(color)=><><polyline points={[h,k,f].join(' ')} stroke={color} strokeWidth="10"/><path d={'M'+f+'l10 '+(i===12&&a?8:0)} stroke={color} strokeWidth="6"/></>, arm=<><polyline points={[s,e,w].join(' ')} stroke="#172028" strokeWidth="11"/><polyline points={[s,e,w].join(' ')} stroke={skin} strokeWidth="7"/><path d={'M'+s+'L'+e} stroke={i===3||i===4||i===8||i===9||i>=13?mint:skin} strokeWidth="9"/>{![3,5,6,12].includes(i)&&<g transform={'translate('+w+')'}><circle r={bar?13:7} fill="#303941" stroke="#99a6b0" strokeWidth="2"/><circle r={bar?4:2} fill={mint}/></g>}</>
return <svg viewBox="0 0 110 112" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={bench} stroke="#717e8c" strokeWidth={i===2?18:5}/><path d={cable} stroke="#95a3af" strokeWidth="3"/><g transform={front?'translate(110 0) scale(-1 1)':'translate(-10 0)'}>{leg('#626e79')}{i===7?<path d="M73 44L91 78" stroke={skin} strokeWidth="7"/>:arm}</g>{leg(i>=10&&i<=12?mint:'#85929e')}<path d={'M'+head+'L'+s} stroke={skin} strokeWidth="8"/><circle cx={head[0]} cy={head[1]} r="9" fill={skin}/><path d={'M'+h+'L'+(front?[55,s[1]]:s)} stroke="#687681" strokeWidth="19"/><path d={'M'+(front?[45,s[1]]:s)+'L'+(front?s:[s[0]*.69+h[0]*.31,s[1]*.69+h[1]*.31])} stroke={i<3||i>=5&&i<=7?mint:'#91a2ae'} strokeWidth="15"/>{arm}</svg>}

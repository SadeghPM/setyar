export const targets=[6,7,8,9]
export const titles={6:'سبک',7:'متوسط',8:'سنگین',9:'خیلی سنگین',10:'حداکثر'}
export const actualLabels={easy:'آسان',normal:'مناسب',hard:'خیلی سخت'}
const fa=n=>n.toLocaleString('fa-IR')
export const targetOf=x=>targets.includes(x.rpe)?x.rpe:7
export const ceiling=cfg=>targets.includes(+cfg.maxRpe)?+cfg.maxRpe:8
export const actualOf=value=>/^rpe(6|7|8|9|10)$/.test(value)?Number(value.slice(3)):null
export const actualText=value=>actualOf(value)?fa(actualOf(value))+' از ۱۰':actualLabels[value]||''
export const describe=n=>fa(n)+' از ۱۰ · '+titles[n]+' · '+(n===10?'بدون تکرار ذخیره':(n===6?'حداقل ':'')+fa(10-n)+' تکرار ذخیره')
export const reserve=n=>(n===6?'حداقل ':'حدود ')+fa(10-n)+' تکرار دیگر'

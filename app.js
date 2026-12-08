const $=id=>document.getElementById(id);
const tabs=['نظرة عامة','الإعلانات','العملاء','مصادر البيانات'];
let tab=0,real={orders:null,ads:null};
try { Object.assign(real,JSON.parse(localStorage.getItem('hoodar_reports_v1')||'{}')); } catch {}
const fmt=n=>Number(n).toLocaleString('ar-SA',{maximumFractionDigits:2}), money=n=>fmt(n)+' ريال', esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateAgo=n=>new Date(Date.now()+3*3600000-n*86400000).toISOString().slice(0,10);
const adNames=['تجربة عميل','هدية لزوجك','الضمان الذهبي'];
const platforms=['ميتا','تيك توك','ميتا'];
const demo={orders:[],ads:[]};
for(let d=0;d<14;d++) adNames.forEach((name,i)=>{
 const date=dateAgo(d),count=[4,2,1][i]+(d%3===0?1:0);
 demo.ads.push({date,platform:platforms[i],ad:name,spend:[117,96,61][i]+d});
 for(let j=0;j<count;j++) demo.orders.push({date,platform:platforms[i],ad:name,order:date+i+j,customer:'عميل '+fmt(1+(d*8+i*4+j)%71),net:173});
});
const fields={ads:['date','platform','ad','spend'],orders:['date','platform','ad','order','customer','net']};
const header={date:'التاريخ',platform:'المنصة',ad:'معرف الإعلان',spend:'الصرف',order:'رقم الطلب',customer:'معرف العميل',net:'صافي المبيعات'};
const table=(titles,rows)=>'<div class="scroll"><table><thead><tr>'+titles.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const box=(title,body)=>'<section><h2>'+title+'</h2>'+body+'</section>';
function download(k){const example=k==='ads'?[dateAgo(0),'ميتا','مثال',40]:[dateAgo(0),'ميتا','مثال','1001','2001',173];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+fields[k].map(x=>header[x]).join(',')+'\r\n'+example.join(',')],{type:'text/csv;charset=utf-8'}));a.download='hoodar-'+k+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
function csv(s){let rows=[],r=[],v='',q=false;s=s.replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q}else if(!q&&c===','){r.push(v.trim());v=''}else if(!q&&c==='\n'){r.push(v.trim());rows.push(r);r=[];v=''}else v+=c}if(q)throw Error('علامات الاقتباس غير مكتملة');r.push(v.trim());rows.push(r);return rows.filter(x=>x.some(Boolean))}
async function upload(k,file){if(!file)return;try{const [cols,...lines]=csv(await file.text()),keys=fields[k],seen=new Set();if(!cols||keys.some(x=>!cols.includes(header[x])))throw Error('استخدم الأعمدة الموجودة في قالب التقرير');const data=lines.map((line,i)=>{const obj=Object.fromEntries(keys.map(x=>[x,line[cols.indexOf(header[x])]||'']));const metric=k==='ads'?'spend':'net',id=JSON.stringify(k==='ads'?[obj.date,obj.platform,obj.ad]:[obj.order]);if(!/^\d{4}-\d{2}-\d{2}$/.test(obj.date)||!Number.isFinite(Date.parse(obj.date))||new Date(obj.date).toISOString().slice(0,10)!==obj.date||!['ميتا','تيك توك',...(k==='orders'?['غير منسوب']:[])].includes(obj.platform)||(!obj.ad&&obj.platform!=='غير منسوب')||!obj[metric]||!Number.isFinite(Number(obj[metric]))||Number(obj[metric])<0||(k==='orders'&&(!obj.order||!obj.customer))||seen.has(id))throw Error('راجع التاريخ أو الأرقام أو التكرار في الصف '+fmt(i+2));seen.add(id);obj[metric]=Number(obj[metric]);return obj});let next={...real,[k]:data};localStorage.setItem('hoodar_reports_v1',JSON.stringify(next));real=next;$('mode').value='real';render();$('msg').textContent='تم استيراد '+fmt(data.length)+' صفًا.'}catch(e){$('msg').textContent='تعذّر الاستيراد. '+e.message}}
function render(){const example=$('mode').value==='demo',data=example?demo:real,p=$('period').value,ch=$('channel').value;
const filter=r=>(p==='all'||r.date>=dateAgo(Number(p)-1)&&r.date<=dateAgo(0))&&(ch==='كل القنوات'||r.platform===ch);
const ads=(data.ads||[]).filter(filter),orders=(data.orders||[]).filter(filter),sum=(a,k)=>a.reduce((t,r)=>t+r[k],0),spend=sum(ads,'spend'),paid=orders.filter(r=>r.platform!=='غير منسوب'),revenue=sum(paid,'net'),customers=new Set(orders.map(r=>r.customer));
$('status').textContent=example?'بيانات توضيحية':data.ads||data.orders?'تقارير مستوردة':'بانتظار البيانات';
$('nav').innerHTML=tabs.map((t,i)=>'<button class="'+(i===tab?'active':'')+'" onclick="tab='+i+';render()">'+t+'</button>').join('');$('msg').textContent='';
let groups=new Map();function grp(r){let key=JSON.stringify([r.platform,r.ad]);if(!groups.has(key))groups.set(key,{name:r.ad,platform:r.platform,spend:0,orders:0,sales:0});return groups.get(key)}ads.forEach(r=>grp(r).spend+=r.spend);paid.forEach(r=>{let g=grp(r);g.orders++;g.sales+=r.net});
const insight=g=>!data.ads||!data.orders?'أكمل استيراد التقريرين':g.orders<5?'اجمع طلبات أكثر قبل اتخاذ قرار':!g.spend?'راجع مطابقة معرف الإعلان':g.spend/g.orders<=40?'اختبر زيادة تدريجية للميزانية':'اختبر نسخة جديدة وراجع صفحة المنتج';
const campaigns=[...groups.values()].sort((a,b)=>b.spend-a.spend);
const dash='—', ratio=data.ads&&data.orders&&spend?fmt(revenue/spend)+' مرة':dash;
let out='';if(tab===3){out=box('مصادر البيانات','<p>الربط المباشر بسلة وميتا وتيك توك ينتظر تفويض قراءة مستقل لهذه اللوحة. يمكنك الآن استيراد تقريرين بصيغة ملفات القيم المفصولة بفواصل. تُحفظ البيانات في هذا المتصفح فقط.</p>')+['orders','ads'].map(k=>box(k==='ads'?'صرف ميتا وتيك توك':'طلبات سلة','<p>'+(k==='ads'?'صف لكل يوم ومنصة ومعرف إعلان. اجمع القناتين في ملف واحد.':'صف لكل طلب مدفوع مع صافي قيمته بعد الاسترجاع. استخدم معرف العميل فقط، وضع «غير منسوب» للطلبات مجهولة المصدر.')+'</p><p>استخدم التاريخ بصيغة سنة-شهر-يوم، والمبالغ بالريال. استبدل صف المثال ببياناتك. الاستيراد يستبدل كامل التقرير السابق من هذا النوع.</p><button onclick="download(\''+k+'\')">تنزيل القالب</button> <label class="upload">استيراد الملف <input type=file accept=".csv" onchange="upload(\''+k+'\',this.files[0])"></label><p>'+ (real[k]?fmt(real[k].length)+' صفًا مستوردًا':'بانتظار الملف')+'</p>')).join('');
}else if(!example&&!data.ads&&!data.orders){out=box('أرقام متجرك تظهر هنا بعد إضافة التقارير','<p>استورد طلبات سلة وصرف ميتا وتيك توك، أو استعرض شكل التقرير بأرقام توضيحية.</p><button class="active" onclick="tab=3;render()">إضافة التقارير</button> <button onclick="document.getElementById(\'mode\').value=\'demo\';render()">عرض مثال توضيحي</button>');}else if(tab===0){
const metrics=[['المبيعات المنسوبة للإعلانات',data.orders?money(revenue):dash],['الإنفاق الإعلاني',data.ads?money(spend):dash],['العملاء المشترون',data.orders?fmt(customers.size):dash],['الطلبات المدفوعة',data.orders?fmt(orders.length):dash],['العائد على الإنفاق',ratio],['تكلفة الطلب المنسوب',data.ads&&paid.length?money(spend/paid.length):dash]];
out='<div class="cards">'+metrics.map(([l,v])=>'<article>'+l+'<strong>'+v+'</strong></article>').join('')+'</div>'+box('المبيعات حسب القناة',['ميتا','تيك توك','غير منسوب'].filter(s=>ch==='كل القنوات'||ch===s).map(s=>{const v=sum(orders.filter(r=>r.platform===s),'net');return '<div class="row"><b>'+s+'</b><span>'+(data.orders?money(v):dash)+'</span></div><div class="bar"><i style="width:'+100*v/(sum(orders,'net')||1)+'%"></i></div>'}).join(''))+box('متابعة هدف تكلفة الطلب','<p>هدف هودار ٤٠ ريالًا أو أقل لكل طلب منسوب للإعلانات.</p>'+ (campaigns.length?table(['الإعلان','الإجراء المقترح'],campaigns.slice(0,3).map(g=>[g.name,insight(g)])):'لا توجد إعلانات في الفترة المختارة.'));
}else if(tab===1){out=box('تفاصيل أداء الإعلانات',campaigns.length?table(['الإعلان','المنصة','الصرف','الطلبات','المبيعات','تكلفة الطلب','العائد لكل ريال','الإجراء المقترح'],campaigns.map(g=>[g.name,g.platform,data.ads?money(g.spend):dash,data.orders?fmt(g.orders):dash,data.orders?money(g.sales):dash,data.ads&&g.orders?money(g.spend/g.orders):dash,data.orders&&g.spend?fmt(g.sales/g.spend):dash,insight(g)])):'لا توجد إعلانات ضمن الاختيار.');}else{let clients=new Map();orders.forEach(r=>{let c=clients.get(r.customer)||{count:0,total:0,last:''};c.count++;c.total+=r.net;if(r.date>c.last)c.last=r.date;clients.set(r.customer,c)});out=box('سجل العملاء خلال الفترة',clients.size?table(['معرف العميل','عدد الطلبات','صافي المشتريات','آخر طلب خلال الفترة'],[...clients.entries()].sort((a,b)=>b[1].total-a[1].total).map(([id,c])=>[id,fmt(c.count),money(c.total),c.last])):'لا توجد طلبات ضمن الاختيار.')}
$('view').innerHTML=out;}
['mode','period','channel'].forEach(id=>$(id).onchange=render);render();

const reportButton=document.createElement('button');
reportButton.textContent='تقرير اليوم الأول';
const dailyPanel=document.createElement('section');
dailyPanel.id='campaignSnapshot';
document.querySelector('main').insertBefore(reportButton,$('nav'));
reportButton.after(dailyPanel);
const reportKey='hoodar_first_day_v1';
let reports={};
try{reports=JSON.parse(localStorage.getItem(reportKey)||'{}')}catch{}
const names={meta:'ميتا',tiktok:'تيك توك'};
const reportMetrics=[
 ['spend','الإنفاق بالريال'],['reach','الوصول'],['impressions','مرات الظهور'],['clicks','نقرات الرابط'],['rate','نسبة النقر (%)'],['clickCost','تكلفة النقرة بالريال'],['views','مشاهدات صفحة الوصول'],['purchases','عمليات الشراء المنسوبة'],['conversions','عمليات التحويل'],['cost','تكلفة النتيجة بالريال'],['return','العائد لكل ريال إعلاني']
];
function showSnapshot(){
 const active=Object.keys(names).filter(id=>reports[id]);
 dailyPanel.innerHTML='<h2>نتائج اليوم الأول للحملة</h2><p>مصدر الأرقام تقارير منصات الإعلان. طلبات سلة المدفوعة وعدد المشترين والإضافات للسلة بانتظار تقرير المتجر.</p>'+
 (active.length?table(['المؤشر',...active.map(id=>names[id])],reportMetrics.map(([key,label])=>[label,...active.map(id=>reports[id][key]==null?'—':fmt(reports[id][key]))])):'<p>أضف أرقام الحملة لعرض المقارنة.</p>')+
 '<p><small>تكلفة ميتا معروضة بالتقريب. تحويلات تيك توك تحتاج تأكيد نوع الحدث. تُحفظ التقارير في هذا المتصفح.</small></p><details><summary>إدخال أرقام المنصات</summary><form id="snapshotForm"><label>المنصة <select name="platform"><option value="meta">ميتا</option><option value="tiktok">تيك توك</option></select></label><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0">'+reportMetrics.map(([k,l])=>'<label>'+l+'<input style="display:block;width:100%;padding:6px" type="number" min="0" step="any" name="'+k+'"></label>').join('')+'</div><button>حفظ التقرير</button></form></details>';
 const form=$('snapshotForm');
 function populate(){const row=reports[form.elements.platform.value]||{};reportMetrics.forEach(([k])=>form.elements[k].value=row[k]??'')}
 form.elements.platform.onchange=populate;populate();
 form.onsubmit=e=>{e.preventDefault();const id=form.elements.platform.value,row={};reportMetrics.forEach(([k])=>{const value=form.elements[k].value;if(value!=='')row[k]=Number(value)});if(!Object.keys(row).length)return;const next={...reports,[id]:row};try{localStorage.setItem(reportKey,JSON.stringify(next))}catch{alert('تعذّر حفظ التقرير في المتصفح');return}reports=next;showSnapshot()};
}
dailyPanel.hidden=!Object.keys(reports).length;
reportButton.onclick=()=>{dailyPanel.hidden=!dailyPanel.hidden;if(!dailyPanel.hidden)dailyPanel.scrollIntoView({block:'start'})};
document.querySelector('.brand')?.addEventListener('click',()=>dailyPanel.hidden=true);
showSnapshot();

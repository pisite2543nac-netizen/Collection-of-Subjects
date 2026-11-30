// ===== สอบกลางภาค/ปลายภาค: ปรนัย 5 ตัวเลือก 60 ข้อ เต็ม 20 คะแนน =====
const EXN={mid:'สอบกลางภาค',final:'สอบปลายภาค'},TH5=['ก','ข','ค','ง','จ'];
let EX=null;
const exOpen=c=>!!(c&&c.is_open&&(!c.start_at||Date.now()>=new Date(c.start_at))&&(!c.end_at||Date.now()<=new Date(c.end_at)));
const hashS=s=>{let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const prng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};
const shufA=(arr,r)=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function examLayout(seed,B){const r=prng(hashS(seed)),order=shufA(B.map((_,i)=>i),r),opts={};order.forEach(qi=>{opts[qi]=shufA([0,1,2,3,4],r)});return{order,opts}}
function examCards(){
 const B=CUR.bank;
 return`<div class=grid>${['mid','final'].map(k=>{
  if(!B||!B[k])return`<div class=card style="border:1px solid #475569"><b>📝 ${EXN[k]}</b> <span class=tag>ยังไม่มีคลังข้อสอบ</span></div>`;
  const c=EXI.find(x=>x.kind===k)||{},r=EXR.find(x=>x.kind===k),done=r&&r.submitted_at,mins=c.minutes||75;
  const left=r&&!done?new Date(r.started_at).getTime()+mins*60000-Date.now():0,can=!done&&(exOpen(c)||(r&&left>0));
  const st=done?'<span class="tag ok">ส่งข้อสอบแล้ว</span>':can?'<span class="tag late">เปิดสอบ</span>':'<span class="tag">ยังไม่เปิด</span>';
  return`<div class=card style="border:1px solid #fbbf24"><b>📝 ${EXN[k]}</b> ${st}<br><small>ปรนัย 5 ตัวเลือก ${B[k].length} ข้อ · คะแนนเต็ม 20 · ${mins} นาที · ส่งอัตโนมัติเมื่อหมดเวลา</small><br><button ${can?'':'disabled'} onclick="examMain('${k}')">${r&&!done?'กลับเข้าทำต่อ':'เริ่มสอบ'}</button></div>`}).join('')}</div>`}
function examMain(kind){fs();examStart(kind)}
async function examStart(kind){
 if(EX&&!EX.done)examCleanup();
 await loadCur();
 const c=EXI.find(x=>x.kind===kind),mins=(c&&c.minutes)||75;let r=EXR.find(x=>x.kind===kind);
 if(r&&r.submitted_at)return alert('คุณส่งข้อสอบนี้ไปแล้ว');
 if(!r){
  if(!exOpen(c))return alert('ยังไม่ถึงเวลาสอบหรือสอบปิดแล้ว');
  if(!confirm(`เริ่ม${EXN[kind]}?\n• ${CUR.bank[kind].length} ข้อ เวลา ${mins} นาที เริ่มนับทันที\n• ห้ามคัดลอก/พิมพ์ ระบบบันทึกการสลับแท็บและการออกจากเต็มจอ\n• จะไม่แสดงคะแนนและเฉลยหลังส่ง`))return;
  const{data,error}=await sb.from('lms_exam_results').insert({course_code:CUR.code,student_id:me.id,kind}).select('id,kind,started_at,answers,tab_switches,fs_exits,submitted_at').single();
  if(error)return alert('เริ่มสอบไม่สำเร็จ: '+error.message);r=data;EXR.push(r)}
 const B=CUR.bank[kind],L=examLayout(me.id+'|'+CUR.code+'|'+kind,B),end=new Date(r.started_at).getTime()+mins*60000;
 EX={kind,code:CUR.code,B,L,end,ans:Object.assign({},r.answers||{}),sw:r.tab_switches||0,fx:r.fs_exits||0,done:false,dirty:false,lastSw:0,sid:me.id};
 inExam=true;document.body.classList.add('noprint');
 EX.onVis=()=>{if(document.hidden)bump('sw')};EX.onBlur=()=>bump('sw');EX.onFs=()=>{if(!document.fullscreenElement)bump('fx')};
 document.addEventListener('visibilitychange',EX.onVis);window.addEventListener('blur',EX.onBlur);document.addEventListener('fullscreenchange',EX.onFs);
 EX.t=setInterval(tick,1000);EX.sv=setInterval(saveProg,10000);
 drawExam();if(end<=Date.now())examFinish(true)}
function drawExam(){
 app.innerHTML=`<div class=exhead><b>${EXN[EX.kind]}</b> <span id=tm class=tag>--:--</span> <span id=cnt class=tag></span> <span id=wn style="color:#fbbf24;font-size:.85em"></span> <button onclick="examSubmitAsk()" style="margin-left:auto">ส่งข้อสอบ</button></div>
 ${EX.L.order.map((qi,n)=>`<div class=q><b>${n+1}.</b> ${esc(EX.B[qi].q)}<div class=opts>${EX.L.opts[qi].map((oi,k)=>`<label class="opt ${EX.ans[qi]===oi?'sel':''}" id="o${qi}_${oi}"><input type=radio name="q${qi}" ${EX.ans[qi]===oi?'checked':''} onchange="pick(${qi},${oi})"><span class=ol>${TH5[k]}</span><span class=ot>${esc(EX.B[qi].o[oi])}</span></label>`).join('')}</div></div>`).join('')}
 <div class=card><button onclick="examSubmitAsk()">ส่งข้อสอบ</button></div>`;cnt();tick()}
const cnt=()=>{const e=document.getElementById('cnt');if(e&&EX)e.textContent='ตอบแล้ว '+Object.keys(EX.ans).length+'/'+EX.B.length};
function pick(qi,oi){if(!EX||EX.done)return;const old=EX.ans[qi];if(old!=null)document.getElementById('o'+qi+'_'+old)?.classList.remove('sel');EX.ans[qi]=oi;document.getElementById('o'+qi+'_'+oi)?.classList.add('sel');EX.dirty=true;cnt()}
function bump(k){
 if(!EX||EX.done)return;const now=Date.now();
 if(k==='sw'){if(now-EX.lastSw<1500)return;EX.lastSw=now;EX.sw++}else EX.fx++;
 EX.dirty=true;const w=document.getElementById('wn');
 if(w){w.textContent='⚠ ระบบบันทึกการ'+(k==='sw'?'สลับหน้าต่าง/แท็บ':'ออกจากเต็มจอ')+'แล้ว';setTimeout(()=>{if(w)w.textContent=''},5000)}}
function tick(){
 if(!EX||EX.done)return;const ms=EX.end-Date.now(),el=document.getElementById('tm');
 if(el){const s=Math.max(0,Math.ceil(ms/1000));el.textContent='เหลือ '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');el.className='tag'+(ms<=300000?' late':'')}
 if(ms<=0)examFinish(true)}
async function saveProg(){if(!EX||EX.done||!EX.dirty)return;EX.dirty=false;await sb.from('lms_exam_results').update({answers:EX.ans,tab_switches:EX.sw,fs_exits:EX.fx}).eq('course_code',EX.code).eq('student_id',EX.sid).eq('kind',EX.kind)}
function examSubmitAsk(){const left=EX.B.length-Object.keys(EX.ans).length;if(confirm(left?`ยังไม่ได้ตอบ ${left} ข้อ ต้องการส่งข้อสอบเลยหรือไม่`:'ยืนยันการส่งข้อสอบ? (ส่งแล้วแก้ไขไม่ได้)'))examFinish(false)}
function examCleanup(){if(!EX)return;clearInterval(EX.t);clearInterval(EX.sv);document.removeEventListener('visibilitychange',EX.onVis);window.removeEventListener('blur',EX.onBlur);document.removeEventListener('fullscreenchange',EX.onFs);document.body.classList.remove('noprint')}
async function examFinish(auto){
 if(!EX||EX.done)return;EX.done=true;examCleanup();
 await sb.from('lms_exam_results').update({tab_switches:EX.sw,fs_exits:EX.fx}).eq('course_code',EX.code).eq('student_id',EX.sid).eq('kind',EX.kind);
 const{error}=await sb.rpc('lms_submit_exam',{p_student:EX.sid,p_course:EX.code,p_kind:EX.kind,p_answers:EX.ans,p_auto:!!auto});
 if(error){EX.done=false;app.innerHTML=`<div class=card style="margin-top:12vh"><h3>ส่งข้อสอบไม่สำเร็จ</h3><p>${esc(error.message)}</p><p>คำตอบของคุณยังอยู่ในเครื่อง กดปุ่มเพื่อลองส่งอีกครั้ง</p><button onclick="examFinish(${!!auto})">ลองส่งอีกครั้ง</button></div>`;return}
 const k=EX.kind;EX=null;inExam=false;
 app.innerHTML=hdr()+`<div class=card style="max-width:520px;margin:10vh auto;text-align:center"><h2>✅ ส่ง${EXN[k]}เรียบร้อยแล้ว</h2><p>${auto?'ระบบส่งข้อสอบให้อัตโนมัติเมื่อหมดเวลา<br>':''}ผลการสอบจะประกาศโดยครูผู้สอน</p><button onclick="back2course()">กลับหน้ารายวิชา</button></div>`}

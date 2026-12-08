// ===== แกนระบบ: เชื่อมต่อ ล็อกอิน เต็มจอ ป้องกันคัดลอก =====
const C=window.CFG,sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);
const app=document.getElementById('app'),ov=document.getElementById('ov');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>new Date(d).toLocaleString('th-TH');
const FLOW_COURSES=['31900-0002'];let FLOWS=[];
let me=null,ADM='',COURSES={},CUR=null,inExam=false,leaveT=null;
const fs=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
const hideOv=()=>{ov.style.display='none'};
const showOv=m=>{ov.innerHTML=`<div class=box><p>${m}</p><button onclick="fs();hideOv()">กลับเข้าโหมดเต็มจอ</button></div>`;ov.style.display='flex'};
const saveSes=()=>sessionStorage.setItem('lms',JSON.stringify({me,ADM}));
function loadCourse(code){return new Promise(r=>{if(COURSES[code])return r(COURSES[code]);const s=document.createElement('script');s.src=code+'.js?v='+C.VER;s.onload=()=>r(COURSES[code]||null);s.onerror=()=>r(null);document.head.appendChild(s)})}
async function all(mk){let out=[],i=0;for(;;){const{data,error}=await mk().range(i,i+999);if(error||!data)break;out=out.concat(data);if(data.length<1000)break;i+=1000}return out}
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hdr=back=>`<header class=noprint><div>${back?`<button class=g onclick="${back}">← กลับ</button> `:''}<b>${esc(me.name)}</b> ${me.admin?'<span class=tag>ผู้ดูแลระบบ</span>':`<span class=tag>${esc(me.id)}</span> <span class=tag>${esc(me.group_name||'')}</span>`}</div><button class=g onclick="logout()">ออกจากระบบ</button></header>`;
function guard(){
 if(guard.on)return;guard.on=true;
 document.addEventListener('fullscreenchange',()=>{
  if(!me||me.admin)return;
  if(document.fullscreenElement){clearTimeout(leaveT);hideOv();return}
  showOv(`คุณออกจากโหมดเต็มจอ กรุณากลับภายใน ${C.LEAVE_SEC} วินาที`);leaveT=setTimeout(violation,C.LEAVE_SEC*1000)});
 const blk=e=>{if(me&&!me.admin)e.preventDefault()};
 ['copy','cut','paste','contextmenu','dragstart'].forEach(ev=>document.addEventListener(ev,blk));
 document.addEventListener('keydown',e=>{if(me&&!me.admin&&((e.ctrlKey||e.metaKey)&&'cvxaups'.includes(e.key.toLowerCase())||e.key==='PrintScreen'||e.key==='F12'||(e.key==='Insert'&&(e.shiftKey||e.ctrlKey))))e.preventDefault()});
 dragGuard();wsGuard();
}
async function violation(){
 const n=(me.violations||0)+1;let until=null,m;
 if(n===1)m='⚠️ แจ้งเตือน: คุณออกจากโหมดเต็มจอเกิน '+C.LEAVE_SEC+' วินาที';
 else if(n===2)m='🚨 คำเตือน: หากออกจากเต็มจออีกครั้ง คุณจะถูกระงับการทำใบงาน '+C.SUSPEND_HOURS+' ชั่วโมง';
 else{until=new Date(Date.now()+C.SUSPEND_HOURS*36e5).toISOString();m='⛔ คุณถูกระงับการทำใบงาน '+C.SUSPEND_HOURS+' ชั่วโมง'}
 me.violations=n;if(until)me.suspended_until=until;saveSes();
 await sb.rpc('lms_violation',{p_student:me.id,p_count:n,p_until:until});
 showOv(m);if(n>=3&&!inExam)home()}
function loginPage(){
 app.innerHTML=`<div class=card style="max-width:400px;margin:10vh auto"><h2>ระบบเรียนออนไลน์</h2><p>แผนกวิชาคอมพิวเตอร์ วิทยาลัยเทคนิคนางรอง</p>
 <input id=u placeholder="รหัสนักศึกษา / ชื่อผู้ใช้ผู้ดูแล" autocomplete=off><input id=p type=password placeholder="รหัสผ่าน" onkeydown="if(event.key==='Enter')doLogin()">
 <button onclick="doLogin()" style="width:100%">เข้าสู่ระบบ</button><p id=err style="color:#f87171"></p></div>`}
async function doLogin(){
 fs();const u=document.getElementById('u').value.trim(),p=document.getElementById('p').value,er=document.getElementById('err');
 er.textContent='กำลังตรวจสอบ...';
 const{data:r}=await sb.rpc('lms_login',{p_id:u,p_pass:p});
 if(r){me=r;ADM=''}
 else{const{data:ok}=await sb.rpc('lms_admin_login',{p_user:u,p_pass:p});
  if(!ok){document.exitFullscreen?.().catch(()=>{});er.textContent='รหัสผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';return}
  me={admin:true,name:'ผู้ดูแลระบบ',id:u};ADM=p}
 saveSes();guard();me.admin?admin():home()}
function logout(){sessionStorage.clear();me=null;ADM='';document.exitFullscreen?.().catch(()=>{});loginPage()}

// ===== กันลาก-วาง / วางข้อความ (นักศึกษา ทุกหน้า รวมช่องกรอกใบงาน) =====
function dragGuard(){
 const st=()=>me&&!me.admin;
 ['drop','dragover','dragenter','dragleave','dragend'].forEach(ev=>document.addEventListener(ev,e=>{if(st()){e.preventDefault();e.stopPropagation()}},true));
 document.addEventListener('beforeinput',e=>{
  if(!st())return;const t=e.inputType||'';
  if(/^insertFrom(Paste|PasteAsQuotation|Drop|Yank)$/.test(t)||t==='deleteByDrag'||t==='insertFromDrop'){e.preventDefault();return}
  // ข้อความยาวถูกแทรกครั้งเดียว (เช่น วางจากคีย์บอร์ดมือถือ/คลิปบอร์ด) พิมพ์ปกติไม่เกินคำเดียว
  if((t==='insertText'||t==='insertReplacementText')&&typeof e.data==='string'&&e.data.length>40)e.preventDefault()},true);
 document.addEventListener('drop',e=>{if(st())e.preventDefault()},true);
}
// ===== กันเปิดหน้าจอซ้อน/แบ่งหน้าจอ ระหว่างทำใบงาน =====
// ทำงานเมื่อหน้าจอมีช่องตอบใบงาน (.ans) เท่านั้น: เสียโฟกัส/ซ่อนหน้า/หน้าต่างถูกย่อ(แบ่งจอ) -> ปิดบังเนื้อหาทันที
// ถ้าไม่กลับมาภายใน LEAVE_SEC วินาที นับเป็นการละเมิดเท่ากับการออกเต็มจอ (เตือน/เตือน/ระงับ)
let wsLost=false,wsT=null,wsDeb=null,wsViol=false;
function wsActive(){return !!(me&&!me.admin&&!inExam&&(document.querySelector('.ans')||document.getElementById('flowframe')))}
function wsBad(){
 if(document.hidden||!document.hasFocus())return true;
 if(document.fullscreenElement){ // ในโหมดเต็มจอ หน้าต่างต้องกินพื้นที่จอเกือบทั้งหมด ถ้าเล็กลง = แบ่งจอ/หน้าต่างลอย
  const sw=screen.width,sh=screen.height;
  if(window.innerWidth<sw*0.97||window.innerHeight<sh*0.9)return true}
 return false}
function wsShow(){
 ov.style.background='#000';
 ov.innerHTML=`<div class=box><p>🚫 ตรวจพบการเปิดหน้าจอซ้อน/แบ่งหน้าจอ/สลับหน้าต่าง<br>เนื้อหาใบงานถูกซ่อนไว้ กรุณาปิดหน้าต่างอื่น แล้วกลับมาที่หน้านี้ภายใน ${C.LEAVE_SEC} วินาที</p><button onclick="fs();wsCheck()">กลับมาทำใบงานเต็มจอ</button></div>`;
 ov.style.display='flex'}
function wsClear(){
 wsLost=false;wsViol=false;clearTimeout(wsT);clearTimeout(wsDeb);wsT=null;wsDeb=null;
 ov.style.background='';if(document.fullscreenElement)hideOv()}
function wsCheck(){
 if(!wsActive()){if(wsLost){wsLost=false;wsViol=false;clearTimeout(wsT);clearTimeout(wsDeb);wsDeb=null;ov.style.background=''}return}
 if(wsBad()){
  if(wsLost){if(ov.style.display!=='flex')wsShow();return}
  if(wsDeb)return;
  wsDeb=setTimeout(()=>{wsDeb=null;
   if(!wsActive()||!wsBad())return;
   wsLost=true;wsShow();
   wsT=setTimeout(async()=>{if(wsLost&&wsActive()&&!wsViol){wsViol=true;await violation();ov.style.background='#000'}},C.LEAVE_SEC*1000)},700)
 }else{clearTimeout(wsDeb);wsDeb=null;if(wsLost)wsClear()}}
function wsGuard(){
 if(wsGuard.on)return;wsGuard.on=true;
 ['blur','focus','resize','pageshow'].forEach(ev=>window.addEventListener(ev,wsCheck));
 document.addEventListener('visibilitychange',wsCheck);
 setInterval(wsCheck,1000)}

// ===== รับผลจากห้องฝึกผังงาน (Flowchart Lab ที่ฝังในหน้าวิชา) แล้วบันทึกลงฐานข้อมูล =====
window.addEventListener('message',async e=>{
 const d=e.data;
 if(e.origin!==location.origin||!d||d.type!=='flowlab:result'||!me||me.admin||!CUR||!FLOW_COURSES.includes(CUR.code))return;
 const u=Math.trunc(+d.unit);if(!(u>=1&&u<=10))return;
 const ex=FLOWS.find(x=>x.flow_unit===u)||{score:0,passed:false,attempts:0,seen_solution:false,time_sec:0};
 const row={course_code:CUR.code,student_id:me.id,flow_unit:u,
  score:Math.max(+ex.score||0,Math.min(100,Math.max(0,+d.score||0))),
  passed:!!ex.passed||!!d.passed,
  attempts:Math.max(ex.attempts|0,Math.max(0,d.attempts|0)),
  seen_solution:!!ex.seen_solution||!!d.seen,
  time_sec:Math.max(ex.time_sec|0,Math.max(0,d.timeSec|0)),
  updated_at:new Date().toISOString()};
 if(ex.flow_unit&&row.score===+ex.score&&row.passed===!!ex.passed&&row.attempts===(ex.attempts|0)&&row.seen_solution===!!ex.seen_solution&&row.time_sec===(ex.time_sec|0))return;
 const{error}=await sb.from('lms_flow').upsert(row,{onConflict:'course_code,student_id,flow_unit'});
 if(!error){const i=FLOWS.findIndex(x=>x.flow_unit===u);if(i>=0)FLOWS[i]=row;else FLOWS.push(row)}
});

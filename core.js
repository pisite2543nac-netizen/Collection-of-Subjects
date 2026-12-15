// ===== แกนระบบ: เชื่อมต่อ ล็อกอิน เต็มจอ ป้องกันคัดลอก =====
const C=window.CFG,sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);
const app=document.getElementById('app'),ov=document.getElementById('ov');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>new Date(d).toLocaleString('th-TH');
let me=null,ADM='',COURSES={},CUR=null,inExam=false,leaveT=null;
const fs=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
const hideOv=()=>{ov.style.display='none'};
const showOv=m=>{ov.innerHTML=`<div class=box><p>${m}</p><button onclick="fs();hideOv()">กลับเข้าโหมดเต็มจอ</button></div>`;ov.style.display='flex'};
const saveSes=()=>sessionStorage.setItem('lms',JSON.stringify({me,ADM}));
function loadCourse(code){return new Promise(r=>{if(COURSES[code])return r(COURSES[code]);const s=document.createElement('script');s.src=(C.COURSE_DIR||'courses/')+code+'.js?v='+C.VER;s.onload=()=>r(COURSES[code]||null);s.onerror=()=>r(null);document.head.appendChild(s)})}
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
 document.addEventListener('keydown',e=>{if(me&&!me.admin&&((e.ctrlKey||e.metaKey)&&'cvxaups'.includes(e.key.toLowerCase())||e.key==='PrintScreen'||e.key==='F12'))e.preventDefault()});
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

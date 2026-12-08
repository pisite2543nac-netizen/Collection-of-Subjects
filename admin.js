// ===== ผู้ดูแลระบบ: จัดการทุกวิชา ทุกกลุ่ม =====
let A={tab:'dash',course:'',group:'',sg:'',groups:[],gc:[],courses:[],st:[],enr:[],subs:[],ust:[],flow:[],cfg:[],res:[],beh:[],codes:{},q:'',unit:1,gf:'all',from:'dash'};
const EXNA={mid:'สอบกลางภาค',final:'สอบปลายภาค'},f2=x=>(Math.round(x*100)/100).toFixed(2);
const COURSE=()=>COURSES[A.course],nU=()=>COURSE()?COURSE().units.length:0,cInfo=()=>A.courses.find(x=>x.code===A.course)||{};
const gids=()=>A.gc.filter(x=>x.course_code===A.course).map(x=>x.group_id);
const gname=id=>(A.groups.find(g=>g.id===id)||{}).name||'-';
const cohort=()=>A.st.filter(s=>gids().includes(s.group_id)&&(!A.group||String(s.group_id)===String(A.group)));
const sf=(id,n,k)=>A.subs.find(x=>x.student_id===id&&x.unit===n&&x.kind===k);
const nm=id=>A.st.find(s=>s.id===id)||{name:id,group_id:null};
const isSus=s=>s.suspended_until&&new Date(s.suspended_until)>new Date();
const enrolled=id=>A.enr.some(e=>e.student_id===id&&e.course_code===A.course);
const resOf=(id,k)=>A.res.find(x=>x.student_id===id&&x.kind===k);
const units=()=>Array.from({length:nU()},(_,i)=>i+1);
async function loadAdm(){
 const[g,gc,c,s,en,cd]=await Promise.all([sb.from('lms_groups').select('*').order('name'),sb.from('lms_group_courses').select('*'),sb.from('lms_courses').select('*').order('code'),sb.from('lms_students').select('*').order('id'),sb.from('lms_enrollments').select('*'),sb.rpc('lms_get_codes',{p_admin:ADM})]);
 A.groups=g.data||[];A.gc=gc.data||[];A.courses=c.data||[];A.st=s.data||[];A.enr=en.data||[];A.codes=cd.data||{};
 if(!A.courses.find(x=>x.code===A.course))A.course=A.courses[0]?A.courses[0].code:'';
 if(A.course){const k=A.course;
  A.subs=await all(()=>sb.from('lms_submissions').select('*').eq('course_code',k).order('id'));
   A.flow=FLOW_COURSES.includes(k)?await all(()=>sb.from('lms_flow').select('*').eq('course_code',k).order('student_id')):[];
  const[u,cf,r,b]=await Promise.all([sb.from('lms_unit_state').select('*').eq('course_code',k),sb.from('lms_exam_cfg').select('*').eq('course_code',k),sb.from('lms_exam_results').select('*').eq('course_code',k),sb.from('lms_behavior').select('*').eq('course_code',k)]);
  A.ust=u.data||[];A.cfg=cf.data||[];A.res=r.data||[];A.beh=b.data||[];await loadCourse(k)}}
async function admin(tab){if(tab)A.tab=tab;await loadAdm();drawAdmin()}
const TABS=[['dash','📊 แดชบอร์ด'],['table','📋 ตารางรวม'],['grade','✍️ ตรวจใบงาน'],['flow','🧩 ผังงาน'],['unlock','🔓 ปลดล็อกหน่วย'],['exams','📝 สอบกลาง/ปลายภาค'],['total','🧮 คะแนนรวม'],['knowl','📄 ใบความรู้ A4'],['print','🖨️ พิมพ์คะแนน'],['students','👥 นักศึกษา'],['setup','⚙️ กลุ่มเรียน/รายวิชา']];
const nav=()=>`<div class="noprint tabs">${TABS.map(([k,l])=>`<button class="${A.tab===k?'':'g'}" onclick="admin('${k}')">${l}</button>`).join(' ')}</div>`;
function bar(){
 const cs=A.courses.map(c=>`<option value="${c.code}" ${c.code===A.course?'selected':''}>${c.code} ${esc(c.name_th)}</option>`).join('');
 const gs=A.groups.filter(g=>gids().includes(g.id)).map(g=>`<option value=${g.id} ${String(g.id)===String(A.group)?'selected':''}>${esc(g.name)}</option>`).join('');
 return`<div class="noprint card"><b>วิชา</b> <select onchange="A.course=this.value;A.group='';A.unit=1;admin()">${cs}</select> <b>กลุ่มเรียน</b> <select onchange="A.group=this.value;drawAdmin()"><option value="">ทุกกลุ่มที่เรียนวิชานี้</option>${gs}</select> ${COURSE()?`<small>${nU()} หน่วย${COURSE().partial?' (เนื้อหายังไม่ครบ)':''}</small>`:'<small style="color:#fbbf24">วิชานี้ยังไม่มีเนื้อหาในระบบ</small>'}</div>`}
function drawAdmin(){app.innerHTML=hdr()+nav()+bar()+({dash,table:tbl,grade:gradeList,flow:flowTab,unlock,exams:examsTab,total:totalTab,knowl,print:printPage,students:studentsTab,setup:setupTab}[A.tab]||dash)()}
function goBack(){A.from&&A.from.startsWith('stu:')?studentView(A.from.slice(4)):admin(A.from||'dash')}
// ---------- แดชบอร์ด ----------
function dash(){
 const co=cohort(),ids=new Set(co.map(s=>s.id)),S=A.subs.filter(x=>ids.has(x.student_id)),w=S.filter(x=>x.kind==='work'),e=S.filter(x=>x.kind==='exam');
 const pend=w.filter(x=>x.score==null).length,late=w.filter(x=>x.late),R=k=>A.res.filter(x=>ids.has(x.student_id)&&x.kind===k&&x.submitted_at).length;
 const card=(t,v,c='')=>`<div class="card stat ${c}"><small>${t}</small><div class=big>${v}</div></div>`;
 const sus=co.filter(isSus),vio=co.filter(s=>s.violations>0),rec=[...S].filter(x=>x.kind!=='read').sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at)).slice(0,8);
 return`<div class=grid4>${card('นักศึกษา',co.length)}${card('เข้าเรียนแล้ว',co.filter(s=>enrolled(s.id)).length)}${card('ส่งใบงานแล้ว',w.length)}${card('รอตรวจใบงาน',pend,pend?'warn':'')}${card('ส่งช้า',late.length,late.length?'bad':'')}${card('ทำสอบท้ายหน่วย',e.length)}${card('ส่งสอบกลางภาค',R('mid'))}${card('ส่งสอบปลายภาค',R('final'))}${card('ถูกระงับ',sus.length,sus.length?'bad':'')}</div>
 ${late.length?`<div class=card><b>ใบงานที่ส่งช้าและเหตุผล</b><div class=sc><table class=full><tr><th>ชื่อ<th>หน่วย<th>เหตุผลที่แจ้ง</tr>${late.sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at)).slice(0,20).map(x=>`<tr class=hv><td>${esc(nm(x.student_id).name)}<td>หน่วย ${x.unit}<td style="white-space:normal">${esc(x.late_reason||'(ไม่ได้ระบุ)')}</tr>`).join('')}</table></div></div>`:''}
 <div class=card><b>ส่งงานล่าสุด</b><div class=sc><table class=full>${rec.map(x=>`<tr><td>${esc(nm(x.student_id).name)}<td>หน่วย ${x.unit}<td>${x.kind==='work'?'ใบงาน':'สอบ '+x.score+'/'+x.total}${x.late?' <span class="tag late">ช้า</span>':''}<td>${fmt(x.submitted_at)}</tr>`).join('')||'<tr><td>ยังไม่มีการส่งงาน</tr>'}</table></div></div>
 ${vio.length?`<div class=card><b>ผู้ที่ออกจากเต็มจอ</b><div class=sc><table class=full>${vio.map(s=>`<tr><td>${esc(s.name)}<td>${s.violations} ครั้ง<td>${isSus(s)?'ระงับถึง '+fmt(s.suspended_until):'-'}<td><button class=r onclick="clrStu('${s.id}')">ล้างระงับ</button></tr>`).join('')}</table></div></div>`:''}`}
// ---------- ตารางรวม / รายคน ----------
function tbl(){
 const q=A.q.toLowerCase(),ss=cohort().filter(s=>!q||s.name.toLowerCase().includes(q)||s.id.includes(q));
 const cell=(id,n)=>{const w=sf(id,n,'work'),e=sf(id,n,'exam');return`<td>${!w?'–':(w.score!=null?w.score:'รอ')+(w.late?'<b class=lt>*</b>':'')} / ${e?e.score:'–'}`};
 return`<div class="card noprint"><input placeholder="ค้นหาชื่อ/รหัส" value="${esc(A.q)}" onchange="A.q=this.value;drawAdmin()" style="max-width:260px"> <small>ช่อง = คะแนนใบงาน / คะแนนสอบท้ายหน่วย · * = ส่งช้า · รอ = ยังไม่ตรวจ</small></div><div class=sc><table class=full><tr><th>กลุ่ม<th>รหัส<th>ชื่อ<th>เข้าเรียน<th>ออกจอ${units().map(n=>`<th>ห.${n}`).join('')}<th></tr>${ss.map(s=>`<tr class=hv><td>${esc(gname(s.group_id))}<td>${s.id}<td>${esc(s.name)}<td>${enrolled(s.id)?'✓':'–'}<td>${s.violations}${isSus(s)?' 🚫':''}${units().map(n=>cell(s.id,n)).join('')}<td><button onclick="studentView('${s.id}')">เปิด</button></tr>`).join('')}</table></div>`}
function studentView(id){
 A.from='stu:'+id;const s=nm(id),c=COURSE();
 const rows=c?c.units.map((u,i)=>{const n=i+1,w=sf(id,n,'work'),e=sf(id,n,'exam');return`<tr><td>หน่วย ${n}<br><small>${esc(u.t)}</small><td>${!w?'ยังไม่ส่ง':`${w.score!=null?w.score+'/'+w.total:'<b style=color:#fbbf24>รอตรวจ</b>'} ${w.late?'<span class="tag late">ช้า</span>':''}<br><small>${fmt(w.submitted_at)}</small>`}<td>${w?`<button onclick="gradeView(${w.id})">ดูใบงาน/ให้คะแนน</button>`:''}<td>${e?e.score+'/'+e.total:'–'}<td>${e?`<button class=g onclick="examView(${e.id})">ดูข้อสอบ</button>`:''}</tr>`}).join(''):'';
 app.innerHTML=hdr('admin(A.tab)')+`<div class=card><h3>${esc(s.name)}</h3>${s.id} · ${esc(gname(s.group_id))} · ออกเต็มจอ ${s.violations} ครั้ง ${isSus(s)?'· ระงับถึง '+fmt(s.suspended_until):''}<br><button class=r onclick="clrStu('${id}')">ล้างการระงับ</button></div><div class=sc><table class=full><tr><th>หน่วย<th>ใบงาน<th><th>สอบท้ายหน่วย<th></tr>${rows}</table></div>`}
async function clrStu(id){await sb.rpc('lms_clear_violation',{p_admin:ADM,p_id:id});await loadAdm();A.from&&A.from.startsWith('stu:')?studentView(id):drawAdmin()}
// ---------- ตรวจใบงาน ----------
function gradeList(){
 const c=COURSE();if(!c)return'<div class=card>วิชานี้ยังไม่มีเนื้อหา</div>';
 const n=Math.min(A.unit,nU()),co=cohort(),w=A.subs.filter(x=>x.kind==='work'&&x.unit===n&&co.some(s=>s.id===x.student_id)),pend=w.filter(x=>x.score==null);
 const ss=co.filter(s=>{const x=sf(s.id,n,'work');return A.gf==='all'||(x&&(A.gf==='pending')===(x.score==null))});
 return`<div class="card noprint"><select onchange="A.unit=+this.value;drawAdmin()">${c.units.map((u,i)=>`<option value=${i+1} ${n===i+1?'selected':''}>หน่วย ${i+1} ${esc(u.t)}</option>`).join('')}</select> <select onchange="A.gf=this.value;drawAdmin()"><option value=all ${A.gf==='all'?'selected':''}>ทั้งหมด</option><option value=pending ${A.gf==='pending'?'selected':''}>รอตรวจ</option><option value=done ${A.gf==='done'?'selected':''}>ตรวจแล้ว</option></select> ส่งแล้ว ${w.length}/${co.length} · รอตรวจ ${pend.length} ${pend.length?`<button onclick="A.from='grade';gradeView(${pend[0].id})">เริ่มตรวจคนแรกที่รอ</button>`:''}</div>
 <div class=sc><table class=full><tr><th>กลุ่ม<th>รหัส<th>ชื่อ<th>ส่งเมื่อ<th>สถานะ<th>คะแนน<th>เหตุผลส่งช้า<th></tr>${ss.map(s=>{const x=sf(s.id,n,'work');return`<tr class=hv><td>${esc(gname(s.group_id))}<td>${s.id}<td>${esc(s.name)}<td>${x?fmt(x.submitted_at):'-'}<td>${x?(x.late?'<span class="tag late">ส่งช้า</span>':'<span class="tag ok">ตรงเวลา</span>'):'ยังไม่ส่ง'}<td>${x?(x.score!=null?x.score+'/'+x.total:'รอตรวจ'):'-'}<td style="white-space:normal;max-width:260px">${x&&x.late?esc(x.late_reason||'(ไม่ได้ระบุ)'):''}<td>${x?`<button onclick="A.from='grade';gradeView(${x.id})">${x.score!=null?'แก้คะแนน':'ตรวจ'}</button>`:''}</tr>`}).join('')}</table></div>`}
function gradeView(id){
 const x=A.subs.find(s=>s.id===id),u=COURSE().units[x.unit-1],s=nm(x.student_id);
 app.innerHTML=hdr('goBack()')+`<div class=card><h3>${esc(s.name)}</h3>${s.id} · ${esc(gname(s.group_id))}<br>หน่วย ${x.unit}: ${esc(u.t)} · ส่งเมื่อ ${fmt(x.submitted_at)} ${x.late?'<span class="tag late">ส่งช้า</span>':''}${x.late?`<div class=ansbox style="margin-top:8px"><b>เหตุผลที่ส่งช้า:</b> ${esc(x.late_reason||'(ไม่ได้ระบุ)')}</div>`:''}</div>
 ${u.w.map((q,i)=>`<div class=q><b>${i+1}. ${esc(q)}</b><div class=ansbox>${esc((x.answers||[])[i])}</div></div>`).join('')}
 <div class=card><b>ให้คะแนนใบงาน</b><br><input id=sc type=number min=0 step=0.5 value="${x.score??''}" style="width:100px" placeholder="คะแนน"> / <input id=mx type=number min=1 value="${x.total??10}" style="width:100px"><textarea id=cm rows=2 placeholder="ความเห็น/ข้อเสนอแนะ">${esc(x.comment||'')}</textarea><button onclick="saveGrade(${id},false)">บันทึกคะแนน</button> <button class=g onclick="saveGrade(${id},true)">บันทึกและตรวจคนถัดไป</button></div>`}
async function saveGrade(id,next){
 const sc=parseFloat(document.getElementById('sc').value),mx=parseInt(document.getElementById('mx').value),cm=document.getElementById('cm').value;
 if(isNaN(sc)||sc<0||isNaN(mx)||sc>mx)return alert('กรุณากรอกคะแนนให้ถูกต้อง (0 ถึงคะแนนเต็ม)');
 const{error}=await sb.from('lms_submissions').update({score:sc,total:mx,comment:cm}).eq('id',id);
 if(error)return alert('บันทึกไม่สำเร็จ: '+error.message);
 const x=A.subs.find(s=>s.id===id);Object.assign(x,{score:sc,total:mx,comment:cm});
 if(next){const ids=new Set(cohort().map(s=>s.id)),nx=A.subs.find(s=>s.kind==='work'&&s.unit===x.unit&&s.score==null&&ids.has(s.student_id));if(nx)return gradeView(nx.id);alert('ตรวจครบทุกคนในหน่วยนี้แล้ว')}
 goBack()}
function examView(id){
 const x=A.subs.find(s=>s.id===id),u=COURSE().units[x.unit-1],s=nm(x.student_id);
 app.innerHTML=hdr('goBack()')+`<div class=card><h3>${esc(s.name)} — สอบหน่วย ${x.unit}</h3>คะแนน ${x.score}/${x.total}</div>`+u.e.map((q,i)=>{const a=(x.answers||[])[i],c=q.o[q.a],ok=a===c;return`<div class=q><b>${i+1}. [${q.level==='b'?'พื้นฐาน':'ยาก'}] ${esc(q.q)}</b><br>${ok?'✅':'❌'} คำตอบนักศึกษา: ${esc(a??'ไม่ตอบ')}${ok?'':`<br>คำตอบที่ถูก: ${esc(c)}`}</div>`}).join('')}
// ---------- ปลดล็อกหน่วย ----------
const targets=()=>A.group?[+A.group]:gids(),isUn=(g,n)=>(A.ust.find(x=>x.group_id===g&&x.unit===n)||{}).unlocked;
function unlock(){
 const c=COURSE();if(!c)return'<div class=card>วิชานี้ยังไม่มีเนื้อหาในระบบ</div>';const T=targets();
 const op=n=>T.length&&T.every(g=>isUn(g,n)),cnt=units().filter(op).length;
 return`<div class=card><b>ปลดล็อกแล้ว ${cnt}/${nU()} หน่วย</b> <small>ใช้กับ: ${A.group?esc(gname(+A.group)):'ทุกกลุ่มที่เรียนวิชานี้ ('+T.map(g=>esc(gname(g))).join(', ')+')'} · นักศึกษาเปิดหน่วยที่ล็อกอยู่ไม่ได้</small><br><button onclick="setUnits([${units()}],true)">🔓 ปลดล็อกทั้งหมด</button> <button class=r onclick="setUnits([${units()}],false)">🔒 ล็อกทั้งหมด</button></div>
 <div class=grid>${c.units.map((u,i)=>{const n=i+1,o=op(n),w=A.subs.filter(x=>x.unit===n&&x.kind==='work').length;return`<div class=card><b>${o?'🔓':'🔒'} หน่วยที่ ${n}</b> <span class="tag ${o?'ok':'late'}">${o?'เปิดอยู่':'ล็อกอยู่'}</span><br>${esc(u.t)}<br><small>ส่งใบงานแล้ว ${w}</small><br><button class="${o?'r':''}" onclick="setUnits([${n}],${!o})">${o?'ล็อกหน่วยนี้':'ปลดล็อกหน่วยนี้'}</button></div>`}).join('')}</div>`}
async function setUnits(list,v){
 const T=targets();if(!T.length)return alert('ยังไม่มีกลุ่มเรียนที่เรียนวิชานี้ (ตั้งค่าที่แท็บกลุ่มเรียน/รายวิชา)');
 if(list.length>1&&!confirm((v?'ปลดล็อก':'ล็อก')+'ทุกหน่วย?'))return;
 const rows=[];T.forEach(g=>list.forEach(n=>rows.push({course_code:A.course,group_id:g,unit:n,unlocked:v,updated_at:new Date().toISOString()})));
 const{error}=await sb.from('lms_unit_state').upsert(rows,{onConflict:'course_code,group_id,unit'});
 if(error)return alert('บันทึกไม่สำเร็จ: '+error.message);admin('unlock')}
// ---------- สอบกลางภาค/ปลายภาค ----------
function examsTab(){
 const c=COURSE();if(!c||!c.bank)return'<div class=card>วิชานี้ยังไม่มีคลังข้อสอบกลาง/ปลายภาค (กำลังจัดทำ)</div>';
 const T=A.group?+A.group:gids()[0];if(!T)return'<div class=card>ยังไม่มีกลุ่มเรียนที่เรียนวิชานี้</div>';
 const loc=v=>v?new Date(new Date(v).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'',co=A.st.filter(s=>s.group_id===T);
 return`<div class=card><small>ตั้งค่าและดูผลของกลุ่ม: <b>${esc(gname(T))}</b> ${A.group?'':'(เลือกกลุ่มอื่นได้ที่แถบด้านบน)'}</small></div>`+['mid','final'].map(k=>{
  const cf=A.cfg.find(x=>x.group_id===T&&x.kind===k)||{is_open:false,minutes:75},rs=A.res.filter(x=>x.kind===k&&co.some(s=>s.id===x.student_id)),done=rs.filter(x=>x.submitted_at).length;
  return`<div class=card><h3>📝 ${EXNA[k]} <span class="tag ${cf.is_open?'ok':'late'}">${cf.is_open?'เปิดสอบ':'ปิดอยู่'}</span></h3><small>ปรนัย 5 ตัวเลือก ${c.bank[k].length} ข้อ · เต็ม 20 คะแนน · ส่งแล้ว ${done}/${co.length} · กำลังทำ ${rs.length-done}</small><br>
  เวลา (นาที) <input id=mn_${k} type=number min=5 value="${cf.minutes||75}" style="width:90px"> เริ่ม <input id=st_${k} type=datetime-local value="${loc(cf.start_at)}" style="width:220px"> ถึง <input id=en_${k} type=datetime-local value="${loc(cf.end_at)}" style="width:220px"><br>
  <button onclick="saveExam('${k}',${!cf.is_open},${T})">${cf.is_open?'ปิดสอบ':'เปิดสอบ'}</button> <button class=g onclick="saveExam('${k}',${!!cf.is_open},${T})">บันทึกเวลา/ช่วงเวลา</button> <small>ช่องเริ่ม/ถึงเว้นว่างได้</small></div>
  <div class=sc><table class=full><tr><th>รหัส<th>ชื่อ<th>สถานะ<th>คะแนน (20)<th>ใช้เวลา<th>สลับแท็บ<th>ออกเต็มจอ<th>ส่งอัตโนมัติ<th></tr>${co.map(s=>{const r=resOf(s.id,k),used=r&&r.submitted_at?Math.max(1,Math.round((new Date(r.submitted_at)-new Date(r.started_at))/60000))+' นาที':'';return`<tr class=hv><td>${s.id}<td>${esc(s.name)}<td>${!r?'ยังไม่สอบ':r.submitted_at?'ส่งแล้ว':'กำลังทำ'}<td>${r&&r.submitted_at?r.score:'-'}<td>${used}<td>${r?r.tab_switches:'-'}<td>${r?r.fs_exits:'-'}<td>${r&&r.auto_submitted?'ใช่':''}<td>${r?`<button class=r onclick="resetExam('${s.id}','${k}')">ให้สอบใหม่</button>`:''}</tr>`}).join('')}</table></div>`}).join('')}
async function saveExam(k,open,gid){
 const v=i=>document.getElementById(i).value,st=v('st_'+k),en=v('en_'+k);
 const{error}=await sb.from('lms_exam_cfg').upsert({course_code:A.course,group_id:gid,kind:k,is_open:open,minutes:parseInt(v('mn_'+k))||75,start_at:st?new Date(st).toISOString():null,end_at:en?new Date(en).toISOString():null,updated_at:new Date().toISOString()},{onConflict:'course_code,group_id,kind'});
 if(error)return alert('บันทึกไม่สำเร็จ: '+error.message);admin('exams')}
async function resetExam(id,k){if(!confirm('ให้ '+nm(id).name+' สอบ'+EXNA[k]+'ใหม่? ผลเดิมจะถูกลบ'))return;await sb.from('lms_exam_results').delete().eq('course_code',A.course).eq('student_id',id).eq('kind',k);admin('exams')}
// ---------- คะแนนรวม (งาน 40 + กลางภาค 20 + ปลายภาค 20 + จิตพิสัย 20) ----------
function calc(sid){
 const N=nU(),ci=cInfo(),ws=A.subs.filter(x=>x.student_id===sid&&x.kind==='work'&&x.score!=null),ue=A.subs.filter(x=>x.student_id===sid&&x.kind==='exam');
 const mid=resOf(sid,'mid'),fin=resOf(sid,'final'),beh=A.beh.find(x=>x.student_id===sid);
 const r={ws:N?ws.reduce((a,x)=>a+x.score/(x.total||10),0)/N*ci.w_ws:0,ue:N?ue.reduce((a,x)=>a+x.score/(x.total||20),0)/N*ci.w_ue:0,mid:mid&&mid.submitted_at?mid.score/20*ci.w_mid:0,fin:fin&&fin.submitted_at?fin.score/20*ci.w_fin:0,beh:beh?+beh.score:0};
 r.total=r.ws+r.ue+r.mid+r.fin+r.beh;return r}
function totalTab(){
 const ci=cInfo(),co=cohort();
 return`<div class=card><b>เกณฑ์คะแนนวิชานี้</b> งาน ${ci.w_ws+ci.w_ue} (ใบงาน ${ci.w_ws} + สอบท้ายหน่วย ${ci.w_ue}) · กลางภาค ${ci.w_mid} · ปลายภาค ${ci.w_fin} · จิตพิสัย ${ci.w_beh} <small>(ปรับได้ที่แท็บกลุ่มเรียน/รายวิชา) · ใบงานที่ยังไม่ตรวจนับเป็น 0 · ครูกรอกจิตพิสัยในช่องสุดท้าย</small></div>
 <div class=sc><table class=full><tr><th>กลุ่ม<th>รหัส<th>ชื่อ<th>ใบงาน/${ci.w_ws}<th>ท้ายหน่วย/${ci.w_ue}<th>งานรวม/${ci.w_ws+ci.w_ue}<th>กลางภาค/${ci.w_mid}<th>ปลายภาค/${ci.w_fin}<th>จิตพิสัย/${ci.w_beh}<th>รวม/100</tr>${co.map(s=>{const r=calc(s.id);return`<tr class=hv><td>${esc(gname(s.group_id))}<td>${s.id}<td>${esc(s.name)}<td>${f2(r.ws)}<td>${f2(r.ue)}<td>${f2(r.ws+r.ue)}<td>${f2(r.mid)}<td>${f2(r.fin)}<td><input type=number min=0 max=${ci.w_beh} step=0.5 value="${A.beh.find(x=>x.student_id===s.id)?.score??''}" style="width:80px" onchange="saveBeh('${s.id}',this.value)"><td><b>${f2(r.total)}</b></tr>`}).join('')}</table></div>`}
async function saveBeh(id,v){
 const ci=cInfo(),n=parseFloat(v);if(isNaN(n)||n<0||n>ci.w_beh)return alert('กรอกคะแนนจิตพิสัยระหว่าง 0 ถึง '+ci.w_beh);
 const{error}=await sb.from('lms_behavior').upsert({course_code:A.course,student_id:id,score:n},{onConflict:'course_code,student_id'});if(error)return alert(error.message);
 const x=A.beh.find(b=>b.student_id===id);x?x.score=n:A.beh.push({course_code:A.course,student_id:id,score:n});drawAdmin()}
// ---------- ใบความรู้ A4 ----------
function knowl(){
 const c=COURSE();if(!c)return'<div class=card>วิชานี้ยังไม่มีเนื้อหาในระบบ</div>';
 const n=Math.min(A.unit,nU()),page=(u,i)=>`<section class=pgb><div style="border-bottom:2px solid #1f4e79;margin-bottom:8px"><small>${c.code} ${esc(c.name_th)} · ${esc(c.name_en||'')} · หน่วยที่ ${i}</small></div>${u.k}<h3>ใบงานหน่วยที่ ${i}</h3><ol>${u.w.map(q=>`<li>${esc(q)}</li>`).join('')}</ol></section>`;
 return`<div class="card noprint">เลือกหน่วย <select onchange="A.unit=+this.value;drawAdmin()">${c.units.map((u,i)=>`<option value=${i+1} ${n===i+1?'selected':''}>หน่วย ${i+1} ${esc(u.t)}</option>`).join('')}</select> <button onclick="window.print()">🖨️ พิมพ์หน่วยนี้ (A4)</button> <button class=g onclick="knowlAll()">พิมพ์ทุกหน่วย</button> <small>ใบความรู้ของวิชานี้ยังเป็นแบบสั้นในหลายหน่วย ฉบับอัดแน่นจัดทำเพิ่มเป็นรายวิชา</small></div><div class="printable a4">${page(c.units[n-1],n)}</div>`}
function knowlAll(){const c=COURSE();app.innerHTML=hdr('admin(\'knowl\')')+`<div class=noprint><button onclick="window.print()">🖨️ พิมพ์ทุกหน่วย (A4) / บันทึกเป็น PDF</button></div><div class="printable a4">${c.units.map((u,i)=>`<section class=pgb><div style="border-bottom:2px solid #1f4e79;margin-bottom:8px"><small>${c.code} ${esc(c.name_th)} · หน่วยที่ ${i+1}</small></div>${u.k}<h3>ใบงานหน่วยที่ ${i+1}</h3><ol>${u.w.map(q=>`<li>${esc(q)}</li>`).join('')}</ol></section>`).join('')}</div>`}
// ---------- พิมพ์คะแนน ----------
function printPage(){return`<div class=card><h3>พิมพ์รายงานคะแนน</h3><small>พิมพ์ตามกลุ่มเรียนที่เลือกด้านบน (ถ้าเลือก "ทุกกลุ่ม" จะแยกหน้าตามกลุ่ม) ใบงานและข้อสอบพิมพ์แยกกัน บันทึกเป็น PDF ได้</small><br><br>
 <button onclick="printReport('work')">🖨️ คะแนนใบงาน</button> <button onclick="printReport('ue')">🖨️ คะแนนสอบท้ายหน่วย</button> <button onclick="printReport('mid')">🖨️ คะแนนกลางภาค</button> <button onclick="printReport('final')">🖨️ คะแนนปลายภาค</button> <button onclick="printReport('total')">🖨️ สรุปคะแนนรวม</button></div>`}
function repPage(title,heads,rowFn){
 const gs=A.group?[+A.group]:gids(),secs=gs.map(gid=>{const ss=A.st.filter(s=>s.group_id===gid);if(!ss.length)return'';return`<section class=pgb><h2>${title}</h2><p>วิชา ${A.course} ${esc(cInfo().name_th)} (${esc(cInfo().name_en||'')}) · กลุ่ม ${esc(gname(gid))} · พิมพ์เมื่อ ${fmt(new Date())}</p><table class=rt><tr><th>ที่<th>รหัสนักศึกษา<th>ชื่อ-สกุล${heads.map(h=>`<th>${h}`).join('')}</tr>${ss.map((s,i)=>`<tr><td>${i+1}<td>${s.id}<td class=l>${esc(s.name)}${rowFn(s).map(c=>`<td>${c}`).join('')}</tr>`).join('')}</table><p>* = ส่งช้า · - = ยังไม่ส่ง</p><p style="margin-top:30px">ลงชื่อ .................................................. ครูผู้สอน</p></section>`});
 app.innerHTML=hdr("admin('print')")+`<div class=noprint><button onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button></div><div class="printable rep">${secs.join('')}</div>`}
function printReport(kind){
 const un=units();
 if(kind==='work')repPage('รายงานคะแนนใบงาน',[...un.map(n=>'ห.'+n),'รวม'],s=>{let sum=0;const cs=un.map(n=>{const x=sf(s.id,n,'work');if(!x)return'-';if(x.score==null)return'รอตรวจ';sum+=+x.score;return x.score+(x.late?'*':'')});return[...cs,'<b>'+sum+'</b>']});
 else if(kind==='ue')repPage('รายงานคะแนนสอบท้ายหน่วย',[...un.map(n=>'ห.'+n),'รวม'],s=>{let sum=0;const cs=un.map(n=>{const x=sf(s.id,n,'exam');if(!x)return'-';sum+=+x.score;return x.score});return[...cs,'<b>'+sum+'</b>']});
 else if(kind==='mid'||kind==='final')repPage('รายงานคะแนน'+EXNA[kind]+' (เต็ม 20)',['คะแนน (20)','หมายเหตุ'],s=>{const x=resOf(s.id,kind);return[x&&x.submitted_at?'<b>'+x.score+'</b>':'-',x?(x.submitted_at?(x.auto_submitted?'ส่งอัตโนมัติ':''):'ยังไม่ส่ง'):'ไม่ได้สอบ']});
 else repPage('สรุปคะแนนรวม',['ใบงาน','ท้ายหน่วย','งานรวม','กลางภาค','ปลายภาค','จิตพิสัย','รวม (100)'],s=>{const r=calc(s.id);return[f2(r.ws),f2(r.ue),f2(r.ws+r.ue),f2(r.mid),f2(r.fin),f2(r.beh),'<b>'+f2(r.total)+'</b>']})}
// ---------- จัดการนักศึกษา ----------
const gopt=sel=>A.groups.map(g=>`<option value=${g.id} ${String(g.id)===String(sel)?'selected':''}>${esc(g.name)}</option>`).join('');
function parseRoster(txt,defG){
 const names=new Map(A.groups.map(g=>[g.name,g.id]));let gid=defG,out=[];
 txt.split('\n').map(l=>l.trim()).filter(Boolean).forEach(l=>{
  if(names.has(l)){gid=names.get(l);return}
  const p=l.split(/\s+/).filter(Boolean),i=p.findIndex(x=>/^\d{8,}$/.test(x));if(i<0)return;
  const name=p.slice(i+1).filter(x=>x!=='กำลังศึกษา').join(' ');if(!name)return;out.push({id:p[i],name,gid})});
 return out}
function studentsTab(){
 const q=A.q.toLowerCase(),ss=A.st.filter(s=>(!A.sg||String(s.group_id)===A.sg)&&(!q||s.name.toLowerCase().includes(q)||s.id.includes(q)));
 return`<div class=card><h3>นำเข้ารายชื่อนักศึกษา</h3><small>วางรายชื่อจากตารางได้เลย (ลำดับ รหัส ชื่อ-สกุล สถานะ) ถ้ามีบรรทัดชื่อกลุ่ม เช่น ส.ทส.2/1 คั่นอยู่ ระบบจัดเข้ากลุ่มนั้นอัตโนมัติ · รหัสผ่านเริ่มต้น ${C.DEFAULT_PASS} · รหัสที่มีอยู่แล้วจะอัปเดตชื่อ/กลุ่ม</small><br>กลุ่มเริ่มต้น <select id=ig><option value="">-- เลือก --</option>${gopt('')}</select><textarea id=ib rows=6 placeholder="ส.ทส.2/1&#10;1  68319010002  นายกฤตัชญ์ สีสันต์  กำลังศึกษา"></textarea><button onclick="importStu()">นำเข้า</button></div>
 <div class="card noprint">กลุ่ม <select onchange="A.sg=this.value;drawAdmin()"><option value="">ทั้งหมด (${A.st.length} คน)</option>${gopt(A.sg)}</select> <input placeholder="ค้นหาชื่อ/รหัส" value="${esc(A.q)}" onchange="A.q=this.value;drawAdmin()" style="max-width:240px"></div>
 <div class=sc><table class=full><tr><th>รหัส<th>ชื่อ-สกุล<th>กลุ่ม<th>ออกจอ<th></tr>${ss.map(s=>`<tr class=hv><td>${s.id}<td>${esc(s.name)}<td><select onchange="setGroup('${s.id}',this.value)">${gopt(s.group_id)}</select><td>${s.violations}${isSus(s)?' 🚫':''}<td><button class=g onclick="renameStu('${s.id}')">แก้ชื่อ</button> <button class=g onclick="pwStu('${s.id}')">รีเซ็ตรหัสผ่าน</button> <button class=g onclick="clrStu('${s.id}')">ล้างระงับ</button> <button class=r onclick="delStu('${s.id}')">ลบ</button></tr>`).join('')}</table></div>`}
async function importStu(){
 const rows=parseRoster(document.getElementById('ib').value,+document.getElementById('ig').value||null);
 if(!rows.length)return alert('ไม่พบรายชื่อที่นำเข้าได้');if(rows.some(r=>!r.gid))return alert('มีรายชื่อที่ยังไม่ได้ระบุกลุ่ม กรุณาเลือกกลุ่มเริ่มต้น');
 if(!confirm('นำเข้านักศึกษา '+rows.length+' คน ?'))return;
 const by={};rows.forEach(r=>(by[r.gid]=by[r.gid]||[]).push({id:r.id,name:r.name}));let n=0;
 for(const[g,list]of Object.entries(by)){const{data,error}=await sb.rpc('lms_import_students',{p_admin:ADM,p_group:+g,p_rows:list,p_pass:C.DEFAULT_PASS});if(error)return alert('นำเข้าไม่สำเร็จ: '+error.message);n+=data}
 alert('นำเข้าแล้ว '+n+' คน');admin('students')}
async function setGroup(id,g){const{error}=await sb.rpc('lms_update_student',{p_admin:ADM,p_id:id,p_name:nm(id).name,p_group:+g});if(error)return alert(error.message);nm(id).group_id=+g}
async function renameStu(id){const v=prompt('ชื่อ-สกุล',nm(id).name);if(!v||!v.trim())return;const{error}=await sb.rpc('lms_update_student',{p_admin:ADM,p_id:id,p_name:v.trim(),p_group:nm(id).group_id});if(error)return alert(error.message);admin('students')}
async function pwStu(id){if(!confirm('รีเซ็ตรหัสผ่านของ '+nm(id).name+' เป็น '+C.DEFAULT_PASS+' ?'))return;const{error}=await sb.rpc('lms_reset_pass',{p_admin:ADM,p_id:id,p_pass:C.DEFAULT_PASS});alert(error?error.message:'รีเซ็ตแล้ว')}
async function delStu(id){if(!confirm('ลบ '+nm(id).name+' ?\nผลใบงาน คะแนนสอบ และการลงทะเบียนของนักศึกษาคนนี้จะถูกลบทั้งหมด'))return;const{error}=await sb.rpc('lms_delete_student',{p_admin:ADM,p_id:id});if(error)return alert(error.message);admin('students')}
// ---------- กลุ่มเรียน / รายวิชา / รหัสเข้าเรียน ----------
function setupTab(){
 const cs=A.courses,IX=window.CIDX||{};
 return`<div class=card><h3>กลุ่มเรียนและรายวิชาที่เรียน</h3><small>ติ๊กเพื่อกำหนดว่ากลุ่มใดเรียนวิชาใด (นักศึกษาเห็นเฉพาะวิชาของกลุ่มตนเอง)</small><div class=sc><table class="full matrix"><tr><th>กลุ่ม<th>คน${cs.map(c=>`<th title="${esc(c.name_th)}">${c.code}`).join('')}</tr>${A.groups.map(g=>`<tr><td>${esc(g.name)}<td>${A.st.filter(s=>s.group_id===g.id).length}${cs.map(c=>`<td><input type=checkbox style="width:auto" ${A.gc.some(x=>x.group_id===g.id&&x.course_code===c.code)?'checked':''} onchange="toggleGC(${g.id},'${c.code}',this.checked)">`).join('')}</tr>`).join('')}</table></div>
 เพิ่มกลุ่มใหม่ <input id=ng placeholder="ชื่อกลุ่ม เช่น ส.ทส.1/3" style="width:200px"> <select id=nl><option>ปวส.</option><option>ปวช.</option></select> <button onclick="addGroup()">เพิ่มกลุ่ม</button></div>
 <div class=card><h3>รายวิชา รหัสเข้าเรียน และสัดส่วนคะแนน</h3><small>จำนวนหน่วย: ปวส. 15 หน่วย / ปวช. 19 หน่วย · รหัสเข้าเรียนใช้ให้นักศึกษากรอกก่อนเข้าเรียนครั้งแรก · สัดส่วน: ใบงาน / สอบท้ายหน่วย / กลางภาค / ปลายภาค / จิตพิสัย (รวม 100)</small><div class=sc><table class=full><tr><th>รหัสวิชา<th>ชื่อวิชา<th>ระดับ<th>หน่วยที่มี/ต้องมี<th>รหัสเข้าเรียน<th>สัดส่วนคะแนน<th></tr>${cs.map(c=>{const ix=IX[c.code];return`<tr><td>${c.code}<td style="white-space:normal">${esc(c.name_th)}<br><small>${esc(c.name_en||'')}</small><td>${c.level}<td>${ix?ix.units:0}/${c.units_required}<br><small>ข้อสอบท้ายหน่วย ${ix?ix.ue:0}/${ix?ix.units:0}${ix&&ix.bank?' · มีกลาง/ปลายภาค':''}</small><td><input id=cd_${c.code} value="${esc(A.codes[c.code]||'')}" style="width:100px"><td>${['w_ws','w_ue','w_mid','w_fin','w_beh'].map(k=>`<input id=${k}_${c.code} type=number value=${c[k]} style="width:56px">`).join(' ')}<td><button onclick="saveCourse('${c.code}')">บันทึก</button></tr>`}).join('')}</table></div></div>
 <div class=card><h3>เปลี่ยนรหัสผ่านผู้ดูแลระบบ</h3><input id=np type=password placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)" style="max-width:260px"> <button onclick="chgAdminPass()">เปลี่ยนรหัสผ่าน</button></div>`}
async function toggleGC(g,c,on){const q=on?sb.from('lms_group_courses').insert({group_id:g,course_code:c}):sb.from('lms_group_courses').delete().eq('group_id',g).eq('course_code',c);const{error}=await q;if(error)alert(error.message)}
async function addGroup(){const n=document.getElementById('ng').value.trim();if(!n)return;const{error}=await sb.from('lms_groups').insert({name:n,level:document.getElementById('nl').value});if(error)return alert(error.message);admin('setup')}
async function saveCourse(code){
 const v=id=>document.getElementById(id).value,upd={};['w_ws','w_ue','w_mid','w_fin','w_beh'].forEach(k=>upd[k]=+v(k+'_'+code)||0);
 const sum=Object.values(upd).reduce((a,b)=>a+b,0);if(sum!==100&&!confirm('ผลรวมสัดส่วนคะแนน = '+sum+' (ไม่ใช่ 100) ต้องการบันทึกหรือไม่'))return;
 const r1=await sb.from('lms_courses').update(upd).eq('code',code);if(r1.error)return alert(r1.error.message);
 const c=v('cd_'+code).trim();if(c){const r2=await sb.rpc('lms_set_code',{p_admin:ADM,p_course:code,p_code:c});if(r2.error)return alert(r2.error.message)}
 alert('บันทึกแล้ว');admin('setup')}
async function chgAdminPass(){const n=document.getElementById('np').value;const{data}=await sb.rpc('lms_set_admin_pass',{p_old:ADM,p_new:n});if(!data)return alert('เปลี่ยนไม่สำเร็จ (รหัสผ่านใหม่ต้องยาวอย่างน้อย 6 ตัว)');ADM=n;saveSes();alert('เปลี่ยนรหัสผ่านแล้ว')}

// ---------- ผลห้องฝึกผังงาน (Flowchart Lab) ----------
function flowTab(){
 if(!FLOW_COURSES.includes(A.course))return'<div class=card>วิชานี้ไม่มีห้องฝึกผังงาน (เปิดใช้ในวิชา '+FLOW_COURSES.join(', ')+')</div>';
 const q=A.q.toLowerCase(),ss=cohort().filter(s=>!q||s.name.toLowerCase().includes(q)||s.id.includes(q)),U=Array.from({length:10},(_,i)=>i+1);
 const fx=(id,n)=>A.flow.find(x=>x.student_id===id&&x.flow_unit===n);
 const mm=s=>s?Math.floor(s/60)+' นาที':'-';
 const rows=ss.map(s=>{const f=U.map(n=>fx(s.id,n)),tot=f.reduce((a,x)=>a+(x?+x.score:0),0),ps=f.filter(x=>x&&x.passed).length,tm=f.reduce((a,x)=>a+(x?x.time_sec:0),0);
  return`<tr class=hv><td>${esc(gname(s.group_id))}<td>${s.id}<td>${esc(s.name)}${f.map(x=>`<td>${x?(x.passed?'✓ ':'')+(+x.score)+(x.seen_solution?'<b class=lt>*</b>':''):'–'}`).join('')}<td><b>${ps}/10</b><td><b>${tot}</b><td>${mm(tm)}</tr>`}).join('');
 return`<div class="card noprint"><input placeholder="ค้นหาชื่อ/รหัส" value="${esc(A.q)}" onchange="A.q=this.value;drawAdmin()" style="max-width:260px"> <small>ช่อง = คะแนนห้องฝึกผังงานรายหน่วย (เต็ม 100) · ✓ = ตรวจผ่านแล้ว · * = เคยเปิดดูเฉลย · คะแนนสะสมเต็ม 1000</small></div><div class=sc><table class=full><tr><th>กลุ่ม<th>รหัส<th>ชื่อ${U.map(n=>'<th>'+n).join('')}<th>ผ่าน<th>รวม<th>เวลา</tr>${rows||'<tr><td>ไม่มีนักศึกษา</tr>'}</table></div>`}

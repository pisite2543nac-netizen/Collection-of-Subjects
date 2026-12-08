// ===== ฝั่งนักศึกษา: รายวิชา รหัสเข้าเรียน ใบความรู้ ใบงาน ข้อสอบท้ายหน่วย =====
let subs=[],OPEN=new Set(),EXI=[],EXR=[],UEX=null;
const g=(n,k)=>subs.find(s=>s.unit===n&&s.kind===k);
const susp=()=>me.suspended_until&&new Date(me.suspended_until)>new Date();
async function refreshMe(){const{data}=await sb.from('lms_students').select('violations,suspended_until').eq('id',me.id).single();if(data){Object.assign(me,data);saveSes()}}
const rulesBox=()=>`<div class=rules><b>คำอธิบาย / กติกา</b><ul>
<li>เข้าสู่ระบบแล้วจะเป็นโหมดเต็มจอ และห้ามคัดลอก/วางข้อความ</li>
<li>ต้องกรอก "รหัสเข้าเรียน" ของแต่ละวิชาก่อนเข้าเรียนครั้งแรก และแต่ละหน่วยต้องรอครูปลดล็อก</li>
<li>ลำดับ: อ่านใบความรู้ → ใบงาน (≥7 ข้อ) → ข้อสอบท้ายหน่วย 20 ข้อ (พื้นฐาน 10 / ยาก 10) ย้อนอ่านใบความรู้ได้ทุกเมื่อ <b>ยกเว้นระหว่างทำข้อสอบ</b></li>
<li>ออกจากเต็มจอเกิน ${C.LEAVE_SEC} วินาที: ครั้งที่ 1 แจ้งเตือน, ครั้งที่ 2 เตือนว่าจะถูกระงับ, ครั้งที่ 3 ระงับการทำใบงาน ${C.SUSPEND_HOURS} ชั่วโมง</li>
<li>การส่งงานนับเวลาจาก<b>คนแรกที่ส่งใบงาน</b>ของหน่วยนั้นในกลุ่มเรียน หากส่งช้ากว่าเกิน ${C.LATE_HOURS} ชั่วโมง ถือว่า<b>ส่งช้าทันที</b> และต้องระบุเหตุผลที่ส่งช้า</li>
<li>สอบกลางภาค/ปลายภาค: ปรนัย 5 ตัวเลือก 60 ข้อ เวลา 75 นาที ส่งอัตโนมัติเมื่อหมดเวลา ระบบบันทึกการสลับแท็บและการออกจากเต็มจอ และจะไม่แสดงคะแนนหรือเฉลยหลังส่ง</li>
<li>สัดส่วนคะแนน: งาน 40 + สอบกลางภาค 20 + สอบปลายภาค 20 + จิตพิสัย 20</li></ul></div>`;
async function home(){
 inExam=false;CUR=null;await refreshMe();
 const[gc,en]=await Promise.all([sb.from('lms_group_courses').select('course_code').eq('group_id',me.group_id),sb.from('lms_enrollments').select('course_code').eq('student_id',me.id)]);
 const codes=(gc.data||[]).map(x=>x.course_code),enr=new Set((en.data||[]).map(x=>x.course_code));
 const{data:cs}=codes.length?await sb.from('lms_courses').select('*').in('code',codes).order('code'):{data:[]};
 app.innerHTML=hdr()+rulesBox()+(susp()?`<div class=rules style="background:#7f1d1d">ถูกระงับการทำใบงานถึง ${fmt(me.suspended_until)}</div>`:'')+`<h3>รายวิชาของฉัน</h3><div class=grid>${(cs||[]).map(c=>`<div class=card><b>${c.code}</b> <span class=tag>${c.level}</span><br>${esc(c.name_th)}<br><small>${esc(c.name_en||'')}</small><p>${enr.has(c.code)?'<span class="tag ok">เข้าเรียนแล้ว</span>':'<span class=tag>ต้องใส่รหัสเข้าเรียน</span>'}</p><button onclick="openCourse('${c.code}',${enr.has(c.code)})">${enr.has(c.code)?'เข้าเรียน':'ใส่รหัสเข้าเรียน'}</button></div>`).join('')||'<div class=card>ยังไม่มีรายวิชาสำหรับกลุ่มเรียนของคุณ กรุณาติดต่อครูผู้สอน</div>'}</div>`}
function openCourse(code,enrolled){if(enrolled)return course(code);
 ov.innerHTML=`<div class=box><p>กรอกรหัสเข้าเรียนวิชา ${code}<br><small>ขอรหัสจากครูผู้สอน</small></p><input id=cc placeholder="รหัสเข้าเรียน" autocomplete=off style="text-transform:uppercase"><br><button onclick="doEnroll('${code}')">ยืนยัน</button> <button class=g onclick="hideOv()">ยกเลิก</button><p id=ce style="color:#f87171"></p></div>`;ov.style.display='flex'}
async function doEnroll(code){
 const c=document.getElementById('cc').value,{data:ok}=await sb.rpc('lms_enroll',{p_student:me.id,p_course:code,p_code:c});
 if(!ok){document.getElementById('ce').textContent='รหัสเข้าเรียนไม่ถูกต้อง';return}
 hideOv();course(code)}
async function course(code){
 const c=await loadCourse(code);
 if(!c){alert('วิชานี้ยังไม่มีเนื้อหาในระบบ (กำลังจัดทำ)');return home()}
 CUR=c;await loadCur();drawCourse()}
async function loadCur(){
 const k=CUR.code,[a,b,d,e,fl]=await Promise.all([sb.from('lms_submissions').select('*').eq('course_code',k).eq('student_id',me.id),sb.from('lms_unit_state').select('*').eq('course_code',k).eq('group_id',me.group_id),sb.from('lms_exam_cfg').select('*').eq('course_code',k).eq('group_id',me.group_id),sb.from('lms_exam_results').select('id,kind,started_at,submitted_at,answers,tab_switches,fs_exits').eq('course_code',k).eq('student_id',me.id),FLOW_COURSES.includes(k)?sb.from('lms_flow').select('*').eq('course_code',k).eq('student_id',me.id):Promise.resolve({data:[]})]);
 subs=a.data||[];OPEN=new Set((b.data||[]).filter(x=>x.unlocked).map(x=>x.unit));EXI=d.data||[];EXR=e.data||[];FLOWS=fl.data||[]}
async function back2course(){inExam=false;await loadCur();drawCourse()}
function drawCourse(){
 inExam=false;const c=CUR;
 app.innerHTML=hdr('home()')+`<div class=card><h3>${c.code} ${esc(c.name_th)}</h3><small>${esc(c.name_en||'')} · ระดับ ${c.level}${c.partial?` · <b style=color:#fbbf24>เนื้อหายังจัดทำไม่ครบ (มี ${c.units.length} หน่วย)</b>`:''}</small></div>${examCards()}${flowCard()}
 <div class=grid>${c.units.map((u,i)=>{const n=i+1,w=g(n,'work'),e=g(n,'exam');return`<div class=card><b>หน่วยที่ ${n}</b><br>${esc(u.t)}<p><span class="tag ${g(n,'read')?'ok':''}">อ่าน</span><span class="tag ${w?(w.late?'late':'ok'):''}">ใบงาน${w&&w.late?' (ส่งช้า)':''}${w&&w.score!=null?' '+w.score+'/'+w.total:''}</span><span class="tag ${e?'ok':''}">สอบ${e?' '+e.score+'/'+e.total:''}</span></p>${OPEN.has(n)?`<button onclick="unit(${n})">เปิดหน่วยนี้</button>`:'<button disabled>🔒 ยังไม่เปิด รอครูปลดล็อก</button>'}</div>`}).join('')}</div>`}
async function gate(n){await loadCur();if(!OPEN.has(n)){alert('หน่วยนี้ยังไม่ถูกปลดล็อก กรุณารอครูปลดล็อกก่อน');drawCourse();return false}return true}
async function unit(n){
 if(!await gate(n))return;
 const u=CUR.units[n-1],r=g(n,'read'),w=g(n,'work'),e=g(n,'exam');
 app.innerHTML=hdr('back2course()')+`<article class=ka>${u.k}</article><div class=card>${r?'':`<button onclick="markRead(${n})">อ่านจบแล้ว → ไปทำใบงาน</button> `}<button ${r&&!w?'':'disabled'} onclick="work(${n})">ใบงาน (${u.w.length} ข้อ)${w?' ✓ ส่งแล้ว':''}</button> <button ${w&&!e&&u.e.length?'':'disabled'} onclick="exam(${n})">ทำข้อสอบท้ายหน่วย${!u.e.length?' (กำลังจัดทำ)':e?' ✓ '+e.score+'/'+e.total:''}</button></div>`}
async function markRead(n){
 await sb.from('lms_submissions').upsert({course_code:CUR.code,student_id:me.id,group_id:me.group_id,unit:n,kind:'read'},{onConflict:'course_code,student_id,unit,kind'});
 await loadCur();work(n)}
async function isLate(n){
 const{data:f}=await sb.from('lms_submissions').select('submitted_at').eq('course_code',CUR.code).eq('group_id',me.group_id).eq('unit',n).eq('kind','work').order('submitted_at').limit(1);
 return !!(f&&f.length&&Date.now()-new Date(f[0].submitted_at)>C.LATE_HOURS*36e5)}
async function work(n){
 if(!await gate(n))return;
 if(susp())return alert('ถูกระงับการทำใบงานชั่วคราว');
 if(g(n,'work'))return unit(n);
 const u=CUR.units[n-1],late=await isLate(n);
 app.innerHTML=hdr(`unit(${n})`)+`<h2>ใบงานหน่วยที่ ${n}: ${esc(u.t)}</h2><p class=tag>กลับไปอ่านใบความรู้ได้ด้วยปุ่ม "กลับ"</p>
 ${u.w.map((q,i)=>`<div class=q><b>${i+1}.</b> ${esc(q)}<textarea class=ans rows=3></textarea></div>`).join('')}
 <div class=card style="border:1px solid ${late?'#f87171':'#475569'}"><b>${late?'⏰ ขณะนี้เกินกำหนดแล้ว ถือว่าส่งช้า กรุณาระบุเหตุผล (จำเป็น)':'เหตุผลที่ส่งช้า (กรอกเฉพาะกรณีส่งช้า)'}</b><textarea id=lr rows=2 placeholder="เช่น เจ็บป่วย อินเทอร์เน็ตขัดข้อง ไม่มีอุปกรณ์ ..."></textarea></div>
 <button onclick="submitWork(${n})">ส่งใบงาน</button>`}
async function submitWork(n){
 const a=[...document.querySelectorAll('.ans')].map(t=>t.value.trim());
 if(a.some(x=>!x))return alert('กรุณาตอบให้ครบทุกข้อ');
 if(susp())return alert('ถูกระงับการทำใบงานชั่วคราว');
 const late=await isLate(n),lr=(document.getElementById('lr')?.value||'').trim();
 if(late&&!lr){document.getElementById('lr')?.focus();return alert('ส่งช้า: กรุณากรอกเหตุผลที่ส่งช้าก่อนส่ง')}
 const{error}=await sb.from('lms_submissions').insert({course_code:CUR.code,student_id:me.id,group_id:me.group_id,unit:n,kind:'work',answers:a,late,late_reason:late?lr:null});
 if(error)return alert('ส่งไม่สำเร็จ: '+error.message);
 await loadCur();alert(late?'ส่งแล้ว (ส่งช้า)':'ส่งใบงานเรียบร้อย');unit(n)}
async function exam(n){
 if(!await gate(n))return;
 if(susp())return alert('ถูกระงับการทำใบงานชั่วคราว');
 const u=CUR.units[n-1];if(!u.e.length)return alert('หน่วยนี้ยังไม่มีข้อสอบ');
 inExam=true;UEX={n,ord:u.e.map(()=>shuf([0,1,2,3]))};
 app.innerHTML=`<header><b>ข้อสอบหน่วยที่ ${n}</b><span class=tag>ห้ามย้อนดูใบความรู้ระหว่างสอบ</span></header>
 ${u.e.map((q,i)=>`<div class=q><b>${i+1}. [${q.level==='b'?'พื้นฐาน':'ยาก'}]</b> ${esc(q.q)}${UEX.ord[i].map(j=>`<label><input type=radio name=q${i} value=${j} style="width:auto"> ${esc(q.o[j])}</label>`).join('')}</div>`).join('')}
 <button onclick="submitExam(${n})">ส่งข้อสอบ</button>`}
async function submitExam(n){
 const u=CUR.units[n-1],idx=u.e.map((_,i)=>{const r=document.querySelector(`input[name=q${i}]:checked`);return r?+r.value:-1});
 if(idx.includes(-1)&&!confirm('ยังตอบไม่ครบ ต้องการส่งหรือไม่'))return;
 const score=idx.filter((x,i)=>x===u.e[i].a).length,a=idx.map((x,i)=>x<0?null:u.e[i].o[x]);
 const{error}=await sb.from('lms_submissions').insert({course_code:CUR.code,student_id:me.id,group_id:me.group_id,unit:n,kind:'exam',answers:a,score,total:u.e.length});
 if(error)return alert('ส่งไม่สำเร็จ: '+error.message);
 inExam=false;await loadCur();alert(`ส่งแล้ว คะแนน ${score}/${u.e.length}`);unit(n)}

// ---------- ห้องฝึกผังงาน (Flowchart Lab) ----------
function flowCard(){
 if(!FLOW_COURSES.includes(CUR.code))return'';
 const ok=FLOWS.filter(x=>x.passed).length,tot=FLOWS.reduce((a,x)=>a+(+x.score||0),0);
 return`<div class=card><h3>🧩 ห้องฝึกเขียนผังงาน (Flowchart Lab)</h3><small>ฝึกวาดผังงานด้วยการลากวาง 10 หน่วย มีใบความรู้ ใบงาน และระบบตรวจอัตโนมัติ — คะแนนบันทึกให้ครูโดยอัตโนมัติ</small><p><span class="tag ${ok?'ok':''}">ผ่านแล้ว ${ok}/10 หน่วย</span><span class=tag>คะแนนสะสม ${tot}/1000</span></p><button onclick="flowLab()">เข้าห้องฝึกผังงาน</button></div>`}
function flowLab(){
 inExam=false;
 app.innerHTML=hdr('back2course()')+`<iframe id=flowframe title="Flowchart Lab" src="flowchart/index.html?lms=1&sid=${encodeURIComponent(me.id)}" style="display:block;width:100%;height:calc(100vh - 72px);border:0;border-radius:10px;background:#05060f" allow=fullscreen></iframe>`}

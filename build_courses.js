// สร้างไฟล์เนื้อหารายวิชาจากเอกสารหลักสูตร (data/doc_units.json) + ข้อสอบท้ายหน่วย (exams/รหัสวิชา.txt)
const fs=require('fs'),vm=require('vm');
const CODES=['21910-2018','31900-1001','31901-2001','31901-2005','31901-2008','31910-2004','31910-2018','31910-2026','31910-2029'];
const META={'21910-2018':['คอมพิวเตอร์และการบำรุงรักษา','Computer and Maintenance','ปวช.'],'31900-1001':['กฎหมายในงานอาชีพอุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ','Laws in Digital Industry and Information Technology Careers','ปวส.'],'31901-2001':['การออกแบบส่วนติดต่อผู้ใช้ขั้นสูง','Advanced User Interface Design','ปวส.'],'31901-2005':['การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End','Back-End Software Development','ปวส.'],'31901-2008':['การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)','DevOps Software Development','ปวส.'],'31910-2004':['หลักการคิดเชิงออกแบบและนวัตกรรมธุรกิจดิจิทัล','Design Thinking Principles and Digital Business Innovation','ปวส.'],'31910-2018':['การผลิตสื่อมัลติมีเดียสำหรับธุรกิจดิจิทัล','Multimedia Production for Digital Business','ปวส.'],'31910-2026':['โปรแกรมกราฟิกสำหรับการออกแบบเว็บไซต์','Graphics Programs for Web Design','ปวส.'],'31910-2029':['โครงงานด้านเทคโนโลยีธุรกิจดิจิทัล','Digital Business Technology Project','ปวส.']};
const REQ=17,U=JSON.parse(fs.readFileSync('data/doc_units.json','utf8'));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const split=l=>{l=l.replace(/^\s*(?:[•\u2022\-]|\d+[.)])\s*/,'');const m=l.match(/^(.{2,100}?)\s*[:：]\s*(.+)$/);return m?{h:m[1].trim(),d:m[2].trim()}:{h:'',d:l.trim()}};
function html(u){const it=u.body.map(split);return `<h2>ใบความรู้ที่ ${u.n} ${esc(u.t)}</h2><div class=kbox><b>สาระสำคัญ</b><br>${esc(u.sum.join(' '))}</div><h3>เนื้อหาโดยละเอียด</h3>${it.map((i,k)=>i.h?`<p><b>${k+1}. ${esc(i.h)}</b><br>${esc(i.d)}</p>`:`<p>${esc(i.d)}</p>`).join('')}<h3>กิจกรรมการเรียนรู้ / ใบงาน</h3><p>${esc(u.act.join(' '))}</p><h3>การวัดและประเมินผล</h3><p>${esc(u.eval.join(' '))}</p>`}
function worksheet(u){const it=u.body.map(split),h=i=>(it[i]&&it[i].h)||(it[i]?it[i].d.slice(0,40):'ประเด็นสำคัญของหน่วย'),t=u.t,act=u.act.join(' ');
 return[`อธิบายความหมายและสาระสำคัญของ “${h(0)}” ด้วยภาษาของตนเอง`,`สรุปหลักการหรือขั้นตอนของ “${h(1)}” พร้อมยกตัวอย่างประกอบอย่างน้อย 1 ตัวอย่าง`,`อธิบาย “${h(2)}” และระบุข้อควรระวังหรือปัญหาที่อาจพบ`,`เปรียบเทียบ “${h(3)}” กับ “${h(0)}” ว่าเกี่ยวข้องหรือแตกต่างกันอย่างไร`,`อธิบายเหตุผลว่าทำไม “${h(4)}” จึงสำคัญต่อเรื่อง “${t}”`,`ปฏิบัติกิจกรรมต่อไปนี้แล้วบันทึกผลหรือสรุปสิ่งที่พบ: ${act}`,`ยกตัวอย่างสถานการณ์ในงานอาชีพที่นำความรู้เรื่อง “${t}” ไปใช้ได้จริง พร้อมอธิบายขั้นตอนการนำไปใช้`,`สรุปความรู้สำคัญของหน่วยนี้ 5 ข้อ และเขียนคำถามหรือข้อสงสัยที่ต้องการถามครูอย่างน้อย 1 ข้อ`]}
const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};
function parseExams(code){const f='exams/'+code+'.txt';if(!fs.existsSync(f))return{};const out={};let n=0,cur=null;
 fs.readFileSync(f,'utf8').split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l.startsWith('#U|')){n=+l.slice(3);cur=out[n]=[];return}const p=l.split('|');if(p.length!==5)throw new Error(code+' หน่วย '+n+' รูปแบบผิด: '+l.slice(0,50));cur.push(p)});
 const res={};for(const[k,rows]of Object.entries(out)){if(rows.length!==20)throw new Error(code+' หน่วย '+k+' ต้องมี 20 ข้อ (พบ '+rows.length+')');const r=rng(hashS(code+k));
  res[k]=rows.map((p,i)=>{const o=p.slice(1);if(new Set(o).size!==4)throw new Error(code+' หน่วย '+k+' ข้อ '+(i+1)+' ตัวเลือกซ้ำ');const c=o[0];for(let j=3;j>0;j--){const x=Math.floor(r()*(j+1));[o[j],o[x]]=[o[x],o[j]]}return{level:i<10?'b':'h',q:p[0],o,a:o.indexOf(c)}})}return res}
function hashS(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function oldBank(code){const f='courses_old/'+code+'.js';if(!fs.existsSync(f))return null;const C={};vm.runInNewContext(fs.readFileSync(f,'utf8'),{COURSES:C});return C[code]?C[code].bank:null}
const groups=[];let cur=[];U.forEach(u=>{if(u.n===1&&cur.length){groups.push(cur);cur=[]}cur.push(u)});groups.push(cur);
if(groups.length!==CODES.length)throw new Error('กลุ่มหน่วยไม่ตรง '+groups.length);
const IX=JSON.parse(fs.existsSync('data/ix_extra.json')?fs.readFileSync('data/ix_extra.json','utf8'):'{}'),report=[];
CODES.forEach((code,gi)=>{const g=groups[gi];if(g.length!==REQ)throw new Error(code+' ไม่ครบ 17 หน่วย');
 const ex=parseExams(code),[th,en,lv]=META[code];
 const units=g.map(u=>({t:u.t,k:html(u),w:worksheet(u),e:ex[u.n]||[]}));
 const o={code,name_th:th,name_en:en,level:lv,units,bank:oldBank(code)};
 fs.writeFileSync('courses/'+code+'.js','COURSES['+JSON.stringify(code)+']='+JSON.stringify(o)+';\n');
 report.push(code+' หน่วย '+units.length+' ใบงาน/หน่วย '+units[0].w.length+' ข้อสอบท้ายหน่วย '+units.filter(u=>u.e.length===20).length+'/17'+(o.bank?' +กลาง/ปลายภาค':''))});
// ดัชนี (รวม 31900-0002 ที่ไม่อยู่ในเอกสาร)
const IDX={};
for(const f of fs.readdirSync('courses').filter(f=>/^\d/.test(f))){const C={};vm.runInNewContext(fs.readFileSync('courses/'+f,'utf8'),{COURSES:C});const c=Object.values(C)[0];IDX[c.code]={units:c.units.length,ue:c.units.filter(u=>u.e.length).length,bank:!!c.bank}}
fs.writeFileSync('courses/_index.js','window.CIDX='+JSON.stringify(IDX)+';\n');
console.log(report.join('\n'));console.log(JSON.stringify(IDX));

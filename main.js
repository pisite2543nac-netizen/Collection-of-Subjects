try{const s=JSON.parse(sessionStorage.getItem('lms'));if(s&&s.me){me=s.me;ADM=s.ADM||''}}catch{}
if(me){guard();showOv('กดปุ่มเพื่อเข้าโหมดเต็มจอ');me.admin?admin():home()}else loginPage();

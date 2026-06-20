let data=Store.get();
renderDashboard(data);
fetch('/api/me').then(r=>r.ok?r.json():null).then(result=>{if(result?.user){data={...data,...result.user};Store.set(data);renderDashboard(data)}}).catch(()=>{});

function renderDashboard(d){
  const stats=d.stats||{correct:0,total:0,studyMinutes:0,wordsReviewed:0,skills:{}},first=d.name.split(' ')[0],pct=Math.min(100,Math.round((d.xp%50)/50*100)),done=d.completed.filter(x=>['conversation','vocabulary','listening'].includes(x)).length;
  firstName.textContent=first;sideName.textContent=first;avatarInitial.textContent=first[0].toUpperCase();xp.textContent=d.xp;sideXp.textContent=d.xp%50;streak.textContent=d.streak;sideBar.style.width=pct+'%';goalPercent.textContent=pct+'%';ringProgress.style.strokeDashoffset=264-(264*pct/100);lessonCount.textContent=done+' de 3 concluídas';weekXp.textContent=d.week.reduce((a,b)=>a+b,0)+' XP';missionText.textContent=`Sua rotina de ${d.minutes} minutos está pronta.`;
  totalXpMetric.textContent=d.xp;wordsMetric.textContent=stats.wordsReviewed||d.words||0;minutesMetric.textContent=`${Math.round(stats.studyMinutes||0)} min`;
  const accuracy=document.querySelector('.metrics-grid article:nth-child(2) b');if(accuracy)accuracy.textContent=stats.total?`${Math.round(stats.correct/stats.total*100)}%`:'—';
  const skillNames=['speaking','listening','vocabulary','grammar'];document.querySelectorAll('.skill-row').forEach((row,i)=>{const value=Math.round(stats.skills?.[skillNames[i]]||25);row.querySelector('i').style.width=value+'%';row.querySelector('b').textContent=value+'%'});
  const days=['SEG','TER','QUA','QUI','SEX','SÁB','DOM'],today=(new Date().getDay()+6)%7;weekChart.innerHTML=days.map((day,i)=>`<div class="bar-day ${i===today?'today':''}"><i style="height:${Math.max(5,(d.week[i]||0)*1.7)}px"></i><span>${day}</span></div>`).join('');
}

todayLabel.textContent=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
resetData.onclick=()=>{if(confirm('Deseja apagar o progresso salvo neste dispositivo?')){localStorage.removeItem('anytalk');location.reload()}};
const logoutLink=document.querySelector('.header-stats a[href="login.html"]');if(logoutLink)logoutLink.onclick=async e=>{e.preventDefault();try{await fetch('/api/logout',{method:'POST'})}finally{localStorage.removeItem('anytalk');location.href='login.html'}};

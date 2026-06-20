const Store = {
  get() { const d=JSON.parse(localStorage.getItem('anytalk') || '{"name":"Aluno","minutes":10,"xp":0,"streak":1,"completed":[],"week":[0,0,0,0,0,0,0]}');d.stats=d.stats||{correct:0,total:0,studyMinutes:0,conversations:0,wordsReviewed:0,skills:{speaking:25,listening:25,vocabulary:25,grammar:25}};return d; },
  set(data) { localStorage.setItem('anytalk', JSON.stringify(data)); },
  addXp(amount, activity) { const d=this.get(); if(!d.completed.includes(activity)){d.xp+=amount;d.completed.push(activity);const day=(new Date().getDay()+6)%7;d.week[day]=(d.week[day]||0)+amount;this.set(d);syncProgress(d);} return d; }
};
document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="css/extra.css">');
document.querySelectorAll('[data-speak]').forEach(b => b.addEventListener('click', () => speak(b.dataset.speak)));
function speak(text) { if ('speechSynthesis' in window) { speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.88;speechSynthesis.speak(u); } }
async function syncProgress(data){try{await fetch('/api/progress',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({xp:data.xp,completed:data.completed,week:data.week,stats:data.stats})})}catch{}}

const signup=document.getElementById('signupForm');
if(signup){
  const steps=[...document.querySelectorAll('.form-step')];
  nextStep.onclick=()=>{if(!signup.reportValidity())return;steps[0].classList.remove('active');steps[1].classList.add('active');formProgress.style.width='100%';stepLabel.textContent='2 de 2'};
  prevStep.onclick=()=>{steps[1].classList.remove('active');steps[0].classList.add('active');formProgress.style.width='50%';stepLabel.textContent='1 de 2'};
  signup.onsubmit=async e=>{e.preventDefault();signupError.textContent='Criando sua conta...';const payload={name:document.getElementById('name').value.trim(),email:document.getElementById('email').value.trim(),password:document.getElementById('password').value,goal:document.getElementById('goal').value,minutes:Number(document.querySelector('[name=minutes]:checked').value)};try{const response=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error);Store.set({...Store.get(),...result.user});location.href='dashboard.html'}catch(error){signupError.textContent=error.message||'Não foi possível criar a conta.'}};
}
const login=document.getElementById('loginForm');
if(login)login.onsubmit=async e=>{e.preventDefault();loginError.textContent='Entrando...';try{const response=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:loginEmail.value.trim(),password:loginPassword.value})});const result=await response.json();if(!response.ok)throw new Error(result.error);Store.set({...Store.get(),...result.user});location.href='dashboard.html'}catch(error){loginError.textContent=error.message||'Não foi possível entrar.'}};
const demo=document.getElementById('demoLogin');if(demo)demo.onclick=()=>location.href='dashboard.html';

const questions=[
  {type:'choice',skill:'grammar',label:'COMPLETE A FRASE',title:'Como você pediria um café?',prompt:"I'd ___ a cappuccino, please.",options:['like','wanting','take','need'],correct:'like',tip:'“I’d like...” é uma forma natural e educada de fazer um pedido.'},
  {type:'listen',skill:'listening',label:'TREINE SEU OUVIDO',title:'O que você ouviu?',speech:'Could I have the menu, please?',options:['Posso ver o cardápio, por favor?','A conta, por favor.','Você tem café?','Onde fica a mesa?'],correct:'Posso ver o cardápio, por favor?',tip:'“Could I have...” é uma estrutura comum para pedidos educados.'},
  {type:'choice',skill:'grammar',label:'ESCOLHA A RESPOSTA',title:'O atendente pergunta “Anything else?”',prompt:'Qual resposta encerra o pedido?',options:["That's all, thank you.",'I am all.','No want.','Finish now.'],correct:"That's all, thank you.",tip:'“That’s all” significa “é só isso” e soa natural nesse contexto.'},
  {type:'conversation',skill:'speaking',label:'CONVERSAÇÃO COM IA',title:'Pratique em uma situação real'},
  {type:'choice',skill:'grammar',label:'ÚLTIMO DESAFIO',title:'Qual frase está mais natural?',prompt:'Você quer pedir a conta.',options:['Can I get the bill, please?','Give bill.','I want pay now.','Bring the payment.'],correct:'Can I get the bill, please?',tip:'“Can I get the bill, please?” é natural e educado.'}
];
let current=0,answered=false;
let conversationHistory=[{role:'assistant',content:'Hi there! Welcome to The Daily Bean. What can I get for you today?'}];
const content=document.getElementById('quizContent');
if(content)renderQuestion();

function renderQuestion(){
  answered=false;answerFooter.classList.remove('show');quizStep.textContent=`${current+1} de ${questions.length}`;quizBar.style.width=`${(current+1)/questions.length*100}%`;
  const q=questions[current];if(q.type==='conversation'){renderConversation();return}
  content.innerHTML=`<section class="quiz-card"><span class="eyebrow"><i></i>${q.label}</span><h1>${q.title}</h1><p>Escolha a melhor alternativa para continuar.</p><div class="prompt-card">${q.type==='listen'?`<button id="listenBtn" aria-label="Ouvir frase">♪</button><h2>Ouvir frase</h2><small>Você pode ouvir quantas vezes precisar</small>`:`<h2>${q.prompt}</h2>`}</div><div class="options">${q.options.map(o=>`<button class="option">${o}</button>`).join('')}</div></section>`;
  if(q.type==='listen')listenBtn.onclick=()=>speak(q.speech);
  document.querySelectorAll('.option').forEach(b=>b.onclick=()=>checkAnswer(b,q));
}

function recordActivity({correct=null,skill='grammar',minutes=.7,conversation=false,words=0}){
  const d=Store.get(),s=d.stats;s.studyMinutes=Math.round((s.studyMinutes+minutes)*10)/10;
  if(correct!==null){s.total++;if(correct)s.correct++}
  if(conversation)s.conversations++;
  if(words)s.wordsReviewed+=words;
  const delta=correct===false?1:correct===true?4:3;s.skills[skill]=Math.min(100,(s.skills[skill]||25)+delta);
  Store.set(d);syncProgress(d);
}

function checkAnswer(btn,q){
  if(answered)return;answered=true;const good=btn.textContent===q.correct;btn.classList.add(good?'selected':'wrong');
  if(!good)[...document.querySelectorAll('.option')].find(x=>x.textContent===q.correct).classList.add('selected');
  recordActivity({correct:good,skill:q.skill});feedbackIcon.textContent=good?'✓':'!';feedbackTitle.textContent=good?'Muito bem!':'Quase lá!';feedbackText.textContent=q.tip;answerFooter.classList.add('show');
}

if(content)continueBtn.onclick=()=>{if(current<questions.length-1){current++;renderQuestion()}else{Store.addXp(25,'conversation');content.innerHTML=`<section class="quiz-card"><span class="login-symbol">✓</span><h1>Prática concluída!</h1><p>Você ganhou 25 XP. Suas métricas de evolução já foram atualizadas.</p><a class="btn btn-primary" href="dashboard.html">Ver minha evolução →</a></section>`;answerFooter.classList.remove('show');quizBar.style.width='100%'}};

function renderConversation(){
  content.innerHTML=`<section class="quiz-card"><span class="eyebrow"><i></i>CONVERSAÇÃO COM IA</span><h1>Seu café, do seu jeito</h1><p>Fale ou escreva em inglês. O tutor corrige e mantém o contexto.</p><div class="conversation-card"><div class="scenario"><div><span>CENÁRIO</span><h2>Ordering at a coffee shop</h2></div><b class="ai-badge">✦ AI COACH</b></div><div class="conversation" id="conversation"><div class="bubble">${conversationHistory[0].content} <button class="speak" data-ai-speak aria-label="Ouvir resposta">♪</button></div></div><form class="chat-input" id="chatForm"><button type="button" id="micBtn" class="mic-btn" aria-label="Responder por voz">●</button><input id="chatMessage" autocomplete="off" placeholder="Fale ou escreva em inglês..."><button aria-label="Enviar resposta">➤</button></form><div class="voice-status" id="voiceStatus">Toque no microfone para conversar por voz.</div></div></section>`;
  document.querySelector('[data-ai-speak]').onclick=()=>speak(conversationHistory[0].content);chatForm.onsubmit=handleChat;micBtn.onclick=startVoice;
}

function startVoice(){
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){voiceStatus.textContent='Seu navegador não oferece reconhecimento de voz. Você ainda pode escrever.';return}
  const recognition=new Recognition();recognition.lang='en-US';recognition.interimResults=false;recognition.maxAlternatives=1;
  micBtn.classList.add('recording');voiceStatus.textContent='Ouvindo... fale em inglês.';
  recognition.onresult=e=>{const result=e.results[0][0];chatMessage.value=result.transcript;voiceStatus.textContent=`Entendido com ${Math.round((result.confidence||.8)*100)}% de confiança.`;chatForm.requestSubmit()};
  recognition.onerror=()=>{voiceStatus.textContent='Não consegui entender. Tente novamente ou escreva sua resposta.'};
  recognition.onend=()=>micBtn.classList.remove('recording');recognition.start();
}

async function handleChat(e){
  e.preventDefault();const input=chatMessage,text=input.value.trim();if(!text)return;conversation.insertAdjacentHTML('beforeend',`<div class="bubble me">${escapeHtml(text)}</div>`);input.value='';input.disabled=true;conversationHistory.push({role:'user',content:text});
  let review;try{const response=await fetch('/api/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:conversationHistory.slice(-8),scenario:'coffee shop',level:'A2'})});if(!response.ok)throw new Error();review=await response.json()}catch{review=coachReply(text)}
  input.disabled=false;conversationHistory.push({role:'assistant',content:review.reply});conversation.insertAdjacentHTML('beforeend',`${review.note?`<div class="coach-note">✦ <b>Dica do coach:</b> ${escapeHtml(review.note)}</div>`:''}<div class="bubble">${escapeHtml(review.reply)} <button class="speak reply-speak" aria-label="Ouvir resposta">♪</button></div>`);document.querySelectorAll('.reply-speak').forEach(b=>b.onclick=()=>speak(review.reply));speak(review.reply);conversation.scrollTop=conversation.scrollHeight;
  if(!answered){answered=true;recordActivity({skill:'speaking',minutes:2,conversation:true});feedbackTitle.textContent='Conversa concluída!';feedbackText.textContent='Seu desempenho foi registrado no dashboard.';answerFooter.classList.add('show')}input.focus();
}

function coachReply(text){const t=text.toLowerCase();if(t.includes('i want'))return{note:'Para soar mais educado, prefira “I’d like...” em vez de “I want...”.',reply:'Of course! What size would you like?'};if(t.includes('like')||t.includes('have')||t.includes('get'))return{note:'Ótima estrutura para fazer um pedido. Soou natural!',reply:'Great choice! Would you like anything to eat with that?'};return{note:'Boa tentativa. Uma resposta possível seria: “I’d like a cappuccino, please.”',reply:'Sure! And what size would you like?'}}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}

const flash=document.getElementById('flashcard');
if(flash){
  const words=[['EXPRESSÃO',"How's it going?",'Como estão as coisas?',"Hey, how's it going?",'Cumprimento informal muito comum.'],['VERBO','To figure out','Descobrir / entender',"I'll figure it out.",'Usado quando você encontra uma solução.'],['EXPRESSÃO','Sounds good','Parece bom / Combinado','Sounds good to me!','Forma natural de concordar.'],['ADJETIVO','Worth it','Vale a pena','It was totally worth it.','Descreve algo que compensou o esforço.'],['PHRASAL VERB','Catch up','Colocar o papo em dia',"Let's catch up soon.",'Usado quando amigos voltam a conversar.']];let wi=0;vocabTotal.textContent=words.length;revealBtn.onclick=()=>flash.classList.add('flipped');wordSpeak.onclick=()=>speak(words[wi][1]);
  document.querySelectorAll('[data-score]').forEach(b=>b.onclick=()=>{recordActivity({correct:b.dataset.score!=='hard',skill:'vocabulary',minutes:.5,words:1});wi++;if(wi>=words.length){Store.addXp(15,'vocabulary');document.querySelector('.vocab-main').innerHTML=`<section class="quiz-card"><span class="login-symbol">✓</span><h1>Revisão concluída!</h1><p>Você revisou 5 palavras e ganhou 15 XP.</p><a class="btn btn-primary" href="dashboard.html">Ver minha evolução →</a></section>`;return}flash.classList.remove('flipped');setTimeout(()=>{const w=words[wi];wordType.textContent=w[0];wordEnglish.textContent=w[1];wordPt.textContent=w[2];wordExample.textContent=`“${w[3]}”`;wordTip.textContent=w[4];vocabIndex.textContent=wi+1;vocabBar.style.width=`${wi/words.length*100}%`},300)});
}

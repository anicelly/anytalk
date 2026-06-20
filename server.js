const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const sessions = new Map();
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
fs.mkdirSync(DATA_DIR, {recursive:true});
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');

function send(res,status,body,type='application/json; charset=utf-8',headers={}){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store',...headers});res.end(body)}
function readUsers(){try{return JSON.parse(fs.readFileSync(USERS_FILE,'utf8'))}catch{return[]}}
function saveUsers(users){fs.writeFileSync(USERS_FILE,JSON.stringify(users,null,2))}
function publicUser(user){const {passwordHash,salt,...safe}=user;return safe}
function hashPassword(password,salt){return crypto.scryptSync(password,salt,64).toString('hex')}
function sessionUser(req){const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('anytalk_session='))?.split('=')[1];const id=sessions.get(token);return {token,id}}
async function bodyJson(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>12000)throw new Error('large')}return JSON.parse(raw||'{}')}

async function register(req,res){
  let body;try{body=await bodyJson(req)}catch{return send(res,400,JSON.stringify({error:'Dados inválidos.'}))}
  const name=String(body.name||'').trim().slice(0,80),email=String(body.email||'').trim().toLowerCase().slice(0,160),password=String(body.password||'');
  if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||password.length<6)return send(res,400,JSON.stringify({error:'Preencha nome, e-mail válido e senha com 6 caracteres.'}));
  const users=readUsers();if(users.some(u=>u.email===email))return send(res,409,JSON.stringify({error:'Este e-mail já está cadastrado.'}));
  const salt=crypto.randomBytes(16).toString('hex');
  const user={id:crypto.randomUUID(),name,email,passwordHash:hashPassword(password,salt),salt,goal:String(body.goal||''),minutes:Number(body.minutes)||10,xp:0,streak:1,completed:[],week:[0,0,0,0,0,0,0],words:0,stats:{correct:0,total:0,studyMinutes:0,conversations:0,wordsReviewed:0,skills:{speaking:25,listening:25,vocabulary:25,grammar:25}},createdAt:new Date().toISOString()};
  users.push(user);saveUsers(users);const token=crypto.randomBytes(32).toString('hex');sessions.set(token,user.id);
  return send(res,201,JSON.stringify({user:publicUser(user)}),'application/json; charset=utf-8',{'Set-Cookie':`anytalk_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`});
}

async function login(req,res){
  let body;try{body=await bodyJson(req)}catch{return send(res,400,JSON.stringify({error:'Dados inválidos.'}))}
  const email=String(body.email||'').trim().toLowerCase(),password=String(body.password||'');const user=readUsers().find(u=>u.email===email);
  if(!user)return send(res,401,JSON.stringify({error:'E-mail ou senha incorretos.'}));
  const supplied=Buffer.from(hashPassword(password,user.salt),'hex'),stored=Buffer.from(user.passwordHash,'hex');
  if(supplied.length!==stored.length||!crypto.timingSafeEqual(supplied,stored))return send(res,401,JSON.stringify({error:'E-mail ou senha incorretos.'}));
  const token=crypto.randomBytes(32).toString('hex');sessions.set(token,user.id);
  return send(res,200,JSON.stringify({user:publicUser(user)}),'application/json; charset=utf-8',{'Set-Cookie':`anytalk_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`});
}

function me(req,res){const {id}=sessionUser(req),user=readUsers().find(u=>u.id===id);if(!user)return send(res,401,JSON.stringify({error:'Não autenticado.'}));return send(res,200,JSON.stringify({user:publicUser(user)}))}
function logout(req,res){const {token}=sessionUser(req);if(token)sessions.delete(token);return send(res,200,JSON.stringify({ok:true}),'application/json; charset=utf-8',{'Set-Cookie':'anytalk_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'})}
async function progress(req,res){const {id}=sessionUser(req);if(!id)return send(res,401,JSON.stringify({error:'Não autenticado.'}));let body;try{body=await bodyJson(req)}catch{return send(res,400,JSON.stringify({error:'Dados inválidos.'}))}const users=readUsers(),user=users.find(u=>u.id===id);if(!user)return send(res,404,JSON.stringify({error:'Usuário não encontrado.'}));user.xp=Math.max(0,Number(body.xp)||0);user.completed=Array.isArray(body.completed)?body.completed.slice(0,50):user.completed;user.week=Array.isArray(body.week)?body.week.slice(0,7).map(Number):user.week;if(body.stats&&typeof body.stats==='object')user.stats=body.stats;user.words=Math.max(user.words||0,Number(user.stats?.wordsReviewed)||0);saveUsers(users);return send(res,200,JSON.stringify({user:publicUser(user)}))}

async function conversation(req,res){
  let body;try{body=await bodyJson(req)}catch{return send(res,400,JSON.stringify({error:'JSON inválido'}))}const message=String(body.message||'').trim().slice(0,800);if(!message)return send(res,400,JSON.stringify({error:'Mensagem obrigatória'}));if(!process.env.OPENAI_API_KEY)return send(res,503,JSON.stringify({error:'Tutor online não configurado'}));
  const instructions=`You are AnyTalk, a warm English conversation coach for a Brazilian learner at ${body.level||'A2'} level. Continue a realistic ${body.scenario||'daily life'} roleplay. Reply with strict JSON only: {"reply":"one short natural English response that continues the scene","note":"a concise correction or praise in Brazilian Portuguese"}. Do not translate the reply. Keep both fields under 240 characters.`;
  const history=Array.isArray(body.history)?body.history.slice(-8).map(x=>`${x.role==='assistant'?'Tutor':'Student'}: ${String(x.content||'').slice(0,400)}`).join('\n'):'';
  try{const api=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',instructions,input:`Conversation so far:\n${history}\nStudent's latest message: ${message}`,max_output_tokens:180})});if(!api.ok)throw new Error(`OpenAI ${api.status}`);const result=await api.json();const text=result.output?.flatMap(item=>item.content||[]).find(item=>item.type==='output_text')?.text;const parsed=JSON.parse(text);return send(res,200,JSON.stringify({reply:String(parsed.reply).slice(0,300),note:String(parsed.note).slice(0,300)}))}catch(error){console.error('[AnyTalk AI]',error.message);return send(res,502,JSON.stringify({error:'Tutor temporariamente indisponível'}))}
}

http.createServer(async(req,res)=>{
  if(req.method==='POST'&&req.url==='/api/register')return register(req,res);
  if(req.method==='POST'&&req.url==='/api/login')return login(req,res);
  if(req.method==='POST'&&req.url==='/api/logout')return logout(req,res);
  if(req.method==='GET'&&req.url==='/api/me')return me(req,res);
  if(req.method==='PATCH'&&req.url==='/api/progress')return progress(req,res);
  if(req.method==='POST'&&req.url==='/api/conversation')return conversation(req,res);
  if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,'Método não permitido','text/plain; charset=utf-8');
  const pathname=decodeURIComponent(req.url.split('?')[0]),requested=pathname==='/'?'/index.html':pathname,file=path.resolve(ROOT,'.'+requested);if(!file.startsWith(ROOT+path.sep))return send(res,403,'Acesso negado','text/plain; charset=utf-8');
  fs.readFile(file,(error,data)=>{if(error)return send(res,404,'Página não encontrada','text/plain; charset=utf-8');send(res,200,req.method==='HEAD'?'':data,types[path.extname(file)]||'application/octet-stream')});
}).listen(PORT,()=>console.log(`AnyTalk em http://localhost:${PORT}`));

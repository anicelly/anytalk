<div align="center">

# AnyTalk

### Inglês que sai do papel.

Uma plataforma de aprendizagem de inglês com conversação assistida por IA, prática por voz, trilhas personalizadas e acompanhamento real da evolução.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/docs/Web/JavaScript)
[![OpenAI](https://img.shields.io/badge/OpenAI-Responses_API-412991?logo=openai&logoColor=white)](https://platform.openai.com/docs/)
[![License](https://img.shields.io/badge/license-proprietary-102e45)](#licença)

[Conheça o projeto](#sobre-o-projeto) · [Executar localmente](#executando-localmente) · [Configurar IA](#ativando-o-tutor-com-ia) · [Roadmap](#roadmap)

</div>

---

## Sobre o projeto

O **AnyTalk** foi criado para transformar o estudo de inglês em uma rotina curta, prática e mensurável. Em vez de depender apenas de teoria, o aluno aprende em situações reais, recebe correções durante a conversa e acompanha a evolução de cada habilidade.

A experiência foi projetada para funcionar desde o primeiro acesso: o usuário cria sua conta, define seu objetivo e tempo disponível, recebe uma trilha diária e acumula progresso conforme pratica.

## Principais recursos

- **Conversação com IA:** diálogos contextualizados com correções em português e respostas naturais em inglês.
- **Prática por voz:** reconhecimento de fala pelo navegador e reprodução falada das respostas do tutor.
- **Coach local:** fallback inteligente que mantém a prática funcionando mesmo sem uma chave de API.
- **Trilhas diárias:** atividades curtas de conversação, escuta, gramática e vocabulário.
- **Repetição espaçada:** flashcards classificados por dificuldade para orientar as próximas revisões.
- **Dashboard individual:** XP, sequência, precisão, tempo estudado, palavras revisadas e domínio por habilidade.
- **Autenticação multiusuário:** cadastro, login, logout e progresso separado por aluno.
- **Design responsivo:** experiência adaptada para desktop, tablet e celular.

## Fluxo do aluno

```text
Cadastro → Plano personalizado → Missão diária → Prática com IA
    ↓                                                   ↓
Conta segura ← Dashboard de evolução ← Métricas reais ← Feedback
```

## Tecnologias

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Interface | HTML5 e CSS3 | Layout responsivo e experiência visual |
| Aplicação | JavaScript | Exercícios, voz, estado e métricas |
| Servidor | Node.js | Arquivos estáticos, autenticação e APIs |
| Inteligência artificial | OpenAI Responses API | Conversação contextual e feedback |
| Voz | Web Speech API | Reconhecimento e síntese de fala |
| Segurança | `crypto.scrypt` | Derivação segura de senhas com salt individual |
| Persistência atual | JSON local | Contas e progresso durante o desenvolvimento |

## Estrutura do projeto

```text
Anytalk/
├── index.html              # Landing page
├── cadastro.html           # Criação da conta e personalização
├── login.html              # Autenticação
├── dashboard.html          # Evolução e trilha diária
├── quiz.html               # Quiz, escuta e conversação
├── vocabulario.html        # Flashcards e repetição espaçada
├── server.js               # Servidor, autenticação e integração com IA
├── css/
│   ├── style.css           # Design system principal
│   ├── extra.css           # Componentes complementares
│   └── js/
│       ├── app.js          # Estado, cadastro e login
│       ├── dashboard.js    # Métricas e visualização do progresso
│       └── quiz.js         # Exercícios, voz e tutor inteligente
└── data/
    └── users.json          # Base local ignorada pelo Git
```

## Executando localmente

### Pré-requisitos

- [Node.js 18 ou superior](https://nodejs.org/)
- Navegador moderno, preferencialmente Chrome ou Edge para reconhecimento de voz

### Iniciar

```bash
git clone https://github.com/anicelly/anytalk.git
cd anytalk
node server.js
```

Acesse [http://localhost:4173](http://localhost:4173).

O projeto não exige instalação de dependências. Sem configuração adicional, o tutor utiliza o modo local.

## Ativando o tutor com IA

A chave deve existir somente no servidor. Nunca coloque credenciais nos arquivos HTML ou JavaScript do navegador.

### PowerShell

```powershell
$env:OPENAI_API_KEY="sua-chave"
$env:OPENAI_MODEL="gpt-4.1-mini"
node server.js
```

### Bash

```bash
export OPENAI_API_KEY="sua-chave"
export OPENAI_MODEL="gpt-4.1-mini"
node server.js
```

Variáveis disponíveis:

| Variável | Obrigatória | Padrão | Descrição |
|---|---:|---|---|
| `OPENAI_API_KEY` | Não | — | Ativa o tutor conectado à IA |
| `OPENAI_MODEL` | Não | `gpt-4.1-mini` | Modelo utilizado nas conversas |
| `PORT` | Não | `4173` | Porta HTTP do servidor |

## APIs internas

| Método | Rota | Função |
|---|---|---|
| `POST` | `/api/register` | Cria uma conta e inicia a sessão |
| `POST` | `/api/login` | Autentica o usuário |
| `POST` | `/api/logout` | Encerra a sessão |
| `GET` | `/api/me` | Retorna o usuário autenticado |
| `PATCH` | `/api/progress` | Salva métricas e progresso |
| `POST` | `/api/conversation` | Processa uma rodada da conversa com IA |

## Segurança

- Senhas derivadas com **scrypt** e salt aleatório individual.
- Comparação de hashes resistente a ataques de temporização.
- Sessão armazenada em cookie `HttpOnly` com `SameSite=Lax`.
- Chave da IA restrita ao servidor.
- Base de usuários e arquivos `.env` ignorados pelo Git.
- Limite de tamanho para payloads recebidos pela API.

> **Importante:** o armazenamento JSON e as sessões em memória são adequados para desenvolvimento e demonstração. Antes de disponibilizar o produto para usuários reais, migre a persistência para PostgreSQL, Redis ou serviços equivalentes.

## Publicação

O repositório contém duas partes:

1. **Frontend estático:** pode ser exibido no GitHub Pages para demonstração visual.
2. **Servidor Node.js:** necessário para cadastro, login, progresso compartilhado e IA. Deve ser hospedado em Render, Railway, Fly.io, VPS ou infraestrutura equivalente.

Publicar apenas no GitHub Pages não ativa autenticação nem conversação online.

## Roadmap

- [x] Landing page e onboarding
- [x] Cadastro, login e sessões
- [x] Dashboard individual
- [x] Quizzes e repetição espaçada
- [x] Conversação contextual com IA
- [x] Reconhecimento e síntese de voz
- [x] Métricas reais por habilidade
- [ ] PostgreSQL e sessões persistentes
- [ ] Recuperação e verificação de e-mail
- [ ] Avaliação de pronúncia por fonema
- [ ] Trilhas completas dos níveis A1 ao C2
- [ ] Painel administrativo
- [ ] Planos, limites de uso e pagamentos
- [ ] Aplicativo instalável PWA

## Status

O AnyTalk está em fase de **MVP funcional**. Os fluxos principais já estão implementados e o próximo marco é a infraestrutura de produção com banco gerenciado e deploy do backend.

## Autora

Desenvolvido por **Anicely Mariano**.

- GitHub: [@anicelly](https://github.com/anicelly)
- Repositório: [github.com/anicelly/anytalk](https://github.com/anicelly/anytalk)

## Licença

Este projeto é proprietário. O código não pode ser copiado, redistribuído ou comercializado sem autorização expressa da autora.

---

<div align="center">
  <strong>AnyTalk — aprenda, pratique e fale.</strong>
</div>

// Gera todas as imagens da página. Uso: node artes/gerar.js (precisa do playwright)
const {chromium}=require('playwright');const path=require('path');
const OUT=path.join(__dirname,'..','images');
const B='#1D4ED8',BD='#1E3A8A',G='#F59E0B',N='#172033';
const css=`*{box-sizing:border-box;margin:0;padding:0;font-family:Montserrat,sans-serif}body{color:${N};background:transparent}
.em{font-family:'Noto Color Emoji'}`;
const font='<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&display=block" rel="stylesheet">';

/* ---------- fichas 900x1272 ---------- */
const bloco=(ic,t,x)=>`<div class="b"><div class="ic em">${ic}</div><div><h4>${t}</h4><p>${x}</p></div></div>`;
const ficha=f=>`<style>
.pg{width:900px;height:1272px;background:#fff;padding:36px 40px 26px;display:flex;flex-direction:column}
.mod{align-self:center;background:#DBEAFE;color:${BD};font-weight:700;font-size:17px;padding:8px 24px;border-radius:99px}
h1{font-size:40px;font-weight:900;color:${B};text-align:center;margin:16px 0 14px;letter-spacing:-.02em}
.ln{border-top:4px dotted ${G};margin:0 60px 24px}
.main{display:grid;grid-template-columns:290px 1fr;gap:26px;flex:1}
.l{display:flex;flex-direction:column;justify-content:space-between}
.b{display:flex;gap:13px;padding-bottom:14px;border-bottom:2px solid #DBEAFE}.b:last-child{border:0}
.ic{width:46px;height:46px;border-radius:50%;background:#EFF6FF;flex:none;display:flex;align-items:center;justify-content:center;font-size:24px}
h4{font-size:21px;color:${BD};margin-bottom:4px;font-weight:800}.b p{font-size:20px;line-height:1.38}
.r{border:3px solid #BFDBFE;border-radius:24px;padding:24px;display:flex;flex-direction:column;background:#F8FBFF}
.r h3{font-size:22px;font-weight:800;text-align:center;margin-bottom:20px;line-height:1.3}
.r .v{flex:1;display:flex;flex-direction:column;gap:16px}.r .v>div{flex:1}
.ft{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:24px}
.ft div{border-radius:18px;padding:16px;border:2px solid}.ft h4{color:inherit}.ft p{font-size:18px;line-height:1.38;color:${N}}
.pe{font-size:14px;color:${BD};font-weight:700;margin-top:18px}</style>
<div class="pg"><div class="mod">${f.mod}</div><h1>${f.t}</h1><div class="ln"></div><div class="main"><div class="l">
${bloco('🎯','Objetivo',f.obj)}${bloco('🧰','Materiais',f.mat)}${bloco('📋','Preparação',f.prep)}${bloco('👉','Como aplicar',f.como)}</div>
<div class="r"><h3>${f.cab}</h3><div class="v">${f.v}</div></div></div>
<div class="ft"><div style="border-color:#86EFAC;color:#15803D"><h4>Adaptação</h4><p>${f.ad}</p></div><div style="border-color:#93C5FD;color:${B}"><h4>O que observar</h4><p>${f.ob}</p></div><div style="border-color:#FCD34D;color:#B45309"><h4>Cuidado</h4><p>${f.cu}</p></div></div>
<div class="pe">Atividades de Estimulação Cognitiva para Idosos</div></div>`;

const alvo=[2,7,11,13,20,24,29,33,38],outros=['●','■','▲','◆'];
const simbolos=`<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:12px;flex:1">${[...Array(42)].map((_,i)=>`<div style="display:flex;align-items:center;justify-content:center;font-size:48px;color:${BD};background:#fff;border-radius:12px;font-family:'DejaVu Sans'">${alvo.includes(i)?'★':outros[(i*7+(i>>2))%4]}</div>`).join('')}</div><p style="font-size:20px;font-weight:700;text-align:center;margin-top:18px">Quantas estrelas você encontrou? ______</p>`;
const feira=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;flex:1">${[['🍌','Banana'],['🍅','Tomate'],['🥚','Ovos'],['🥕','Cenoura'],['🍞','Pão'],['🧀','Queijo']].map(([e,n])=>`<div style="background:#fff;border:2px solid #DBEAFE;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><span class="em" style="font-size:80px;line-height:1.1">${e}</span><b style="font-size:23px">${n}</b></div>`).join('')}</div><p style="font-size:19px;font-weight:700;text-align:center;margin-top:18px">Agora cubra a página. De quais você se lembra?</p>`;
const prov=['Água mole em pedra dura, tanto bate até que','Quem não tem cão, caça com','De grão em grão, a galinha enche o','Mais vale um pássaro na mão do que dois','Quem canta, seus males'].map((x,i)=>`<div style="background:#fff;border:2px solid #DBEAFE;border-radius:16px;padding:17px 20px;display:flex;gap:16px;align-items:center"><b style="background:${G};color:#fff;border-radius:50%;width:38px;height:38px;flex:none;display:flex;align-items:center;justify-content:center;font-size:19px">${i+1}</b><p style="font-size:25px;font-weight:600;line-height:1.45">${x} ____________</p></div>`).join('');
const cafe=[['☕','Servir na xícara'],['🔥','Ferver a água'],['😋','Beber o café'],['💧','Colocar água na chaleira'],['🫗','Passar a água pelo pó no coador']].map(([e,t])=>`<div style="background:#fff;border:2px solid #DBEAFE;border-radius:18px;padding:14px 20px;display:flex;gap:18px;align-items:center"><span style="width:58px;height:58px;border:3px dashed ${B};border-radius:12px;flex:none"></span><span class="em" style="font-size:48px">${e}</span><b style="font-size:25px;line-height:1.3">${t}</b></div>`).join('');
const troco=[['🍞','Pão','R$ 6,00','R$ 10,00'],['🥛','Leite','R$ 5,00','R$ 20,00'],['🍎','Maçãs','R$ 8,00','R$ 10,00'],['🧴','Sabonete','R$ 3,00','R$ 5,00']].map(([e,n,p,q])=>`<div style="background:#fff;border:2px solid #DBEAFE;border-radius:18px;padding:15px 20px;display:flex;gap:20px;align-items:center"><span class="em" style="font-size:66px">${e}</span><div style="flex:1;font-size:24px;line-height:1.6"><b>${n}: ${p}</b><br>Pagou com <b style="color:${B}">${q}</b><br>Troco: R$ __________</div></div>`).join('');
const fichas=[
{mod:'Atenção e Percepção Visual',t:'Encontre as Estrelas',obj:'Estimular a atenção seletiva e a busca visual organizada.',mat:'Ficha impressa e lápis ou marca-texto.',prep:'Mesa bem iluminada e óculos, se a pessoa usar.',como:'Mostre a estrela como modelo. Peça para marcar todas, linha por linha, sem pressa.',cab:'Circule todas as estrelas ★',v:simbolos,ad:'Cubra metade da página e trabalhe uma parte por vez.',ob:'Organização da busca, omissões e tempo de atenção.',cu:'Não transforme em prova. Faça pausas quando houver cansaço.'},
{mod:'Memória',t:'Lista da Feira',obj:'Estimular a memória visual e a evocação de itens do dia a dia.',mat:'Ficha impressa e uma folha para cobrir as figuras.',prep:'Nomeiem juntos cada figura antes de começar.',como:'Observem por 1 minuto, cubra a página e converse por instantes. Depois, peça os itens.',cab:'Observe os itens da sacola',v:feira,ad:'Comece com 3 itens ou dê pistas, como “é uma fruta”.',ob:'Itens lembrados sozinho, com pista e repetidos.',cu:'Valorize cada acerto e evite insistir no que faltou.'},
{mod:'Linguagem',t:'Complete o Provérbio',obj:'Estimular a linguagem, o acesso às palavras e a memória afetiva.',mat:'Ficha impressa e lápis. Pode ser feita só falando.',prep:'Escolha um lugar tranquilo, sem TV ligada.',como:'Leia o começo em voz alta e espere a pessoa completar. Pergunte onde ela ouviu o ditado.',cab:'Como termina este ditado?',v:prov,ad:'Ofereça duas opções de final para a pessoa escolher.',ob:'Tempo de resposta, fluência e lembranças que surgem.',cu:'Aceite variações regionais do mesmo ditado.'},
{mod:'Funções Executivas',t:'Na Ordem Certa',obj:'Estimular o planejamento e a sequência de tarefas conhecidas.',mat:'Ficha impressa e lápis. Os passos também podem ser recortados.',prep:'Converse antes: “como o senhor ou a senhora faz café?”',como:'Leiam todos os passos. Peça para numerar de 1 a 5 na ordem em que acontecem.',cab:'Numere os passos para fazer um café',v:cafe,ad:'Use só 3 passos: o primeiro, o do meio e o último.',ob:'Planejamento, autocorreção e necessidade de ajuda.',cu:'Se fizer café de verdade, acompanhe o uso do fogo.'},
{mod:'Raciocínio e Cálculo',t:'Troco Certo',obj:'Estimular o cálculo simples em situações da vida diária.',mat:'Ficha e lápis. Notas de brinquedo são opcionais.',prep:'Separe as notas ou desenhe os valores em um papel.',como:'Simule a compra: diga o preço e o valor pago. Peça para calcular o troco.',cab:'Quanto você recebe de troco?',v:troco,ad:'Use valores menores ou conte com apoio das notas.',ob:'Estratégia usada, atenção aos valores e autonomia.',cu:'Respeite a escolaridade e a familiaridade com números.'}];

/* ---------- capa ---------- */
const areas=[['🧠','MEMÓRIA'],['🎯','ATENÇÃO'],['💬','LINGUAGEM'],['🧩','RACIOCÍNIO'],['🗓️','ORIENTAÇÃO']];
const capaFace=(w)=>`<div style="width:${w}px;height:${w*1.38}px;background:#FFFDF7;zoom:1;position:relative;overflow:hidden;text-align:center;color:${N}">
<div style="transform:scale(${w/500});transform-origin:0 0;width:500px;height:690px;padding:42px 30px 0;position:relative">
<p style="font-size:14px;font-weight:700;letter-spacing:.18em;color:${BD}">PRONTAS PARA APLICAR</p>
<p style="font-size:172px;font-weight:900;color:${B};letter-spacing:-.07em;line-height:.98;margin:10px 0 6px -14px">+150</p>
<p style="font-size:51px;font-weight:900;letter-spacing:-.02em;line-height:1">ATIVIDADES</p>
<p style="background:${B};color:#fff;font-weight:800;font-size:28px;line-height:1.18;border-radius:14px;padding:13px 6px;margin:16px 0">DE ESTIMULAÇÃO<br>COGNITIVA</p>
<p style="font-size:34px;font-weight:900;color:#B45309">PARA IDOSOS</p>
<div style="display:flex;justify-content:space-between;margin-top:28px">${areas.map(([e,t])=>`<div style="width:86px"><div class="em" style="font-size:36px">${e}</div><p style="font-size:10.5px;font-weight:800;margin-top:7px">${t}</p></div>`).join('')}</div>
<div style="position:absolute;left:0;right:0;bottom:0;height:62px;background:${G}"></div></div></div>`;
const peca=(c,s,r)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" style="transform:rotate(${r}deg);filter:drop-shadow(0 10px 8px rgba(23,32,51,.28))"><path fill="${c}" d="M10 28h25c-6-12 0-22 9-22s15 10 9 22h23v22c12-6 20 0 20 9s-8 15-20 9v26H52c6-12-1-19-8-19s-15 7-9 19H10z"/></svg>`;
const capa=`<div style="width:1000px;height:1000px;background:linear-gradient(155deg,#DBEAFE,#BFD6FB);position:relative;overflow:hidden">
<div style="position:absolute;left:0;right:0;bottom:0;height:190px;background:#A9C6F5"></div>
<div style="position:absolute;left:190px;bottom:92px;width:640px;height:46px;background:rgba(23,32,51,.35);filter:blur(22px)"></div>
<div style="position:absolute;left:196px;top:100px;width:44px;height:795px;background:linear-gradient(90deg,${BD},${B});transform:skewY(14deg);transform-origin:right"></div>
<div style="position:absolute;left:240px;top:100px;box-shadow:18px 18px 40px rgba(23,32,51,.25)">${capaFace(576)}</div>
<div style="position:absolute;left:70px;bottom:50px">${peca(G,190,-14)}</div><div style="position:absolute;left:225px;bottom:26px">${peca('#EF6351',130,22)}</div>
<div style="position:absolute;right:50px;bottom:48px">${peca('#22A06B',180,12)}</div></div>`;

/* ---------- bônus ---------- */
const bonus=(bg,t1,t2,papel)=>`<div style="width:900px;height:900px;background:${bg};position:relative;overflow:hidden;text-align:center;padding-top:58px;color:#fff">
<p style="font-size:62px;font-weight:900;line-height:1.06;letter-spacing:-.02em">${t1}</p><p style="font-size:35px;font-weight:800;margin-top:12px">${t2}</p>
<div style="position:absolute;left:110px;top:310px;width:680px;height:680px;background:#fff;color:${N};border-radius:26px 26px 0 0;box-shadow:0 24px 60px rgba(0,0,0,.35);padding:38px;text-align:left">${papel}</div></div>`;
const b1=bonus(`linear-gradient(150deg,${B},${BD})`,'Protocolo do<br>Engajamento','Para idosos que resistem às atividades',
[['👂','Acolher','Entenda o motivo da recusa'],['🔎','Descobrir','Encontre interesses e histórias'],['🧩','Adaptar','Ajuste a dificuldade e o tempo'],['🌱','Retomar','Volte com uma tarefa possível']].map(([e,a,b],i)=>`<div style="display:flex;align-items:center;gap:24px;margin-bottom:22px;background:#EFF6FF;border-radius:20px;padding:17px 24px"><span class="em" style="font-size:52px">${e}</span><div><b style="font-size:29px;color:${B}">${i+1}. ${a}</b><p style="font-size:22px;font-weight:600;margin-top:3px">${b}</p></div></div>`).join(''));
const b2=bonus('linear-gradient(150deg,#D97706,#B45309)','Guia de Observação<br>Cognitiva','Registro rápido e organizado',
`<div style="font-size:21px;font-weight:700;display:flex;gap:20px;margin-bottom:22px"><span>Nome: _________________</span><span>Data: ___/___/___</span></div><table style="width:100%;border-collapse:collapse;font-size:21px"><tr style="background:#B45309;color:#fff">${['Área','Sozinho','Com pista','Com ajuda'].map(x=>`<th style="padding:14px 8px">${x}</th>`).join('')}</tr>${['Memória','Atenção','Linguagem','Raciocínio','Orientação','Interação'].map((x,i)=>`<tr style="background:${i%2?'#FFFBEB':'#fff'}"><td style="padding:16px 12px;font-weight:700">${x}</td>${'<td style="text-align:center"><i style="display:inline-block;width:32px;height:32px;border:3px solid #D97706;border-radius:8px"></i></td>'.repeat(3)}</tr>`).join('')}</table>`);
const b3=bonus(`linear-gradient(150deg,#2563EB,${BD})`,'Planner Semanal','de Estimulação Cognitiva',
`<table style="width:100%;border-collapse:collapse;font-size:21px"><tr style="background:${B};color:#fff">${['Dia','Área','Atividade','✓'].map(x=>`<th style="padding:14px 8px">${x}</th>`).join('')}</tr>${[['SEG','🧠 Memória'],['TER','🎯 Atenção'],['QUA','💬 Linguagem'],['QUI','🧩 Raciocínio'],['SEX','🗓️ Orientação'],['SÁB','🎨 Livre'],['DOM','☕ Família']].map(([d,a],i)=>`<tr style="background:${i%2?'#EFF6FF':'#fff'}"><td style="padding:19px 12px;font-weight:900;color:${B}">${d}</td><td style="font-weight:700">${a.replace(/^(\S+) /,'<span class="em">$1</span> ')}</td><td><div style="border-bottom:2px solid #93C5FD;width:200px;height:24px"></div></td><td style="text-align:center"><i style="display:inline-block;width:30px;height:30px;border:3px solid ${B};border-radius:8px"></i></td></tr>`).join('')}</table>`);

/* ---------- mockup premium (fundo transparente) ---------- */
const tela=(w,h,cw)=>`<div style="width:${w}px;height:${h}px;background:linear-gradient(150deg,#DBEAFE,#93B9F5);display:flex;align-items:center;justify-content:center;border-radius:8px;overflow:hidden">${capaFace(cw)}</div>`;
const mock=`<div style="width:700px;height:700px;position:relative">
<div style="position:absolute;left:95px;top:40px;background:${N};padding:14px;border-radius:20px">${tela(482,326,212)}</div>
<div style="position:absolute;left:45px;top:394px;width:610px;height:22px;background:#94A3B8;border-radius:4px 4px 20px 20px"></div>
<div style="position:absolute;right:18px;top:150px;background:${N};padding:10px;border-radius:18px;border:3px solid #fff">${tela(170,246,150)}</div>
<div style="position:absolute;left:18px;top:200px;background:${N};padding:8px;border-radius:20px;border:3px solid #fff">${tela(100,198,92)}</div>
<div style="position:absolute;left:10px;right:10px;top:462px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${[['🌱','Protocolo do Engajamento',B],['📋','Guia de Observação','#D97706'],['🗓️','Planner Semanal',B]].map(([e,t,c])=>`<div style="border:5px solid ${c};border-radius:22px;background:#fff;padding:14px 8px;text-align:center;height:148px"><div class="em" style="font-size:44px">${e}</div><p style="font-weight:800;font-size:18px;line-height:1.2;margin-top:8px">${t}</p></div>`).join('')}</div>
<div style="position:absolute;left:190px;top:624px;width:320px;text-align:center;background:${G};color:${N};font-weight:900;font-size:36px;border-radius:99px;padding:8px">+3 BÔNUS</div></div>`;

(async()=>{const b=await chromium.launch();const run=async(n,w,h,html,png)=>{const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(font+`<style>${css}</style>`+html,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const over=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
await p.screenshot({path:path.join(OUT,n),...(png?{omitBackground:true}:{type:'jpeg',quality:86})});console.log(n,over.join('x'));await p.close()};
await run('capa-produto.jpg',1000,1000,capa);
for(let i=0;i<fichas.length;i++)await run(`ficha-${i+1}.jpg`,900,1272,ficha(fichas[i]));
await run('bonus-1-protocolo.jpg',900,900,b1);await run('bonus-2-guia-observacao.jpg',900,900,b2);await run('bonus-3-planner.jpg',900,900,b3);
await run('mockup-premium.png',700,700,mock,true);await b.close()})();

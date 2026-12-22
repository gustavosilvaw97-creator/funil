/* Funil de vendas OLLI: telas e gravação. As contas ficam em calc.js.
   Dados: leads/{id}, campanhas/{id}, resultados/{campanha}_{AAAA-MM}, config/geral */
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const { iso, dia, mais, num, soma, quadro, dentro, semAcento, div } = Calc;

const ETAPAS = { novo: 'Novo lead', contato: 'Em contato', visita: 'Visita e medição', proposta: 'Proposta enviada', negociacao: 'Negociação', fechado: 'Fechado', perdido: 'Perdido' };
const EK = Object.keys(ETAPAS), PLAT = { meta: 'Meta Ads', google: 'Google Ads' }, SIT = { planejada: 'Planejada', ativa: 'Ativa', pausada: 'Pausada', encerrada: 'Encerrada' };
const ORIG = ['WhatsApp', 'Instagram', 'Meta Ads', 'Google Ads', 'Indicação', 'Passou na frente', 'Site', 'Outro'];
const SERV = ['Fachada em ACM', 'Letra caixa', 'Letreiro com LED', 'Totem', 'Comunicação visual interna', 'Portal e porta em ACM', 'Projeto e render 3D'];
const NEG = ['emprego', 'vaga', 'curso', 'como fazer', 'passo a passo', 'grátis', 'usado', 'mercado livre', 'chapa avulsa', 'pdf'];
const MODELOS = [
  { t: 'Meta: conversas no WhatsApp', d: 'A pessoa toca no anúncio e já abre conversa com a OLLI. Bom para começar.', c: { plat: 'meta', nome: 'Conversas no WhatsApp', objetivo: 'Conversas no WhatsApp', destino: 'zap', publico: 'Donos e gerentes de comércio, clínicas, farmácias e escritórios, 25 a 60 anos.\nInteresses: pequenas empresas, empreendedorismo, reforma comercial, arquitetura.' } },
  { t: 'Meta: formulário de cadastro', d: 'A pessoa deixa nome e telefone sem sair do Instagram. Depois é só importar a lista aqui.', c: { plat: 'meta', nome: 'Formulário de orçamento', objetivo: 'Cadastros', destino: 'form', publico: 'Donos de comércio que vão abrir, reformar ou mudar de ponto, 25 a 60 anos.\nPerguntas do formulário: nome, WhatsApp, cidade, o que precisa, quando quer fazer.' } },
  { t: 'Meta: quem já viu a OLLI', d: 'Volta a aparecer para quem visitou o Instagram ou mandou mensagem e não fechou.', c: { plat: 'meta', nome: 'Remarketing Instagram', objetivo: 'Remarketing', destino: 'zap', publico: 'Quem interagiu com o Instagram da OLLI nos últimos 90 dias.\nQuem mandou mensagem e não fechou.\nExcluir: clientes que já fecharam.' } },
  { t: 'Google: quem está procurando fachada', d: 'Aparece na pesquisa quando alguém busca o serviço na região.', c: { plat: 'google', nome: 'Pesquisa fachada', objetivo: 'Pesquisa: pedidos de orçamento', destino: 'zap', palavras: '"fachada em acm"\n"fachada de loja"\n"letra caixa"\n"letreiro para loja"\n"letreiro de led"\n"comunicação visual"\n"placa para loja"\n[fachada acm orçamento]', negativas: NEG.join('\n') } },
  { t: 'Começar do zero', d: 'Campanha em branco.', c: { plat: 'meta', nome: 'Nova campanha', objetivo: '', destino: 'zap' } }];
const CHK = {
  meta: ['Forma de pagamento e limite de gasto conferidos na conta de anúncios', 'WhatsApp da OLLI ligado à página do Facebook', 'Cidades e raio conferidos', 'Verba por dia e data de término preenchidas', 'Fotos de obras feitas pela OLLI no anúncio', 'Mensagem pronta com o código da campanha', 'Publicada e aprovada pelo Meta'],
  google: ['Forma de pagamento e orçamento diário conferidos', 'Local marcado como “presença”, não “interesse”', 'Rede de Display desmarcada', 'Palavras negativas incluídas', 'Telefone adicionado ao anúncio', 'Clique no WhatsApp contando como conversão', 'Publicada e aprovada pelo Google'] };
const MSG = [
  ['Primeiro contato', n => `Olá, ${n}! Aqui é ${eu() || 'da equipe'}, da Oficina OLLI. Recebi seu contato sobre o orçamento. Me conta: qual é a cidade e o que você quer fazer na fachada?`],
  ['Pedir foto e medida', n => `${n}, para adiantar seu orçamento, consegue me mandar uma foto de frente da fachada e a largura e altura aproximadas?`],
  ['Marcar visita', n => `${n}, posso ir aí medir e conferir a estrutura. Qual dia e horário ficam melhores para você?`],
  ['Proposta enviada', n => `${n}, acabei de enviar a proposta da sua fachada. Dá uma olhada com calma, e qualquer dúvida me chama por aqui.`],
  ['Retomar conversa', n => `Oi, ${n}! Conseguiu ver a proposta? Se quiser ajustar material, tamanho ou prazo, eu refaço para você.`]];

let db = null, user = null, ia = null, baixa = null, leads = [], camps = [], res = [], cfg = {}, chegou = {}, pronto = false, dono = false;
let vista = 'painel', per = 'mes', camp = null, cur = null, etapaAlvo = null, imp = null, sujo = false;
const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v) } catch { return '' } };
const hoje = () => iso(new Date()), br = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '', curta = s => br(s).slice(0, 5);
const F0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }), F1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const R = (v, c) => v == null ? '–' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c || (v && Math.abs(v) < 100) ? 2 : 0, maximumFractionDigits: c || Math.abs(v) < 100 ? 2 : 0 }).format(v);
const pct = v => v == null ? '–' : F1.format(v * 100) + '%', vezes = v => v == null ? '–' : F1.format(v) + 'x', pl = (n, a, b) => F0.format(n) + ' ' + (n === 1 ? a : b);
const campo = v => v ? String(v).replace('.', ',') : '';
const eu = () => $('quem').value, equipe = () => cfg.equipe?.length ? cfg.equipe : [], lead = id => leads.find(l => l.id === id), campanha = id => camps.find(c => c.id === id);
const itensDe = id => res.filter(r => r.camp === id).flatMap(r => r.itens || []), todosItens = pred => camps.filter(pred || (() => true)).flatMap(c => itensDe(c.id));
const canal = l => campanha(l.camp) ? PLAT[campanha(l.camp).plat] : l.origem || 'Outro';
const zapN = t => { const d = Calc.tel(t); return d.length >= 10 ? '55' + d : '' };
const semId = ({ id, ...o }) => JSON.parse(JSON.stringify(o));
const opts = (o, v, vazio) => (vazio != null ? `<option value="">${esc(vazio)}</option>` : '') + (Array.isArray(o) ? o.map(x => [x, x]) : Object.entries(o)).map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const muda = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h } };
const mudaSel = (el, h) => { if (el._h !== h) { const v = el.value; el._h = h; el.innerHTML = h; if ([...el.options].some(o => o.value === v)) el.value = v } };

let tA;
function aviso(t, desf, rot) { const a = $('aviso'), b = a.lastElementChild; a.firstElementChild.textContent = t; b.hidden = !desf; b.textContent = rot || 'Desfazer'; b.onclick = () => { a.hidden = true; desf() }; const d = [...document.querySelectorAll('dialog[open]')].at(-1); (d || document.body).append(a); a.hidden = false; clearTimeout(tA); tA = setTimeout(() => a.hidden = true, desf ? 9000 : 6000) }
async function salva(f) {
  if (!db || !pronto) { aviso('O gerenciador ainda não conectou. Espere um pouco e tente de novo.'); return false }
  try { await f(); return true } catch (e) {
    aviso(e?.code === 'quota_exceeded' ? 'O gerenciador está cheio. Apague registros antigos para salvar novos.' : e?.code === 'invalid_argument' ? 'Não salvou. Seu acesso precisa ser de Editor.' : 'Não salvou. Confira a internet e tente de novo.'); return false }
}
/* em lote: um de cada vez, com uma nova tentativa se o banco pedir calma */
async function calma(f) { try { return await f() } catch (e) { if (e?.code !== 'resource_exhausted' && e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 2500)); return f() } }
async function copia(t) { try { await navigator.clipboard.writeText(t); aviso('Copiado.') } catch { aviso('Não consegui copiar. Selecione o texto e copie na mão.') } }
const reg = (l, txt) => ({ hist: [...(l.hist || []), { em: new Date().toISOString(), quem: eu() || 'Equipe', txt }].slice(-200) });

/* ---------- etapas ---------- */
function mudaDados(l, e, x = {}) {
  const i = Calc.ORD.indexOf(e), p = { etapa: e, ...reg(l, 'Passou para ' + ETAPAS[e] + (x.motivo ? ': ' + x.motivo : '') + (e === 'fechado' && x.valor ? ' por ' + R(x.valor) : '')) };
  p.max = e === 'perdido' ? Calc.alcance(l) : i; p.fechado = e === 'fechado' ? x.data || hoje() : ''; p.motivo = x.motivo || '';
  if (e === 'proposta') p.propEm = hoje(); if (x.valor != null) p.valor = x.valor; return p;
}
async function vai(l, e) {
  if (!l || !ETAPAS[e] || e === l.etapa) return;
  if (e === 'fechado' || e === 'perdido') { etapaAlvo = { l, e }; const f = e === 'fechado'; $('tEtapa').textContent = f ? 'Fechou com ' + l.nome : 'Perdeu ' + l.nome; $('eV').hidden = $('eD').hidden = !f; $('eM').hidden = f; $('eValor').value = campo(l.valor); $('eData').value = hoje(); return $('dEtapa').showModal() }
  const antes = semId(l);
  if (await salva(() => db.doc('leads/' + l.id).update(mudaDados(l, e)))) aviso(l.nome + ': ' + ETAPAS[e].toLowerCase() + '.', () => salva(() => db.doc('leads/' + l.id).set(antes)));
}
$('etapaForm').onsubmit = async ev => { ev.preventDefault(); const { l, e } = etapaAlvo, f = e === 'fechado', v = num($('eValor').value); if (f && !v) return aviso('Coloque o valor fechado, para o painel calcular o retorno.');
  if (await salva(() => db.doc('leads/' + l.id).update(mudaDados(l, e, f ? { valor: v, data: $('eData').value } : { motivo: $('eMotivo').value })))) { $('dEtapa').close(); aviso(f ? 'Venda registrada.' : 'Marcado como perdido.') } };

/* ---------- painel ---------- */
function alertas() {
  const h = hoje(), ag = Date.now(), a = [], b = (id, n) => `<button class="lk" data-lead="${esc(id)}">${esc(n)}</button>`, k = (id, n) => `<button class="lk" data-camp="${esc(id)}">${esc(n)}</button>`;
  for (const l of leads) { if (l.etapa === 'fechado' || l.etapa === 'perdido') continue; const px = l.prox?.data;
    const ult = Date.parse(l.hist?.at(-1)?.em || l.criado || 0), d = Math.floor((ag - ult) / 864e5);
    if (px && px < h) a.push([0, 'Atrasado', `${b(l.id, l.nome)}: ${esc(l.prox.txt || 'retorno')}, era ${curta(px)}`, 1]);
    else if (px === h) a.push([1, l.prox.hora || 'Hoje', `${b(l.id, l.nome)}: ${esc(l.prox.txt || 'retorno')}`]);
    else if (px) continue;
    else if (l.etapa === 'novo' && ag - ult > 36e5) a.push([0.5, d ? pl(d, 'dia', 'dias') : pl(Math.floor((ag - ult) / 36e5), 'hora', 'horas'), `${b(l.id, l.nome)} ainda não teve resposta`, 1]);
    else if (l.etapa === 'proposta' && d >= 3) a.push([2, pl(d, 'dia', 'dias'), `${b(l.id, l.nome)} está com a proposta e sem retorno`]);
    else if (l.etapa !== 'novo' && d >= 7) a.push([3, pl(d, 'dia', 'dias'), `${b(l.id, l.nome)} parou em ${ETAPAS[l.etapa]?.toLowerCase()}`]); }
  const de = mais(h, -13);
  for (const c of camps) if (c.status === 'ativa') { const it = itensDe(c.id), q = quadro(leads.filter(l => l.camp === c.id), it, de, h), u = it.map(i => i.fim).sort().at(-1);
    if (c.fim && c.fim < h) a.push([1.5, 'Campanha', `${k(c.id, c.nome)} passou da data de término e ainda está como ativa`]);
    if (q.gasto > 0 && !q.pagos) a.push([1.2, 'Campanha', `${k(c.id, c.nome)} gastou ${R(q.gasto)} em 14 dias e nenhum lead foi registrado`, 1]);
    else if (cfg.cpl && q.cpl > cfg.cpl) a.push([1.4, 'Campanha', `${k(c.id, c.nome)}: lead a ${R(q.cpl)}, acima do máximo de ${R(cfg.cpl)}`]);
    if (!u || dia(h) - dia(u) > 7) a.push([4, 'Campanha', `${k(c.id, c.nome)} está sem resultado lançado ${u ? 'desde ' + curta(u) : 'até agora'}`]) }
  const m = quadro([], todosItens(), h.slice(0, 8) + '01', h); if (cfg.verba && m.gasto >= cfg.verba * .9) a.push([1.1, 'Verba', `${R(m.gasto)} de ${R(cfg.verba)} já usados neste mês`]);
  return a.sort((x, y) => x[0] - y[0]);
}
const IC = { pessoa: '<circle cx="12" cy="8" r="3.8"/><path d="M4.500 20.500c.5-4.200 3.200-6 7.500-6s7 1.800 7.500 6"/>', verba: '<circle cx="12" cy="12" r="8.800"/><path d="M15 8.800c-.6-1.200-1.700-1.600-3-1.600-1.800 0-3 .9-3 2.300 0 3.200 6 1.500 6 4.900 0 1.500-1.300 2.400-3 2.400-1.500 0-2.700-.6-3.200-1.900M12 5.300v13.400"/>', alvo: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>', sobe: '<path d="M4 17l5.500-5.500 3.500 3.500L20 8M15 8h5v5"/>', mais: '<path d="M12 5v14M5 12h14"/>', mega: '<path d="M4 10v4.500h3.500L17 19V5.500L7.500 10zM7.500 14.500 9 20h2.600l-1-4M20 10.500v3.500"/>', baixa: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15"/>', gente: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.800 20c.4-3.800 2.800-5.600 6.200-5.600s5.800 1.800 6.200 5.600M15.600 5.400a3.400 3.400 0 0 1 0 6.300M17.600 14.800c2.100.6 3.300 2.300 3.600 5.200"/>', conversa: '<path d="M4 19.500 5.300 16A8 8 0 1 1 8.300 18.700z"/>', busca: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', foto: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.600"/><path d="M16.500 7.500h.01"/>' };
const ic = (n, c) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"${c ? ` style="--c:${c}"` : ''}>${IC[n]}</svg>`;
/* cor fixa por canal, sempre a mesma em todo lugar */
const CANAL = { WhatsApp: ['#1baf7a', 'conversa'], 'Google Ads': ['#c98500', 'busca'], 'Meta Ads': ['#3987e5', 'mega'], Instagram: ['#d55181', 'foto'], Indicação: ['#9085e9', 'gente'] }, corC = c => CANAL[c] || ['#7f8f89', 'pessoa'];
const CORE = { novo: '#3987e5', contato: '#1baf7a', visita: '#9085e9', proposta: '#c98500', negociacao: '#d55181', fechado: '#ffcc00', perdido: '#7f8f89' };
const FOTOS = [['Hotel Avenida', 'hotel', '50% 42%'], ['TV SOM', 'tvsom', '50% 6%'], ['IPASGO', 'ipasgo', '50% 0'], ['Onix Fiber', 'onix', '50% 45%']]; let foto = Math.max(0, FOTOS.findIndex(f => f[1] === guarda('fo.foto')));
function verFoto() { const [t, f, p] = FOTOS[foto], g = $('fotoI'); g.style.setProperty('--p', p); if (g.dataset.f !== f) { g.dataset.f = f; g.src = 'img/' + f + '.jpg'; g.alt = 'Projeto de fachada: ' + t } muda($('abas'), FOTOS.map(([t], i) => `<button type="button" data-foto="${i}" aria-pressed="${i === foto}">${t}</button>`).join('')) }
/* medidor em arco de 240 graus */
const arco = (p, cor, l1, l2, l3) => { const C = 2 * Math.PI * 74, L = C * 2 / 3, ang = (150 + 240 * p) * Math.PI / 180; return `<svg viewBox="0 0 180 146" role="img" aria-label="${esc(l1 + ' ' + l2)}"><g fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(150 90 88)"><circle cx="90" cy="88" r="74" stroke="#ffffff30" stroke-dasharray="${L} ${C}"/>${p > 0 ? `<circle cx="90" cy="88" r="74" stroke="${cor}" stroke-dasharray="${L * p} ${C}"/>` : ''}</g><circle cx="${90 + 74 * Math.cos(ang)}" cy="${88 + 74 * Math.sin(ang)}" r="8" fill="#fff"/><text x="90" y="70" font-size="13.500">${l3}</text><text x="90" y="98" font-size="${l1.length > 9 ? 22 : 28}" font-weight="700">${l1}</text><text x="90" y="119" font-size="13.500">${l2}</text></svg>` };
async function mudaVerba(d) { const a = cfg.verba || 0, n = Math.max(0, a + d); if (n === a || $('verba')._oc) return; $('verba')._oc = 1; if (await salva(() => db.doc('config/geral').set({ ...cfg, verba: n }))) aviso('Meta de verba do mês: ' + R(n) + '. Isso não muda o orçamento no Meta nem no Google.', () => salva(() => db.doc('config/geral').set({ ...cfg, verba: a }))); $('verba')._oc = 0 }
function painel() {
  const h = hoje(), [de, ate] = Calc.periodo(per, h), it = todosItens(), q = quadro(leads, it, de, ate), an = Calc.anterior(per, h), qa = an && quadro(leads, it, ...an), hr = new Date().getHours();
  $('oi').textContent = (hr < 5 || hr >= 18 ? 'Boa noite' : hr < 12 ? 'Bom dia' : 'Boa tarde') + ', ' + (eu() || 'equipe'); $('oiN').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('comeco').hidden = !!(leads.length || camps.length);
  muda($('comeco'), '<div class="comeco"><h2>Comece em três passos</h2><ol><li>Defina a verba e as metas do mês em Metas.</li><li>Crie a primeira campanha e publique no Meta ou no Google.</li><li>Cadastre cada pessoa que chamar, ou importe a lista do formulário.</li></ol><div class="fila escreve"><button class="am" data-a="novaCamp">Criar campanha</button><button data-a="novoLead">Cadastrar lead</button><a class="bt" href="#equipe">Definir metas</a></div></div>');
  const dif = (v, a, t) => { if (!a) return ''; const p = (v - a) / a; return Math.abs(p) < .005 ? `<small>igual ${t}</small>` : `<span class="${p > 0 ? 'sobe' : 'cai'}">${p > 0 ? 'Subiu' : 'Caiu'} ${F0.format(Math.abs(p) * 100)}%</span> <small>${t}</small>` };
  muda($('fat'), `<b class="g n">${R(q.fat)}</b><span>${pl(q.vendas, 'venda fechada', 'vendas fechadas')}</span> ${qa ? dif(q.fat, qa.fat, '') : ''}`);
  const alto = cfg.cpl && q.cpl > cfg.cpl; muda($('tres'), [['Investido', R(q.gasto)], ['Custo por lead', R(q.cpl), alto], ['Retorno', vezes(q.ret)]].map(([t, v, r]) => `<li>${t}<b class="n${r ? ' ruim' : ''}">${v}</b></li>`).join(''));
  /* meta e verba são sempre do mês corrente */
  const [m0, m1] = Calc.periodo('mes', h), qm = quadro(leads, it, m0, m1), mv = cfg.vendas || cfg.leads, fe = cfg.vendas ? qm.vendas : qm.leads, un = cfg.vendas ? 'vendas' : 'leads', p = mv ? Math.min(1, fe / mv) : 0;
  const wd = (new Date().getDay() + 6) % 7, seg = mais(h, -wd), sm = Array.from({ length: 8 }, (_, i) => { const s = mais(seg, (i - 7) * 7); return leads.filter(l => dentro(l.entrada, s, mais(s, 6))).length }), sx = Math.max(1, ...sm), pt = sm.map((n, i) => `${(i * 100 / 7).toFixed(1)} ${(46 - n / sx * 38).toFixed(1)}`).join(' L');
  muda($('meta'), `<div class="cb">${ic('alvo', '#ffcc00')}<span><b>Meta do mês</b><small>${mv ? un : 'ainda sem meta'}</small></span>${mv ? `<span class="tag">${F0.format(fe / mv * 100)}%</span>` : ''}</div><div class="med">${arco(p, '#ffcc00', F0.format(fe), mv ? 'de ' + F0.format(mv) : un, cfg.vendas ? 'Fechadas' : 'Entraram')}<div>${mv ? `<b>${fe >= mv ? 'Meta batida' : (mv - fe === 1 ? 'Falta 1' : 'Faltam ' + F0.format(mv - fe))}</b>` : '<a class="bt" href="#equipe">Definir</a>'}<svg viewBox="0 0 100 50" preserveAspectRatio="none" style="height:52px;margin:10px 0 2px" aria-hidden="true"><path d="M${pt} L100 50 L0 50z" fill="#ffcc00" opacity=".2"/><path d="M${pt}" fill="none" stroke="#ffcc00" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><small>leads em 8 semanas</small></div></div>`);
  const vb = cfg.verba || 0; muda($('verba'), `<div class="cb">${ic('verba', '#ffcc00')}<span><b>Verba do mês</b><small>anúncios</small></span>${vb ? `<span class="tag">${qm.gasto > vb ? 'Passou ' + R(qm.gasto - vb) : 'Sobram ' + R(vb - qm.gasto)}</span>` : ''}</div><div class="med"><button type="button" class="escreve" data-verba="-100" aria-label="Diminuir a meta de verba em 100 reais">−</button>${arco(vb ? Math.min(1, qm.gasto / vb) : 0, qm.gasto > vb && vb ? '#ff6f61' : '#ffcc00', R(qm.gasto), vb ? 'de ' + R(vb) : 'sem meta', 'Gasto')}<button type="button" class="escreve" data-verba="100" aria-label="Aumentar a meta de verba em 100 reais">+</button></div>`);
  /* foto com as etapas por cima */
  verFoto(); const ab = leads.filter(l => l.etapa !== 'fechado' && l.etapa !== 'perdido'), CURTO = { novo: 'Novos', contato: 'Em contato', visita: 'Visita', proposta: 'Proposta', negociacao: 'Negociação', fechado: 'Fechados' };
  muda($('nos'), Calc.ORD.map(e => `<button type="button" data-a="verFunil"><i class="n">${leads.filter(l => l.etapa === e).length}</i>${CURTO[e]}</button>`).join(''));
  const rp = q.funil[0] ? q.funil[1] / q.funil[0] : 0; muda($('resp'), `<b class="n">${F0.format(rp * 100)}%</b><div><i style="height:${rp * 100}%"></i></div><span>já res&shy;pondidos</span>`);
  muda($('base'), `<span><i></i>${pl(ab.length, 'lead aberto', 'leads abertos')}</span><button type="button" data-a="verFunil">Abrir funil</button>`);
  const noP = leads.filter(l => dentro(l.entrada, de, ate)), cs = [...Object.keys(CANAL), 'Outros'].map(c => { const f = noP.filter(l => c === 'Outros' ? !CANAL[canal(l)] : canal(l) === c); return [c, f.length, f.filter(l => l.etapa === 'fechado').length] });
  muda($('canal'), cs.map(([c, n, v]) => `<li style="--c:${corC(c)[0]}"><span class="ro">${ic(corC(c)[1], '#fff')}</span><b class="q n">${n}</b><p>${c}<small>${n ? F0.format(n / noP.length * 100) + '% dos leads, ' : ''}${pl(v, 'venda', 'vendas')}</small></p></li>`).join(''));
  const ds = Array.from({ length: 7 }, (_, i) => { const d = mais(h, i - 6); return [d, leads.filter(l => l.entrada === d).length] }), dx = Math.max(1, ...ds.map(d => d[1])), st = ds.reduce((a, d) => a + d[1], 0), sa = leads.filter(l => dentro(l.entrada, mais(h, -13), mais(h, -7))).length;
  muda($('sema'), `<div class="cb"><span><b>Leads em 7 dias</b></span><b class="n" style="font-size:30px;line-height:1">${st}</b></div><p style="min-height:28px">${dif(st, sa, 'sobre os 7 dias antes') || `<small>${sa ? '' : 'nenhum nos 7 dias antes'}</small>`}</p>`);
  muda($('dias'), ds.map(([d, n], i) => `<div class="${i === 6 ? 'hj' : ''}" title="${br(d)}: ${pl(n, 'lead', 'leads')}"><span><b class="n">${n}</b><i style="height:${n ? Math.max(8, Math.round(n / dx * 92)) : 3}px"></i></span>${i === 6 ? 'Hoje' : ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(d + 'T12:00').getDay()]}</div>`).join(''));
  const [ay, am] = h.split('-').map(Number), ms = Array.from({ length: 6 }, (_, i) => { const d = new Date(ay, am - 6 + i, 1), k = iso(d).slice(0, 7); return [d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), leads.filter(l => l.entrada?.startsWith(k)).length, leads.filter(l => l.etapa === 'fechado' && l.fechado?.startsWith(k)).length] }), mx = Math.max(1, ...ms.map(m => m[1]), ...ms.map(m => m[2]));
  muda($('mes'), ms.map(([t, l, v]) => `<section title="${t}: ${pl(l, 'lead', 'leads')}, ${pl(v, 'venda', 'vendas')}"><div>${[['', l], ['v', v]].map(([c, n]) => `<span class="n ${c}">${n}<i style="height:${n ? Math.max(6, Math.round(n / mx * 255)) : 2}px"></i></span>`).join('')}</div>${t}</section>`).join(''));
  $('anu').textContent = q.impr || q.cliq ? `Antes disso: ${F0.format(q.impr)} aparições e ${pl(Math.round(q.cliq), 'clique', 'cliques')} nos anúncios${q.ctr ? ' (CTR ' + pct(q.ctr) + ')' : ''}.` : 'A porcentagem mostra quantos passaram da etapa anterior.';
  const M = Math.max(1, q.funil[0]);
  muda($('fun'), Calc.ORD.map((e, i) => { const n = q.funil[i], a = q.funil[i - 1]; return `<li${n ? '' : ' class="z"'} title="${ETAPAS[e]}: ${n} de ${q.funil[0]} leads"><span>${i ? ETAPAS[e] : 'Leads'}</span><b class="n" style="width:${n / M * 100}%">${F0.format(n)}</b><span class="n">${i && a ? F0.format(n / a * 100) + '%' : ''}</span></li>` }).join(''));
  const a = alertas(); $('sinoN').hidden = !a.length; $('sinoN').textContent = a.length; muda($('fazer'), a.length ? a.slice(0, 6).map(x => `<li><b class="${x[3] ? 'ruim' : ''}">${esc(x[1])}</b><span>${x[2]}</span></li>`).join('') + (a.length > 6 ? `<li><b></b><span class="mut">E mais ${a.length - 6}. Resolva estes primeiro.</span></li>` : '') : `<li style="display:block" class="mut">${leads.length ? 'Nada pendente. Todos os leads têm próximo passo.' : 'Os lembretes de resposta e de verba aparecem aqui.'}</li>`);
  muda($('ult'), leads.slice(0, 6).map(l => { const c = canal(l); return `<li style="--c:${corC(c)[0]}"><span class="av">${ic(corC(c)[1])}</span><span><button class="lk" data-lead="${esc(l.id)}">${esc(l.nome)}</button><small>${esc([c, l.cidade].filter(Boolean).join(', '))}, ${curta(l.entrada)}${l.valor ? ', ' + R(l.valor) : ''}</small></span><span class="pil" style="--c:${CORE[l.etapa]}">${ETAPAS[l.etapa]}</span></li>` }).join('') || '<li style="display:block" class="mut">Quem entrar aparece aqui, com o canal e a etapa.</li>');
  const linha = (t, q, sem) => `<tr><td><b>${t}</b></td><td>${sem ? '–' : R(q.gasto)}</td><td>${sem ? '–' : F0.format(q.cliq)}</td><td>${q.leads}</td><td>${sem ? '–' : R(q.cpl)}</td><td>${q.vendas}</td><td>${R(q.fat)}</td><td>${sem ? '–' : vezes(q.ret)}</td></tr>`;
  muda($('canais'), ['meta', 'google'].map(p => linha(PLAT[p], quadro(leads.filter(l => campanha(l.camp)?.plat === p), todosItens(c => c.plat === p), de, ate))).join('') + linha('Sem campanha', quadro(leads.filter(l => !campanha(l.camp)), [], de, ate), 1)); rotula();
  $('blocoIa').hidden = !ia || !(leads.length || camps.length);
}
function rotula() { for (const t of document.querySelectorAll('.stack')) { const c = [...t.tHead.rows[0].cells].map(x => x.textContent); for (const r of t.tBodies[0].rows) [...r.cells].forEach((d, i) => { d.dataset.l = c[i] || '' }) } }

/* ---------- funil ---------- */
const passa = (l, b, o, r) => { const q = semAcento($(b).value); return (!q || semAcento([l.nome, l.cidade, l.servico, l.tel, l.email, l.obs].join(' ')).includes(q) || (/\d{4}/.test(q) && (l.tel || '').includes(q.replace(/\D/g, '')))) && (!$(o).value || canal(l) === $(o).value) && (!r || !$(r).value || l.resp === $(r).value) };
function cartao(l) {
  const px = l.prox, at = px?.data && px.data < hoje(), i = EK.indexOf(l.etapa), z = zapN(l.tel), c = campanha(l.camp);
  return `<article class="ct" draggable="true" data-id="${esc(l.id)}"><button class="lk" data-lead="${esc(l.id)}">${esc(l.nome)}</button>${l.cidade || l.servico ? `<span>${esc([l.servico, l.cidade].filter(Boolean).join(', '))}</span>` : ''}${l.valor ? `<span class="v n">${R(l.valor)}</span>` : ''}<span class="mut">${esc(c ? c.cod + ' ' + PLAT[c.plat] : canal(l))}${l.resp ? ', ' + esc(l.resp) : ''}</span>${l.etapa === 'perdido' && l.motivo ? `<span>${esc(l.motivo)}</span>` : px?.data && i < 5 ? `<span class="${at ? 'ruim' : ''}">${curta(px.data)}${px.hora ? ' ' + esc(px.hora) : ''}: ${esc(px.txt || 'retorno')}</span>` : ''}<div class="fila">${z ? `<a class="bt" target="_blank" rel="noopener" href="https://wa.me/${z}">WhatsApp</a>` : ''}${i < 5 ? `<button class="escreve" data-a="avanca" title="Passar para ${ETAPAS[EK[i + 1]]}">Avançar</button>` : ''}</div></article>`;
}
function funil() {
  const v = leads.filter(l => passa(l, 'fB', 'fO', 'fR')), lim = mais(hoje(), -60);
  muda($('quadro'), EK.map(e => { const t = v.filter(l => l.etapa === e).sort((a, b) => (a.prox?.data || '9').localeCompare(b.prox?.data || '9') || (b.entrada || '').localeCompare(a.entrada || '')), x = e === 'fechado' || e === 'perdido' ? t.filter(l => (l.fechado || l.hist?.at(-1)?.em || l.entrada || '') >= lim) : t, s = t.reduce((a, l) => a + (l.valor || 0), 0);
    return `<div class="col" data-e="${e}"><header><h3>${ETAPAS[e]}</h3><p class="n">${t.length}${s ? ', ' + R(s) : ''}</p></header>${x.slice(0, 60).map(cartao).join('') || `<p class="mut" style="font-size:14.5px">${t.length ? '' : 'Arraste um lead para cá.'}</p>`}${t.length > Math.min(60, x.length) ? `<p class="mut" style="font-size:14px">Mais ${t.length - Math.min(60, x.length)} em Contatos</p>` : ''}</div>` }).join(''));
}
let leva = null; const Q = $('quadro'), col = e => e.target.closest?.('.col');
Q.addEventListener('dragstart', e => { const c = e.target.closest?.('.ct'); if (!c || document.body.classList.contains('so-leitura')) return; leva = c.dataset.id; e.dataTransfer.setData('text/plain', leva); e.dataTransfer.effectAllowed = 'move'; c.classList.add('leva') });
Q.addEventListener('dragover', e => { const c = col(e); if (!c || !leva) return; e.preventDefault(); Q.querySelectorAll('.alvo').forEach(x => x !== c && x.classList.remove('alvo')); c.classList.add('alvo') });
const solta = () => { Q.querySelectorAll('.alvo,.leva').forEach(x => x.classList.remove('alvo', 'leva')) };
Q.addEventListener('drop', e => { const c = col(e); if (!c || !leva) return; e.preventDefault(); const l = lead(leva); leva = null; solta(); vai(l, c.dataset.e) });
Q.addEventListener('dragend', () => { leva = null; solta() });

/* ---------- contatos ---------- */
function contatos() {
  const v = leads.filter(l => passa(l, 'cB', 'cO') && (!$('cE').value || l.etapa === $('cE').value)).sort((a, b) => (b.entrada || '').localeCompare(a.entrada || ''));
  $('cN').textContent = pl(v.length, 'contato', 'contatos') + (v.length > 300 ? ', mostrando os 300 mais novos' : leads.length >= 1000 ? ' (os 1.000 mais novos)' : '');
  muda($('con'), v.slice(0, 300).map(l => `<tr><td><button class="lk" data-lead="${esc(l.id)}"><b>${esc(l.nome)}</b></button></td><td>${zapN(l.tel) ? `<a target="_blank" rel="noopener" href="https://wa.me/${zapN(l.tel)}">${esc(l.tel)}</a>` : esc(l.tel || l.email || '')}</td><td>${esc([l.cidade, l.servico].filter(Boolean).join(', '))}</td><td>${esc(canal(l))}</td><td><span class="pil" style="--c:${CORE[l.etapa]}">${ETAPAS[l.etapa]}</span></td><td>${l.valor ? R(l.valor) : ''}</td><td>${br(l.entrada)}</td></tr>`).join('') || `<tr><td colspan="7" style="text-align:start;padding-block:24px">${leads.length ? 'Nenhum contato combina com a busca.' : 'Nenhum contato ainda. Cadastre pelo botão Novo lead ou importe a lista do formulário do Meta.'}</td></tr>`); rotula();
}
const linhasCsv = () => leads.map(l => ({ Nome: l.nome, WhatsApp: l.tel || '', 'E-mail': l.email || '', Cidade: l.cidade || '', Serviço: l.servico || '', Origem: canal(l), Campanha: campanha(l.camp)?.nome || '', Etapa: ETAPAS[l.etapa], Valor: l.valor || '', Responsável: l.resp || '', Entrou: br(l.entrada), 'Próximo passo': l.prox?.data ? `${br(l.prox.data)} ${l.prox.txt || ''}` : '' }));
addEventListener('exporta', e => { if (vista === 'contatos') e.detail.setRows('#tCon', linhasCsv()) });

/* ---------- campanhas ---------- */
function campanhas() {
  $('listaCam').hidden = !!camp; $('detalhe').hidden = !camp; if (camp) return medir();
  const [de, ate] = Calc.periodo(per, hoje()), ord = Object.keys(SIT); let t = camps.map(c => [c, quadro(leads.filter(l => l.camp === c.id), itensDe(c.id), de, ate)]).sort((a, b) => ord.indexOf(a[0].status) - ord.indexOf(b[0].status) || b[1].gasto - a[1].gasto);
  $('tCam').hidden = !t.length;
  muda($('cam'), t.map(([c, q]) => `<tr><td><button class="lk" data-camp="${esc(c.id)}">${esc(c.nome)}</button><br><span class="mut">${esc(c.cod)}, ${PLAT[c.plat]}</span></td><td><span class="st ${c.status === 'ativa' ? 'ativa' : ''}">${SIT[c.status]}</span></td><td>${c.verba ? R(c.verba) : '–'}</td><td>${R(q.gasto)}</td><td>${F0.format(q.cliq)}</td><td>${pct(q.ctr)}</td><td>${q.leads}</td><td class="${cfg.cpl && q.cpl > cfg.cpl ? 'ruim' : ''}">${R(q.cpl)}</td><td>${q.vendas}</td><td>${vezes(q.ret)}</td></tr>`).join('')); rotula();
  muda($('camVazio'), t.length ? '' : '<div class="comeco"><h2>Monte a primeira campanha</h2><p>Escolha um modelo pronto para fachada, complete as cidades e a verba, e copie o plano para o Gerenciador do Meta ou para o Google Ads.</p><div class="escreve"><button class="pr" data-a="novaCamp">Nova campanha</button></div></div>');
}
const CF = { kNome: 'nome', kPlat: 'plat', kStatus: 'status', kObj: 'objetivo', kServ: 'servico', kIni: 'ini', kFim: 'fim', kCid: 'cidades', kPub: 'publico', kTit: 'titulos', kTxt: 'textos', kPal: 'palavras', kNeg: 'negativas', kDest: 'destino', kSite: 'site' };
function abreCamp(id) { const c = campanha(id); if (!c) return; camp = id; for (const [k, f] of Object.entries(CF)) $(k).value = c[f] || ''; $('kVerba').value = campo(c.verba); $('kRaio').value = campo(c.raio); for (const i of ['rIni', 'rFim', 'rGasto', 'rImpr', 'rCliq', 'rConv']) $(i).value = ''; sujo = false; $('sujo').textContent = ''; ajCamp(); mostra('campanhas'); scrollTo(0, 0) }
const lerCamp = () => { const o = Object.fromEntries(Object.entries(CF).map(([k, f]) => [f, $(k).value.trim()])); o.verba = num($('kVerba').value); o.raio = num($('kRaio').value); return o };
function ajCamp() {
  const g = $('kPlat').value === 'google'; $('campForm').className = 'f2 ' + $('kPlat').value; $('lSite').hidden = $('kDest').value !== 'site';
  const lim = (i, o, n, dica) => { const p = $(i).value.split('\n').map(s => s.trim()).filter(s => s.length > n); $(o).className = p.length ? 'lim' : ''; $(o).textContent = p.length ? `Passou de ${n} letras: “${p[0].slice(0, 40)}…” tem ${p[0].length}.` : dica };
  lim('kTit', 'lTit', g ? 30 : 40, g ? 'Até 15 títulos de 30 letras.' : 'O ideal é até 40 letras, para não cortar no celular.'); lim('kTxt', 'lTxt', g ? 90 : 125, g ? 'Até 4 descrições de 90 letras.' : 'As primeiras 125 letras aparecem sem tocar em “ver mais”.');
}
const msgAd = c => `Olá! Vi o anúncio da OLLI e quero um orçamento. (cód. ${c.cod})`;
const linkAd = c => { if (c.destino === 'site') { try { const u = new URL(c.site); u.searchParams.set('utm_source', c.plat); u.searchParams.set('utm_medium', 'cpc'); u.searchParams.set('utm_campaign', c.cod); return u.href } catch { return '' } } const z = zapN(cfg.zap); return z ? `https://wa.me/${z}?text=${encodeURIComponent(msgAd(c))}` : '' };
function medir() {
  const c = campanha(camp); if (!c) { camp = null; return campanhas() }
  $('dNome').textContent = c.nome; $('dSt').textContent = SIT[c.status]; $('dSt').className = 'st ' + (c.status === 'ativa' ? 'ativa' : '');
  muda($('chk'), CHK[c.plat].map((t, i) => `<label class="ck"><input type="checkbox" id="ck${i}" data-ck="${i}"${c.feito?.[c.plat + i] ? ' checked' : ''}><span>${t}</span></label>`).join(''));
  const g = $('abreGer'); g.href = c.plat === 'google' ? 'https://ads.google.com/' : 'https://adsmanager.facebook.com/'; g.textContent = c.plat === 'google' ? 'Abrir Google Ads' : 'Abrir Gerenciador do Meta';
  const lk = linkAd(c), dz = c.destino !== 'site' && c.destino !== 'form';
  muda($('rastro'), (dz ? `<p style="margin-bottom:10px">Quem vem deste anúncio chega com o código <b>${esc(c.cod)}</b> na mensagem. Ao cadastrar, escolha esta campanha.</p><p class="copia">${esc(msgAd(c))}</p>` : c.destino === 'form' ? '<p style="margin-bottom:10px">Baixe a lista do formulário no Meta e importe aqui. Quem já está cadastrado não entra repetido.</p>' : '') + (c.destino === 'form' ? '<button class="escreve" data-a="importar">Importar lista do formulário</button>' : lk ? `<p class="copia">${esc(lk)}</p><div class="fila">${dz ? '<button data-a="copiaMsg">Copiar mensagem</button>' : ''}<button data-a="copiaLink">Copiar link</button><button class="escreve" data-a="leadDaCamp">Cadastrar lead</button></div>` : `<p class="ruim">${c.destino === 'site' ? 'Preencha o endereço do site e salve.' : 'Coloque o WhatsApp da empresa em Equipe e metas para gerar o link.'}</p>`));
  const L = leads.filter(l => l.camp === c.id);
  muda($('leadsCamp'), L.slice(0, 12).map(l => `<li style="padding:9px 0;border-top:1px solid var(--line)"><button class="lk" data-lead="${esc(l.id)}">${esc(l.nome)}</button> <span class="mut">${ETAPAS[l.etapa]}, ${curta(l.entrada)}</span></li>`).join('') + (L.length > 12 ? `<li class="mut">Mais ${L.length - 12} em Contatos</li>` : ''));
  $('leadsCamp').style.marginTop = L.length ? '14px' : 0;
  const it = itensDe(c.id).sort((a, b) => b.ini.localeCompare(a.ini)), q = quadro(L, it, '2000-01-01', '2999-12-31');
  muda($('mini'), [['Investido', R(q.gasto)], ['Cliques', F0.format(q.cliq)], ['CTR', pct(q.ctr)], ['Custo por clique', R(q.cpc)], ['Leads aqui', q.leads], ['Custo por lead', R(q.cpl)], ['Vendas', q.vendas], ['Faturamento', R(q.fat)], ['Retorno', vezes(q.ret)]].map(([t, v]) => `<div><b class="n">${v}</b><span>${t}</span></div>`).join('') + (q.conv > q.leads ? `<p style="grid-column:1/-1">A plataforma contou ${F0.format(q.conv)} resultados e aqui há ${pl(q.leads, 'lead', 'leads')}. Confira se alguém ficou sem cadastro.</p>` : ''));
  muda($('resLista'), it.slice(0, 40).map(i => `<li class="fila" style="border-top:1px solid var(--line);padding:9px 0"><span class="n" style="margin-inline-end:auto">${curta(i.ini)}${i.fim !== i.ini ? ' a ' + curta(i.fim) : ''}: <b>${R(i.gasto, 1)}</b>, ${pl(i.cliq || 0, 'clique', 'cliques')}</span><button class="lk escreve" data-res="${i.ini}|${i.fim}">Apagar</button></li>`).join('') + (it.length > 40 ? `<li class="mut">Mais ${it.length - 40} lançamentos antigos</li>` : ''));
}
async function gravaItens(id, itens) {
  const m = {}; for (const i of itens) (m[i.ini.slice(0, 7)] ??= []).push(i);
  for (const r of res.filter(r => r.camp === id)) m[r.mes] ??= [];
  for (const [mes, l] of Object.entries(m)) { const a = res.find(r => r.camp === id && r.mes === mes); if (a ? JSON.stringify(a.itens) !== JSON.stringify(l) : l.length) { const d = db.doc(`resultados/${id}_${mes}`); await calma(() => l.length ? d.set({ camp: id, mes, itens: l }) : d.delete()) } }
}
$('campForm').addEventListener('input', () => { sujo = true; $('sujo').textContent = 'Alterações não salvas'; ajCamp() });
$('campForm').onsubmit = async e => { e.preventDefault(); const o = lerCamp(), c = campanha(camp); if (!c || !o.nome) return; if (o.fim && o.ini && o.fim < o.ini) return aviso('A data de término está antes do começo.');
  if (o.plat !== c.plat) o.cod = novoCod(o.plat); if (await salva(() => db.doc('campanhas/' + c.id).update(o))) { sujo = false; $('sujo').textContent = 'Tudo salvo'; aviso('Campanha salva.') } };
$('resForm').onsubmit = async e => { e.preventDefault(); const ini = $('rIni').value, fim = $('rFim').value || ini; if (fim < ini) return aviso('A data final está antes da inicial.');
  const j = Calc.junta(itensDe(camp), { ini, fim, gasto: num($('rGasto').value), impr: num($('rImpr').value), cliq: num($('rCliq').value), conv: num($('rConv').value) });
  if (!j.ok) return aviso(`Já existe um lançamento de ${curta(j.bate.ini)} a ${curta(j.bate.fim)} que cobre esses dias. Apague ele antes.`);
  if (await salva(() => gravaItens(camp, j.itens))) { $('resForm').reset(); aviso(j.trocou ? 'Lançado no lugar do que já havia nesses dias.' : 'Resultado lançado.') } };
const novoCod = p => { const L = p === 'google' ? 'G' : 'M', n = Math.max(0, ...camps.map(c => c.cod?.[0] === L ? +c.cod.slice(1) || 0 : 0)) + 1; return L + String(n).padStart(2, '0') };
const nasce = c => ({ status: 'planejada', cidades: '', verba: 0, raio: 0, servico: '', ini: '', fim: '', titulos: '', textos: '', publico: '', palavras: '', negativas: '', site: '', feito: {}, criado: new Date().toISOString(), ...c, cod: novoCod(c.plat) });
const plano = c => [['Campanha', c.nome + ' (' + c.cod + ')'], ['Plataforma', PLAT[c.plat]], ['Objetivo', c.objetivo], ['Serviço', c.servico], ['Verba por dia', c.verba ? R(c.verba, 1) : ''], ['Período', [br(c.ini), br(c.fim)].filter(Boolean).join(' a ')], ['Cidades', c.cidades + (c.raio ? `, raio de ${c.raio} km` : '')], ['Público', c.plat === 'meta' ? c.publico : ''], ['Títulos', c.titulos], ['Textos', c.textos], ['Palavras-chave', c.plat === 'google' ? c.palavras : ''], ['Palavras negativas', c.plat === 'google' ? c.negativas : ''], ['Mensagem do WhatsApp', c.destino === 'zap' ? msgAd(c) : ''], ['Link', c.destino === 'form' ? 'Formulário da plataforma' : linkAd(c)]].filter(x => x[1]).map(([a, b]) => String(b).includes('\n') ? a + ':\n' + b : a + ': ' + b).join('\n\n');

/* ---------- lead ---------- */
function abreLead(l, pre = {}) {
  cur = l?.id || null; const o = l || { etapa: 'novo', origem: 'WhatsApp', resp: eu(), ...pre };
  $('tLead').textContent = l ? l.nome : 'Novo lead'; $('lDel').hidden = $('lMais').hidden = !l; $('lDel').hidden = !l;
  for (const [i, f] of [['lNome', 'nome'], ['lTel', 'tel'], ['lEmail', 'email'], ['lCidade', 'cidade'], ['lServico', 'servico'], ['lObs', 'obs']]) $(i).value = o[f] || '';
  $('lCamp').innerHTML = opts(Object.fromEntries(camps.filter(c => c.status !== 'encerrada' || c.id === o.camp).map(c => [c.id, c.cod + ' ' + c.nome])), o.camp, 'Não veio de anúncio'); $('lOrigem').innerHTML = opts(ORIG, o.origem); $('lEtapa').innerHTML = opts(ETAPAS, o.etapa);
  $('lResp').innerHTML = opts([...new Set([...equipe(), o.resp].filter(Boolean))], o.resp, 'Ninguém ainda'); $('lValor').value = campo(o.valor); $('lEntrada').value = l ? o.entrada || '' : hoje();
  $('lPTxt').value = o.prox?.txt || ''; $('lPData').value = o.prox?.data || ''; $('lPHora').value = o.prox?.hora || ''; $('lNota').value = ''; $('lbOri').hidden = !!$('lCamp').value; if (l) extras(l); $('dLead').showModal(); if (l) $('dLead').focus(); $('dLead').scrollTop = 0;
}
function extras(l) {
  const z = zapN(l.tel), n = l.nome.split(' ')[0]; $('zapBloco').hidden = !z; if (z) muda($('zaps'), MSG.map(([t, f]) => `<a class="bt" target="_blank" rel="noopener" data-zap="${t}" href="https://wa.me/${z}?text=${encodeURIComponent(f(n))}">${t}</a>`).join(''));
  muda($('hist'), [...(l.hist || [])].reverse().map(h => { const d = new Date(h.em); return `<li>${esc(h.txt)}<small>${isNaN(d) ? '' : br(iso(d)) + ' às ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')}, ${esc(h.quem)}</small></li>` }).join('') || '<li class="mut">Nenhum registro ainda.</li>');
}
$('lCamp').onchange = () => $('lbOri').hidden = !!$('lCamp').value;
$('leadForm').onsubmit = async e => {
  e.preventDefault(); const l = lead(cur), c = campanha($('lCamp').value), o = { nome: $('lNome').value.trim(), tel: Calc.tel($('lTel').value), email: $('lEmail').value.trim(), cidade: $('lCidade').value.trim(), servico: $('lServico').value.trim(), camp: c?.id || '', origem: c ? PLAT[c.plat] : $('lOrigem').value, valor: num($('lValor').value), resp: $('lResp').value, entrada: $('lEntrada').value || hoje(), obs: $('lObs').value.trim(), prox: { txt: $('lPTxt').value.trim(), data: $('lPData').value, hora: $('lPHora').value } };
  if (!o.nome) return; if (o.prox.txt && !o.prox.data) return aviso('Escolha o dia do próximo passo, para o painel lembrar.');
  const rep = !l && o.tel && leads.find(x => x.tel === o.tel); if (rep && !$('leadForm')._rep) { $('leadForm')._rep = 1; return aviso(`Esse WhatsApp já é de ${rep.nome}. Salve de novo se quiser cadastrar mesmo assim.`) } $('leadForm')._rep = 0;
  const et = $('lEtapa').value; let alvo;
  if (l) { if (!await salva(() => db.doc('leads/' + l.id).update(o))) return; alvo = { ...l, ...o } }
  else { const ref = db.collection('leads').doc(), n = { ...o, etapa: 'novo', max: 0, fechado: '', motivo: '', criado: new Date().toISOString() }; Object.assign(n, reg(n, 'Lead cadastrado' + (c ? ', campanha ' + c.cod : ''))); if (!await salva(() => ref.set(n))) return; alvo = { id: ref.id, ...n } }
  $('dLead').close(); aviso(l ? 'Lead atualizado.' : 'Lead cadastrado.'); if (et !== alvo.etapa) vai(alvo, et);
};
$('notaForm').onsubmit = async e => { e.preventDefault(); const l = lead(cur), t = $('lNota').value.trim(); if (!l || !t) return; if (await salva(() => db.doc('leads/' + l.id).update(reg(l, t)))) $('lNota').value = '' };

/* ---------- importar ---------- */
$('arq').onchange = async () => {
  const f = $('arq').files[0], el = $('impR'); imp = null; $('bImp').hidden = true; if (!f) return el.innerHTML = '';
  let r = {}; try { r = Calc.leArquivo(Calc.texto(await f.arrayBuffer())) } catch { }
  if (r.tipo === 'relatorio' && r.itens.length) {
    imp = r; r.nomes = [...new Set(r.itens.map(i => i.nome))]; const s = r.itens.reduce((a, i) => a + i.gasto, 0);
    el.innerHTML = `<p><b>Relatório do ${r.plat === 'meta' ? 'Meta' : 'Google'}</b>: ${pl(r.nomes.length, 'campanha', 'campanhas')}, ${R(s, 1)} no total.</p>` + (r.semData ? '<p>O arquivo não diz o período. Coloque as datas dele:</p><div class="f2"><label class="m">De<input type="date" id="iIni"></label><label class="m">Até<input type="date" id="iFim"></label></div>' : '') + r.nomes.map((n, i) => { const a = semAcento(n), c = camps.find(c => semAcento(c.nome) === a) || camps.find(c => c.cod && new RegExp('(^|\\W)' + c.cod.toLowerCase() + '(\\W|$)').test(a)); return `<div class="li"><span>${esc(n)}<br><small class="mut">${R(r.itens.filter(x => x.nome === n).reduce((a, x) => a + x.gasto, 0), 1)}</small></span><select id="im${i}" aria-label="Campanha para ${esc(n)}"><option value="+">Criar campanha</option><option value="">Não importar</option>${opts(Object.fromEntries(camps.map(c => [c.id, c.cod + ' ' + c.nome])), c?.id)}</select></div>` }).join('');
  } else if (r.tipo === 'pessoas' && r.pessoas.length) {
    imp = r; const v = new Set(); r.novos = r.pessoas.filter(p => { const k = p.tel || p.email; if (v.has(k) || leads.some(l => (p.ext && l.ext === p.ext) || (p.tel && l.tel === p.tel) || (!p.tel && p.email && l.email === p.email))) return false; v.add(k); return true });
    const nc = semAcento(r.pessoas.find(p => p.camp)?.camp), c = camps.find(c => semAcento(c.nome) === nc);
    el.innerHTML = `<p><b>Lista de pessoas</b>: ${pl(r.novos.length, 'contato novo', 'contatos novos')}${r.pessoas.length > r.novos.length ? ` e ${pl(r.pessoas.length - r.novos.length, 'repetido, que fica', 'repetidos, que ficam')} de fora` : ''}.</p>${r.novos.length ? `<p class="mut">${r.novos.slice(0, 5).map(p => esc(p.nome)).join(', ')}${r.novos.length > 5 ? '…' : ''}</p><label>De qual campanha vieram<select id="iCamp">${opts(Object.fromEntries(camps.map(c => [c.id, c.cod + ' ' + c.nome])), c?.id, 'Pelo nome que está no arquivo')}</select></label>` : ''}`;
    if (!r.novos.length) imp = null;
  } else el.innerHTML = `<p class="ruim">${r.tipo ? 'O arquivo foi lido, mas não tem nenhum resultado dentro.' : 'Não reconheci esse arquivo.'}</p><p>Para campanhas, o CSV precisa ter as colunas do nome da campanha e do valor usado ou custo. Para pessoas, nome e telefone ou e-mail. Se for Excel, salve como CSV antes.</p>`;
  $('bImp').hidden = !imp;
};
async function confirmaImp() {
  const b = $('bImp'); if (!imp || b.disabled) return; b.disabled = true; const r = imp; let fora = 0, feitos = 0;
  const ok = await salva(async () => {
    if (r.tipo === 'relatorio') {
      if (r.semData) { const a = $('iIni').value, z = $('iFim').value || a; if (!a || z < a) throw { code: 'datas' }; for (const i of r.itens) if (!i.ini) { i.ini = a; i.fim = z } }
      const dest = {}, extra = []; r.nomes.forEach((n, i) => dest[n] = $('im' + i).value);
      for (const n of r.nomes) if (dest[n] === '+') { const ref = db.collection('campanhas').doc(), c = nasce({ plat: r.plat, nome: n, objetivo: '', destino: 'zap', status: 'ativa' }); const k = +c.cod.slice(1) + extra.length; c.cod = c.cod[0] + String(k).padStart(2, '0'); extra.push(1); await calma(() => ref.set(c)); dest[n] = ref.id }
      for (const id of new Set(Object.values(dest))) { if (!id) continue; let it = itensDe(id); for (const { nome, ...i } of r.itens.filter(x => dest[x.nome] === id)) { const j = Calc.junta(it, i); if (j.ok) { it = j.itens; feitos++ } else fora++ } await gravaItens(id, it) }
    } else { const fixa = campanha($('iCamp').value); for (const p of r.novos) { const c = fixa || (p.camp && camps.find(c => semAcento(c.nome) === semAcento(p.camp))), n = { nome: p.nome.slice(0, 90), tel: p.tel, email: p.email, cidade: p.cidade, servico: p.servico, ext: p.ext, camp: c?.id || '', origem: c ? PLAT[c.plat] : p.origem || (p.camp ? 'Meta Ads' : 'Outro'), valor: 0, resp: '', obs: p.camp && !c ? 'Campanha no arquivo: ' + p.camp : '', prox: { txt: '', data: '', hora: '' }, entrada: p.entrada || hoje(), etapa: 'novo', max: 0, fechado: '', motivo: '', criado: new Date().toISOString() }; Object.assign(n, reg(n, 'Importado da planilha')); await calma(() => db.collection('leads').doc().set(n)); b.textContent = `Importando ${++feitos} de ${r.novos.length}` } }
  });
  b.disabled = false; b.textContent = 'Importar'; if (!ok) { if (r.semData && !$('iIni')?.value) aviso('Coloque o período do relatório.'); return }
  $('dImp').close(); aviso(r.tipo === 'relatorio' ? pl(feitos, 'resultado importado', 'resultados importados') + (fora ? `. ${pl(fora, 'ficou', 'ficaram')} de fora por já haver lançamento de período maior nesses dias.` : '.') : pl(feitos, 'contato importado.', 'contatos importados.'));
}

/* ---------- inteligência ---------- */
const erroIa = e => { if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) { ia = null; $('bEsc').hidden = $('blocoIa').hidden = true; return 'A IA não está liberada nesta conta. O resto funciona normal.' } return e?.code === 'rate_limited' ? 'O limite de uso da IA foi atingido. Tente mais tarde.' : 'A IA não respondeu agora. Tente de novo.' };
async function escrever() {
  const b = $('bEsc'), c = { ...campanha(camp), ...lerCamp() }, g = c.plat === 'google', id = camp; b.disabled = true; b.textContent = 'Escrevendo…';
  try {
    const r = await ia.json(`Você é redator de tráfego pago no Brasil. Escreva um anúncio para a Oficina OLLI, empresa de fachadas em Itapuranga, Goiás (ACM, letra caixa, letreiro com LED, totem, comunicação visual).\nPlataforma: ${PLAT[c.plat]}. Objetivo: ${c.objetivo || 'pedidos de orçamento'}. Serviço: ${c.servico || 'fachada em ACM'}. Cidades: ${c.cidades || 'Itapuranga e região'}. Público: ${c.publico || 'donos de comércio'}. Destino: ${c.destino === 'form' ? 'formulário' : c.destino === 'site' ? 'site' : 'WhatsApp'}.\nRegras: português do Brasil, frases curtas e concretas, sem exagero. Não invente preço, prazo, garantia, desconto, número de obras, depoimento nem anos de mercado. ${g ? 'Exatamente 10 títulos com no máximo 30 caracteres cada e 4 textos com no máximo 90 caracteres cada, contando espaços. Inclua 12 palavras-chave com correspondência no formato "frase" ou [exata] e 10 palavras negativas.' : '4 títulos com no máximo 40 caracteres e 3 textos com até 300 caracteres, cada um em uma única linha, com a ideia principal nas primeiras 125 letras.'}\nResponda só com JSON: {"titulos":["..."],"textos":["..."]${g ? ',"palavras":["..."],"negativas":["..."]' : ''}}`, { cache: false });
    if (camp !== id) return; const L = x => Array.isArray(x) ? x.map(s => String(s).replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n') : '', antes = ['kTit', 'kTxt', 'kPal', 'kNeg'].map(i => [i, $(i).value]);
    for (const [i, v] of [['kTit', L(r.titulos)], ['kTxt', L(r.textos)], ['kPal', g && L(r.palavras)], ['kNeg', g && L(r.negativas)]]) if (v) $(i).value = v;
    sujo = true; $('sujo').textContent = 'Alterações não salvas'; ajCamp(); aviso('Anúncio escrito. Confira antes de salvar.', () => { for (const [i, v] of antes) $(i).value = v; ajCamp() });
  } catch (e) { aviso(erroIa(e)) } finally { b.disabled = false; b.textContent = 'Escrever anúncio com IA' }
}
async function analise() {
  const b = $('bIa'), o = $('ia'), [de, ate] = Calc.periodo(per, hoje()), q = quadro(leads, todosItens(), de, ate), n = x => x == null ? null : Math.round(x * 100) / 100, r = q => ({ gasto: n(q.gasto), impressoes: n(q.impr), cliques: n(q.cliq), leads: q.leads, leadsDeAnuncio: q.pagos, custoPorLead: n(q.cpl), vendas: q.vendas, faturamento: n(q.fat), retorno: n(q.ret), funil: q.funil });
  const mot = {}; leads.filter(l => l.etapa === 'perdido' && dentro(l.entrada, de, ate)).forEach(l => mot[l.motivo || 'sem motivo'] = (mot[l.motivo || 'sem motivo'] || 0) + 1);
  b.disabled = true; o.hidden = false; o.textContent = 'Lendo os números…';
  try { await ia(`Você é gestor de tráfego e vendas de uma empresa de fachadas no interior de Goiás. Analise só com os dados abaixo. Escreva em português simples, sem markdown, no máximo 170 palavras: primeiro o que mais chama atenção, depois três ações para esta semana, cada uma em uma linha com o motivo. Se houver poucos dados para concluir, diga isso claramente e não force conclusão.\nfunil = quantos chegaram a [lead, contato, visita, proposta, negociação, fechado].\n${JSON.stringify({ periodo: [de, ate], metas: { verba: cfg.verba, leads: cfg.leads, vendas: cfg.vendas, custoMaximoPorLead: cfg.cpl }, total: r(q), motivosDePerda: mot, campanhas: camps.slice(0, 30).map(c => ({ nome: c.nome, canal: PLAT[c.plat], situacao: c.status, verbaDia: c.verba, ...r(quadro(leads.filter(l => l.camp === c.id), itensDe(c.id), de, ate)) })) })}`, { onText: ({ text }) => o.textContent = text }) }
  catch (e) { o.textContent = e.text || erroIa(e) } finally { b.disabled = false }
}

/* ---------- equipe ---------- */
function enche() { $('gVerba').value = campo(cfg.verba); $('gLeads').value = cfg.leads || ''; $('gVendas').value = cfg.vendas || ''; $('gCpl').value = campo(cfg.cpl); $('gZap').value = cfg.zap || ''; $('gEq').value = equipe().join('\n') }
$('cfgForm').oninput = () => $('cfgForm')._s = 1;
$('cfgForm').onsubmit = async e => { e.preventDefault(); const o = { verba: num($('gVerba').value), leads: num($('gLeads').value), vendas: num($('gVendas').value), cpl: num($('gCpl').value), zap: Calc.tel($('gZap').value), equipe: [...new Set($('gEq').value.split('\n').map(s => s.trim()).filter(Boolean))].slice(0, 20) }; if (await salva(() => db.doc('config/geral').set({ ...cfg, ...o }))) { $('cfgForm')._s = 0; aviso('Metas e equipe salvas.') } };

/* ---------- navegação e cliques ---------- */
const VISTAS = { painel, funil, contatos, campanhas, equipe: () => { if (!$('cfgForm')._s) enche() } };
function pinta() {
  if (!pronto) return; const o = opts([...new Set(leads.map(canal))].sort(), '', 'Toda origem'); mudaSel($('fO'), o); mudaSel($('cO'), o); mudaSel($('fR'), opts([...new Set([...equipe(), ...leads.map(l => l.resp)].filter(Boolean))], '', 'Todos'));
  mudaSel($('quem'), opts(equipe(), '', 'Quem é você?')); if (!$('quem').value) { const g = guarda('fo.quem'); if (equipe().includes(g)) $('quem').value = g; else if (dono && equipe().length) $('quem').value = equipe()[0] }
  VISTAS[vista](); const l = lead(cur); if ($('dLead').open && l) extras(l);
}
function mostra(v) { vista = VISTAS[v] ? v : 'painel'; if (location.hash !== '#' + vista && (location.hash || vista !== 'painel')) location.hash = vista; document.querySelectorAll('.vista').forEach(s => s.hidden = !pronto || s.id !== 'v-' + vista); document.querySelectorAll('#nav a').forEach(a => a.hash === '#' + vista ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); pinta() }
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== vista && VISTAS[v]) { mostra(v); scrollTo(0, 0) } });
$('nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a?.hash === '#campanhas' && vista === 'campanhas' && camp) { e.preventDefault(); sai() } });
function sai() { if (sujo) { sujo = false; return aviso('Há alterações não salvas. Clique em Voltar de novo para sair sem salvar.') } camp = null; pinta(); scrollTo(0, 0) }
for (const i of ['fB', 'fR', 'fO']) $(i).oninput = funil; for (const i of ['cB', 'cE', 'cO']) $(i).oninput = contatos;
$('cE').innerHTML = opts(ETAPAS, '', 'Toda etapa'); $('kStatus').innerHTML = opts(SIT); $('kPer').innerHTML = $('per').innerHTML; $('servs').innerHTML = SERV.map(s => `<option value="${s}">`).join('');
for (const i of ['per', 'kPer']) $(i).onchange = e => { per = $('per').value = $('kPer').value = e.target.value; guarda('fo.per', per); pinta() }; { const g = guarda('fo.per'); if ([...$('per').options].some(o => o.value === g)) per = $('per').value = $('kPer').value = g }
$('fBusca').onsubmit = e => { e.preventDefault(); $('cB').value = $('gB').value.trim(); $('cE').value = $('cO').value = ''; $('gB').value = ''; mostra('contatos'); scrollTo(0, 0) };
$('quem').onchange = () => { guarda('fo.quem', eu()); pinta() };
$('mod').innerHTML = MODELOS.map((m, i) => `<button type="button" data-mod="${i}"><b>${m.t}</b><small>${m.d}</small></button>`).join('');

document.addEventListener('click', e => { const w = e.target.closest('a[href^="https://wa.me/"]'); if (w) { e.preventDefault(); aviso('Na versão de verdade, aqui abre o WhatsApp do cliente com a mensagem pronta.') } }, true);
document.addEventListener('click', async e => {
  const z = e.target.closest('[data-zap]'); if (z) { const l = lead(cur); if (l && !document.body.classList.contains('so-leitura')) { await salva(() => db.doc('leads/' + l.id).update(reg(l, 'Abriu o WhatsApp: ' + z.dataset.zap.toLowerCase()))); if (l.etapa === 'novo') aviso('Mandou a mensagem?', () => { $('dLead').close(); vai(lead(l.id), 'contato') }, 'Passar para Em contato') } return }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lead) return abreLead(lead(d.lead)); if (d.camp) return abreCamp(d.camp);
  if (d.res) { const [i, f] = d.res.split('|'), id = camp, a = itensDe(id); if (await salva(() => gravaItens(id, a.filter(x => x.ini !== i || x.fim !== f)))) aviso('Lançamento apagado.', () => salva(() => gravaItens(id, a))); return }
  if (d.mod) { const m = MODELOS[d.mod].c, ref = db?.collection('campanhas').doc(), c = nasce({ cidades: 'Itapuranga, GO', ...m }); if (ref && await salva(() => ref.set(c))) { $('dMod').close(); if (!campanha(ref.id)) camps.push({ id: ref.id, ...c }); abreCamp(ref.id); aviso('Campanha criada. Complete a verba e as cidades.') } return }
  if (d.foto) { foto = +d.foto; guarda('fo.foto', FOTOS[foto][1]); return verFoto() } if (d.verba) return mudaVerba(+d.verba);
  const a = d.a; if (!a) return; const c = campanha(camp);
  if (a === 'fechar') return b.closest('dialog').close();
  if (a === 'novoLead') return abreLead(null); if (a === 'leadDaCamp') return abreLead(null, { camp });
  if (a === 'sino') { mostra('painel'); return $('pend').scrollIntoView({ block: 'center' }) }
  if (a === 'verFunil') { mostra('funil'); return scrollTo(0, 0) } if (a === 'novaCamp') return $('dMod').showModal(); if (a === 'voltaCamp') return sai();
  if (a === 'importar') { imp = null; $('arq').value = ''; $('impR').innerHTML = ''; $('bImp').hidden = true; return $('dImp').showModal() }
  if (a === 'confirmaImp') return confirmaImp(); if (a === 'escrever') return escrever(); if (a === 'analise') return analise();
  if (a === 'avanca') { const l = lead(b.closest('.ct').dataset.id); return vai(l, EK[EK.indexOf(l.etapa) + 1]) }
  if (a === 'copiaMsg') return copia(msgAd(c)); if (a === 'copiaLink') return copia(linkAd(c)); if (a === 'copiaPlano') return copia(plano({ ...c, ...lerCamp() }));
  if (a === 'apagaLead') { const l = lead(cur), o = semId(l); if (await salva(() => db.doc('leads/' + l.id).delete())) { $('dLead').close(); aviso(l.nome + ' foi apagado.', () => salva(() => db.doc('leads/' + l.id).set(o))) } return }
  if (a === 'apagaCamp') { const o = semId(c), id = c.id; if (await salva(() => db.doc('campanhas/' + id).delete())) { camp = null; sujo = false; pinta(); aviso(c.nome + ' foi apagada.', () => salva(() => db.doc('campanhas/' + id).set(o))) } return }
  if (a === 'exportar') { const L = linhasCsv(); if (!L.length) return aviso('Nenhum contato para baixar.'); const q = v => { v = String(v); if (/^[=+@-]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' }; try { await baixa.save({ filename: `contatos-olli-${hoje()}.csv`, data: '\ufeff' + [Object.keys(L[0]), ...L.map(Object.values)].map(r => r.map(q).join(';')).join('\r\n') }) } catch { } }
});
$('chk').addEventListener('change', e => { const i = e.target.dataset.ck, c = campanha(camp); if (i != null && c) salva(() => db.doc('campanhas/' + c.id).update({ feito: { [c.plat + i]: e.target.checked } })) });

/* ---------- dados ---------- */
(async () => {
  try { db = await base.use('db') } catch { }
  if (!db) return $('estado').textContent = 'Não consegui abrir a demonstração.';
  user = await base.use('user').catch(() => null); dono = (await user?.isOwner().catch(() => false)) ?? false; const pode = user ? await user.can('data.write').catch(() => null) : null;
  if (pode === false) { document.body.classList.add('so-leitura'); return $('estado').textContent = 'Seu acesso ainda não permite ver os leads. Peça para quem criou o gerenciador mudar seu acesso para Editor.' }
  const t = setTimeout(() => { if (!pronto) $('estado').textContent = 'Está demorando para carregar. Confira a internet.' }, 10000);
  const falha = () => { clearTimeout(t); $('estado').hidden = false; $('estado').textContent = 'Não consegui carregar os dados. Feche e abra de novo.' };
  const liga = (k, q, f) => q.onSnapshot(s => { if (s.metadata.fromCache && !chegou[k] && (s.empty || s.exists === false)) return; f(s); if (!s.metadata.fromCache) chegou[k] = 1; if (!pronto && ['l', 'c', 'r', 'g'].every(x => chegou[x])) { clearTimeout(t); pronto = true; $('estado').hidden = true; mostra(location.hash.slice(1) || 'painel'); volta() } else pinta() }, falha);
  const lista = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
  liga('l', db.collection('leads').orderBy('entrada', 'desc').limit(1000), s => leads = lista(s).map(l => ({ ...l, nome: String(l.nome || 'Sem nome'), etapa: ETAPAS[l.etapa] ? l.etapa : 'novo' })));
  liga('c', db.collection('campanhas').limit(500), s => camps = lista(s).map(c => ({ ...c, plat: PLAT[c.plat] ? c.plat : 'meta', status: SIT[c.status] ? c.status : 'planejada' }))); liga('r', db.collection('resultados').limit(1000), s => res = lista(s)); liga('g', db.doc('config/geral'), s => cfg = s.data() || {});
  
})();
setInterval(() => { if (pronto && vista === 'painel') painel() }, 60000);

/* o que estava sendo digitado volta depois de uma atualização da página */
const hot = window.base?.hot; let volto = null; const vals = r => [...r.querySelectorAll('input,select,textarea')].filter(x => x.id && x.type !== 'file').map(x => [x.id, x.type === 'checkbox' ? x.checked : x.value]);
hot?.snapshot(() => { const d = $('dLead').open ? $('dLead') : null; return { cur, camp, sujo, d: d ? vals($('leadForm')) : 0, k: camp && sujo ? vals($('campForm')) : 0, g: $('cfgForm')._s ? vals($('cfgForm')) : 0 } });
hot?.ready?.(d => { volto = d; if (pronto) volta() });
function volta() { const v = volto; volto = null; if (!v) return; const poe = l => { for (const [i, x] of l) if ($(i) && $(i).type !== 'checkbox') $(i).value = x }; if (v.camp && campanha(v.camp)) { abreCamp(v.camp); if (v.k) { poe(v.k); sujo = true; $('sujo').textContent = 'Alterações não salvas'; ajCamp() } } if (v.g) { $('cfgForm')._s = 1; poe(v.g) } if (v.d && (!v.cur || lead(v.cur))) { abreLead(lead(v.cur) || null); poe(v.d) } }
}

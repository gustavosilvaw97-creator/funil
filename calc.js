/* Contas e leitura de arquivos do Funil OLLI. Só funções puras, sem tocar na página. */
globalThis.Calc = (() => {
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const dia = s => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d) / 864e5 };
  const mais = (s, n) => new Date((dia(s) + n) * 864e5).toISOString().slice(0, 10);
  const semAcento = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  /* "R$ 1.234,56", "1234.56", "1.234" e "12,5" viram número */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let s = String(v ?? '').replace(/[^\d.,-]/g, '');
    if (!/\d/.test(s)) return 0;
    const v1 = s.lastIndexOf(','), p1 = s.lastIndexOf('.');
    if (v1 >= 0 && p1 >= 0) s = v1 > p1 ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (v1 >= 0) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MEN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function data(v) {
    const s = semAcento(v); let m;
    if ((m = s.match(/(\d{4})-(\d\d)-(\d\d)/))) return m[0];
    if ((m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return +m[2] > 12 ? `${m[3]}-${p2(m[1])}-${p2(m[2])}` : `${m[3]}-${p2(m[2])}-${p2(m[1])}`;
    if ((m = s.match(/(\d{1,2}) (?:de )?([a-z]{3})[a-z]*\.?,? (?:de )?(\d{4})/))) {
      let i = MES.indexOf(m[2]); if (i < 0) i = MEN.indexOf(m[2]);
      if (i >= 0) return `${m[3]}-${p2(i + 1)}-${p2(m[1])}`;
    }
    if ((m = s.match(/([a-z]{3})[a-z]* (\d{1,2}),? (\d{4})/))) { const i = MEN.indexOf(m[1]); if (i >= 0) return `${m[3]}-${p2(i + 1)}-${p2(m[2])}` }
    return '';
  }

  /* O Google e o Meta mandam em UTF-8 ou UTF-16 */
  function texto(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) }
  }

  function linhas(t) {
    t = t.replace(/^\ufeff/, '');
    const cab = t.split(/\r?\n/).slice(0, 6).join('\n');
    const sep = ['\t', ';', ','].map(c => [c, cab.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = []; let l = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += x }
      else if (x === '"' && !c) q = true;
      else if (x === sep) { l.push(c.trim()); c = '' }
      else if (x === '\n') { l.push(c.trim()); if (l.some(Boolean)) out.push(l); l = []; c = '' }
      else if (x !== '\r') c += x;
    }
    l.push(c.trim()); if (l.some(Boolean)) out.push(l);
    return out;
  }

  const COL = {
    camp: [/^nome da campanha$/, /^campanha$/, /^campaign( name)?$/, /^campaign_name$/],
    dia: [/^dia$/, /^day$/, /^date$/, /^data$/],
    ini: [/^inicio dos relatorios$/, /^reporting starts$/],
    fim: [/^termino dos relatorios$/, /^encerramento dos relatorios$/, /^fim dos relatorios$/, /^reporting ends$/],
    gasto: [/^valor usado/, /^valor gasto/, /^amount spent/, /^custo$/, /^cost$/, /^gasto$/, /^investimento$/],
    impr: [/^impressoes$/, /^impr\.?$/, /^impressions$/],
    cliq: [/^cliques no link$/, /^link clicks$/, /^cliques$/, /^clicks$/, /^cliques \(todos\)$/, /^clicks \(all\)$/],
    conv: [/^resultados$/, /^results$/, /^conversoes$/, /^conversions$/, /^leads$/]
  };
  const PES = {
    nome: [/^full_?\s?name$/, /^nome completo$/, /^nome$/, /^name$/, /^cliente$/, /^first_?\s?name$/],
    tel: [/^phone_?\s?number$/, /telefone/, /whats/, /celular/, /^phone/, /^user phone$/],
    email: [/e-?mail/], cidade: [/cidade/, /^city$/], camp: [/^campaign_?\s?name$/, /^campanha$/, /^nome da campanha$/],
    quando: [/^created_time$/, /^data/, /^date/, /entrou/, /lead submit time/], ext: [/^id$/, /^lead_?\s?id$/, /google key/, /gcl/],
    servico: [/servico/, /^service$/, /precisa/], origem: [/^origem$/], plat: [/^platform$/]
  };
  const acha = (cab, regs) => { for (const r of regs) { const i = cab.findIndex(c => r.test(c)); if (i >= 0) return i } return -1 };
  const mapa = (cab, m) => Object.fromEntries(Object.entries(m).map(([k, r]) => [k, acha(cab, r)]));

  /* Descobre se o arquivo é relatório de campanha ou lista de pessoas */
  function leArquivo(t) {
    const ls = linhas(t); let pi = '', pf = '';
    for (let i = 0; i < Math.min(ls.length, 12); i++) {
      const cab = ls[i].map(semAcento), a = mapa(cab, COL), b = mapa(cab, PES);
      if (a.camp >= 0 && a.gasto >= 0) return { tipo: 'relatorio', ...relatorio(ls.slice(i + 1), a, cab, pi, pf) };
      if (b.nome >= 0 && (b.tel >= 0 || b.email >= 0)) return { tipo: 'pessoas', pessoas: pessoas(ls.slice(i + 1), b) };
      const jt = ls[i].join(' '), faixa = jt.split(/ [-–—] /);
      if (faixa.length === 2 && data(faixa[0]) && data(faixa[1])) { pi = data(faixa[0]); pf = data(faixa[1]) }
      else if (data(jt) && !pi) pi = pf = data(jt);
    }
    return { tipo: '' };
  }
  function relatorio(ls, c, cab, pi, pf) {
    const soma = new Map(), plat = cab.some(x => /^(valor (usado|gasto)|amount spent|cliques no link|inicio dos relatorios|reporting)/.test(x)) ? 'meta' : 'google';
    let semData = false;
    for (const l of ls) {
      const nome = l[c.camp] || '';
      if (!nome || nome === '--' || /^total/i.test(l[0]) || /^total/i.test(nome)) continue;
      const v = k => c[k] >= 0 ? num(l[c[k]]) : 0;
      const d = c.dia >= 0 ? data(l[c.dia]) : '', a = c.ini >= 0 ? data(l[c.ini]) : '', b = c.fim >= 0 ? data(l[c.fim]) : '';
      const ini = d || a || pi, fim = d || b || a || pf || ini;
      if (!ini) semData = true;
      const k = nome + '|' + ini + '|' + fim, o = soma.get(k) || { nome, ini, fim, gasto: 0, impr: 0, cliq: 0, conv: 0 };
      for (const x of ['gasto', 'impr', 'cliq', 'conv']) o[x] = Math.round((o[x] + v(x)) * 100) / 100;
      soma.set(k, o);
    }
    return { plat, semData, itens: [...soma.values()].filter(o => o.gasto || o.impr || o.cliq || o.conv) };
  }
  const tel = s => { let d = String(s ?? '').replace(/\D/g, ''); if (d.length >= 12 && d.startsWith('55')) d = d.slice(2); return d.replace(/^0+/, '') };
  function pessoas(ls, c) {
    const v = (l, k) => c[k] >= 0 ? (l[c[k]] || '').trim() : '';
    return ls.map(l => ({ nome: v(l, 'nome'), tel: tel(v(l, 'tel')), email: v(l, 'email'), cidade: v(l, 'cidade'), camp: v(l, 'camp'), servico: v(l, 'servico'), origem: v(l, 'origem'), entrada: data(v(l, 'quando')), ext: v(l, 'ext') }))
      .filter(p => p.nome && !/^<test/i.test(p.nome) && (p.tel || p.email));
  }

  /* Junta um resultado novo nos que já existem, sem contar o mesmo dia duas vezes */
  function junta(itens, n) {
    const bate = itens.filter(i => i.ini <= n.fim && i.fim >= n.ini);
    if (bate.some(i => i.ini < n.ini || i.fim > n.fim)) return { ok: false, bate: bate.find(i => i.ini < n.ini || i.fim > n.fim) };
    return { ok: true, trocou: bate.length, itens: [...itens.filter(i => !bate.includes(i)), n].sort((a, b) => a.ini.localeCompare(b.ini)) };
  }

  /* Soma o que caiu no período. Um lançamento que cobre vários dias é dividido por igual entre eles. */
  function soma(itens, de, ate) {
    const t = { gasto: 0, impr: 0, cliq: 0, conv: 0 };
    for (const i of itens) {
      const a = i.ini > de ? i.ini : de, b = i.fim < ate ? i.fim : ate;
      if (a > b) continue;
      const f = (dia(b) - dia(a) + 1) / (dia(i.fim) - dia(i.ini) + 1);
      for (const k in t) t[k] += (i[k] || 0) * f;
    }
    return t;
  }

  const ORD = ['novo', 'contato', 'visita', 'proposta', 'negociacao', 'fechado'];
  const alcance = l => l.etapa === 'perdido' ? Math.max(0, l.max || 0) : Math.max(0, ORD.indexOf(l.etapa));
  const dentro = (d, de, ate) => !!d && d.slice(0, 10) >= de && d.slice(0, 10) <= ate;
  const div = (a, b) => b ? a / b : null;

  function quadro(leads, itens, de, ate) {
    const s = soma(itens, de, ate), ent = leads.filter(l => dentro(l.entrada, de, ate)), pagos = ent.filter(l => l.camp);
    const ven = leads.filter(l => l.etapa === 'fechado' && dentro(l.fechado, de, ate)), vp = ven.filter(l => l.camp);
    const val = a => a.reduce((x, l) => x + (l.valor || 0), 0);
    return { ...s, leads: ent.length, pagos: pagos.length, vendas: ven.length, vendasPagas: vp.length, fat: val(ven), fatPago: val(vp),
      cpl: div(s.gasto, pagos.length), cpv: div(s.gasto, vp.length), ret: div(val(vp), s.gasto), ctr: div(s.cliq, s.impr), cpc: div(s.gasto, s.cliq),
      funil: ORD.map((_, i) => ent.filter(l => alcance(l) >= i).length) };
  }

  function periodo(k, h) {
    const [a, m] = h.split('-').map(Number);
    if (k === 'mes') return [h.slice(0, 8) + '01', h];
    if (k === 'passado') { const f = mais(h.slice(0, 8) + '01', -1); return [f.slice(0, 8) + '01', f] }
    if (k === 'ano') return [a + '-01-01', h];
    if (k === 'tudo') return ['2000-01-01', '2999-12-31'];
    return [mais(h, 1 - Number(k)), h];
  }

  /* mesmo tamanho de período, logo antes: serve para dizer se subiu ou caiu */
  function anterior(k, h) {
    if (k === 'tudo' || k === 'ano') return null;
    const [de, ate] = periodo(k, h), fimAnt = mais(de, -1);
    if (k === 'mes') { const i = fimAnt.slice(0, 8) + '01', f = mais(i, dia(ate) - dia(de)); return [i, f > fimAnt ? fimAnt : f] }
    if (k === 'passado') return [fimAnt.slice(0, 8) + '01', fimAnt];
    return [mais(de, dia(de) - dia(ate) - 1), fimAnt];
  }

  return { anterior, iso, dia, mais, num, data, texto, linhas, leArquivo, junta, soma, quadro, periodo, alcance, tel, semAcento, dentro, ORD, div };
})();

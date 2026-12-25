/* Motor de Sistemas Prontos (v1). JavaScript puro, sem dependências e sem servidor.
 * Lê window.ZB_CONFIG (config.js) e monta o app: painel, cadastros com busca e filtro, agenda, kanban,
 * relatórios com gráfico, backup (JSON e CSV), impressão, tema claro/escuro, marca e PWA.
 * Os dados ficam no localStorage deste navegador. Todo texto do usuário entra por textContent. */
(function () {
  "use strict";
  var C = window.ZB_CONFIG;
  if (!C || !C.id || !Array.isArray(C.entidades)) {
    document.body.textContent = "config.js ausente ou inválido.";
    return;
  }
  var VERSAO = "1.0.0";
  var CHAVE = "lume-cloud:" + C.id;
  if (!window.LUME_CLOUD || !window.LUME_CLOUD.ready) return;
  var ENT = {};
  C.entidades.forEach(function (e) {
    e.campos.forEach(function (c) { c.ent = e.id; });
    e.mapa = {};
    e.campos.forEach(function (c) { e.mapa[c.id] = c; });
    if (!e.titulo) e.titulo = (e.campos.find(function (c) { return c.tipo === "texto"; }) || e.campos[0]).id;
    if (!e.colunas) e.colunas = e.campos.filter(function (c) { return c.tipo !== "longo" && c.tipo !== "itens"; }).slice(0, 5).map(function (c) { return c.id; });
    if (!e.filtros) e.filtros = e.campos.filter(function (c) { return c.tipo === "sel"; }).slice(0, 2).map(function (c) { return c.id; });
    if (e.periodo === undefined) {
      var d = e.campos.find(function (c) { return c.tipo === "data"; });
      e.periodo = d ? d.id : null;
    }
    ENT[e.id] = e;
  });

  /* ---------- utilidades ---------- */
  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "value" || k === "checked" || k === "disabled" || k === "selected" || k === "multiple") el[k] = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) anexar(el, arguments[i]);
    return el;
  }
  function anexar(el, k) {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) { k.forEach(function (x) { anexar(el, x); }); return; }
    if (typeof k === "string" || typeof k === "number") el.appendChild(document.createTextNode(String(k)));
    else el.appendChild(k);
  }
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === "text") el.textContent = attrs[k]; else el.setAttribute(k, String(attrs[k])); });
    for (var i = 2; i < arguments.length; i++) anexar(el, arguments[i]);
    return el;
  }
  var ICONES = {
    painel: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
    lista: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    agenda: "M4 5h16v16H4zM4 10h16M9 3v4M15 3v4",
    kanban: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
    relatorio: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    config: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.3-1.5.4-2-3-1-1 1.8h-2L9 3.5l-3 1 .4 2L5 8 3 7.8 2 11l2 1-.1 2-1.6 1.3 1.6 2.7 2-.6 1.6 1.2.3 2h3l.5-2 1.9-.6 1.6 1.3 2.4-2-.9-1.8.7-1.8 2-.5v-3z",
    mais: "M12 5v14M5 12h14",
    busca: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5",
    lixo: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    lapis: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    imprimir: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
    lua: "M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z",
    sol: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v3M12 20v3M4.2 4.2l2 2M17.8 17.8l2 2M1 12h3M20 12h3M4.2 19.8l2-2M17.8 6.2l2-2",
    menu: "M3 6h18M3 12h18M3 18h18",
    baixar: "M12 3v12M7 10l5 5 5-5M4 21h16",
    subir: "M12 21V9M7 14l5-5 5 5M4 3h16",
    esq: "M15 18l-6-6 6-6",
    dir: "M9 6l6 6-6 6",
    fechar: "M6 6l12 12M18 6L6 18",
    entregar: "M3 7l7-4 7 4v5M3 7v9l7 4M3 7l7 4 7-4M10 11v9M14 17h7M18 14l3 3-3 3",
  };
  function icone(nome, tam) {
    tam = tam || 20;
    return s("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, s("path", { d: ICONES[nome] || ICONES.lista }));
  }
  function novoRot(e) { return (e.fem ? "Nova " : "Novo ") + e.nome.toLowerCase(); }
  function semAcento(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  var fMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var fNum = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  function moeda(n) { return fMoeda.format(Number(n) || 0); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function somaDias(isoData, n) { var p = isoData.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return iso(d); }
  function dataBR(v) { if (!v || !/^\d{4}-\d{2}-\d{2}/.test(v)) return v || ""; var p = v.slice(0, 10).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function mesRotulo(chave) { var p = chave.split("-"); return MESES[+p[1] - 1] + "/" + p[0].slice(2); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function numBR(texto) {
    if (typeof texto === "number") return texto;
    var t = String(texto || "").replace(/R?\$/, "").trim().replace(/^([-+\u2212])\s*/, function (x, sinal) { return sinal === "+" ? "" : "-"; });
    if (!t) return null;
    if (t.replace(/\D/g, "").length > 15) return NaN; // além disso o navegador já arredonda
    // vírgula é sempre decimal; ponto é milhar só em grupos de três (1.000 = mil); ponto com 1 ou 2 casas (1.5) ou depois
    // de zero (0.500) é decimal; o resto é ambíguo ou não é número: NaN, que a tela mostra como erro
    if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(t) || (/^[+-]?\d*,\d*$/.test(t) && /\d/.test(t))) return Number(t.replace(/\./g, "").replace(",", "."));
    if (/^[+-]?(\d+|\d*\.\d{1,2}|0*\.\d+|\d+\.)$/.test(t)) return Number(t);
    return NaN;
  }
  /** Número com mais de 2 casas (o sistema guarda 2): vira erro, não arredonda calado. */
  function casasDemais(v) { var n = numBR(v); return n !== null && Math.abs(n * 100 - Math.round(n * 100)) > 1e-6; }
  /** Número gravado como a pessoa digita: vírgula decimal, sem ponto de milhar. */
  function numCampo(v) { return v === "" || v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v); }
  var toastTimer;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = h("div", { id: "toast", class: "toast", role: "status", "aria-live": "polite" }); document.body.appendChild(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function baixar(nome, conteudo, tipo) {
    var blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || "application/octet-stream" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: nome });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  function lerArquivo(arq, comoUrl) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { erro(r.error); };
      if (comoUrl === "bytes") r.readAsArrayBuffer(arq); else if (comoUrl) r.readAsDataURL(arq); else r.readAsText(arq, "utf-8");
    });
  }
  function slug(t) { return semAcento(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "sistema"; }

  /* ---------- estado e gravação ---------- */
  var LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  function estadoVazio() { return { v: 1, dados: {}, seq: {}, marca: {}, prefs: {}, hist: [], grav: 0 }; }
  function limparMarca(m) {
    var out = {};
    if (!m || typeof m !== "object") return out;
    ["nome", "sub", "telefone", "email", "endereco", "documento", "rodape"].forEach(function (k) {
      if (typeof m[k] === "string") out[k] = m[k].trim().slice(0, k === "rodape" || k === "endereco" ? 300 : 80);
    });
    if (typeof m.cor === "string" && /^#[0-9a-f]{6}$/i.test(m.cor)) out.cor = m.cor;
    if (typeof m.logo === "string" && m.logo.length < 600000 && LOGO_RE.test(m.logo)) out.logo = m.logo;
    return out;
  }
  function limparValor(c, v) {
    if (v === null || v === undefined || v === "") return c.tipo === "simnao" ? false : "";
    switch (c.tipo) {
      case "numero":
      case "moeda": { var n = typeof v === "number" ? v : numBR(v); return isFinite(n) && n !== null ? Math.round(n * 100) / 100 : ""; }
      case "simnao": return v === true || v === "true" || v === "Sim" || v === "sim" || v === 1;
      case "itens":
        if (!Array.isArray(v)) return [];
        return v.slice(0, 200).map(function (it) {
          var q = Number(it && it.q), val = Number(it && it.v);
          var li = { d: String((it && it.d) || "").slice(0, 200), q: isFinite(q) ? q : 0, v: isFinite(val) ? Math.round(val * 100) / 100 : 0 };
          if (c.vinculo && it && typeof it.p === "string" && /^[a-z0-9]{4,40}$/i.test(it.p)) li.p = it.p;
          return li;
        }).filter(function (it) { return it.d || it.v; });
      case "data": return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : "";
      case "hora": return /^\d{2}:\d{2}$/.test(String(v)) ? String(v) : "";
      case "sel": return c.opcoes.indexOf(String(v)) >= 0 ? String(v) : "";
      case "longo": return String(v).slice(0, 4000);
      default: return String(v).slice(0, 300);
    }
  }
  function limparRegistro(e, r) {
    if (!r || typeof r !== "object") return null;
    var out = { _id: typeof r._id === "string" && /^[a-z0-9]{4,40}$/i.test(r._id) ? r._id : novoId() };
    out._n = Number.isInteger(r._n) && r._n > 0 ? r._n : 0;
    out._criado = typeof r._criado === "string" ? r._criado.slice(0, 30) : new Date().toISOString();
    out._alterado = typeof r._alterado === "string" ? r._alterado.slice(0, 30) : out._criado;
    e.campos.forEach(function (c) {
      if (c.tipo === "calc") return;
      out[c.id] = limparValor(c, r[c.id]);
    });
    return out;
  }
  function normalizarEstado(s) {
    var out = estadoVazio();
    out.marca = limparMarca(s.marca);
    if (Array.isArray(s.hist)) out.hist = s.hist.filter(function (x) { return typeof x === "string" && /^[a-z0-9]{4,12}$/.test(x); }).slice(-HIST);
    if (Number.isInteger(s.grav) && s.grav > 0) out.grav = s.grav;
    if (s.prefs && typeof s.prefs === "object") {
      if (s.prefs.tema === "claro" || s.prefs.tema === "escuro") out.prefs.tema = s.prefs.tema;
      if (typeof s.prefs.ultimoBackup === "string") out.prefs.ultimoBackup = s.prefs.ultimoBackup.slice(0, 30);
    }
    C.entidades.forEach(function (e) {
      var lista = s.dados && Array.isArray(s.dados[e.id]) ? s.dados[e.id] : [];
      var vistos = {};
      out.dados[e.id] = lista.map(function (r) { return limparRegistro(e, r); }).filter(function (r) {
        if (!r || vistos[r._id]) return false;
        vistos[r._id] = 1;
        return true;
      });
      var max = 0;
      out.dados[e.id].forEach(function (r) { if (r._n > max) max = r._n; });
      out.dados[e.id].forEach(function (r) { if (!r._n) r._n = ++max; });
      out.seq[e.id] = Math.max(max, (s.seq && Number.isInteger(s.seq[e.id]) ? s.seq[e.id] : 0));
    });
    return out;
  }
  /* Extras 5 (22/12/2026): mais de uma aba no mesmo navegador e gravação que pode falhar. */
  var HIST = 120, CORRIDA = 10000, ESPACO = 5242880;
  var bruto = null, ilegivel = false, mudouFora = false, recentes = [], erroGravar = null, avisouEspaco = false;
  var NOVA = CHAVE + ":nova"; // "1" depois da primeira gravação desta versão (a anterior não conhece a chave); "aviso" até a pessoa tocar em Entendi ou restaurar
  var marcaFalhou = false; // o "aviso" não coube no disco: tenta de novo na próxima gravação
  var antigaPorCima = false; // na abertura: a versão anterior gravou depois desta
  var soNaMemoria = false, falhaNaTela = false; // soNaMemoria: o disco não tem tudo o que está nesta janela
  var vistos = {}, marcasVistas = {}; // registros e marcas que esta aba já conheceu
  function lerBruto() { return window.LUME_CLOUD.raw; }
  function interpretar(t) {
    try { var x = JSON.parse(t); return x && typeof x === "object" && !Array.isArray(x) ? normalizarEstado(x) : null; } catch (e) { return null; }
  }
  function carregar() {
    bruto = lerBruto();
    var lido = bruto ? interpretar(bruto) : null;
    if (bruto && !lido) { ilegivel = true; throw new Error("Dados inválidos; acesso bloqueado."); }
    lido = lido || normalizarEstado(estadoVazio());
    notar(lido);
    return lido;
  }
  function notar(est) {
    marcasVistas[JSON.stringify(est.marca)] = true;
    Object.keys(est.dados).forEach(function (k) { est.dados[k].forEach(function (r) { vistos[r._id] = true; }); });
  }
  var estado = carregar();
  function instantaneo() {
    var d = {};
    Object.keys(estado.dados).forEach(function (k) { d[k] = estado.dados[k].slice(); });
    return { v: 1, dados: d, seq: Object.assign({}, estado.seq), marca: estado.marca, prefs: Object.assign({}, estado.prefs), hist: estado.hist, grav: estado.grav };
  }
  async function escrever(ids) {
    estado.hist = estado.hist.concat(ids).slice(-HIST);
    estado.grav += ids.length;
    var t = JSON.stringify(estado);
    await window.LUME_CLOUD.save(t);
    bruto = t;
    ilegivel = false;
  }
  // O servidor controla a revisão; concorrência é rejeitada, nunca mesclada silenciosamente.
  function sincronizar() { return false; }
  /** Junta ao estado lido o que esta aba tinha (meu). cru: texto da versão antiga, que não conhece os campos novos. */
  function juntar(meu, cru) {
    C.entidades.forEach(function (e) {
      var meus = {}, deles = {}, la = {}, lista = (cru && cru.dados && cru.dados[e.id]) || [];
      meu.dados[e.id].forEach(function (r) { meus[r._id] = r; });
      if (Array.isArray(lista)) lista.forEach(function (r) { if (r && r._id) deles[r._id] = r; });
      estado.dados[e.id] = regs(e.id).filter(function (r) { return cru || meus[r._id] || !vistos[r._id]; }).map(function (r) { // visto e ausente aqui: foi apagado (contra a versão antiga, na dúvida fica: ela pode ter restaurado um backup)
        var m = meus[r._id], d = deles[r._id];
        la[r._id] = true;
        if (!m) return r;
        if (!(r._alterado > m._alterado)) return m;
        if (d) e.campos.forEach(function (c) { if (!(c.id in d) && c.id in m) r[c.id] = m[c.id]; });
        return r;
      });
      estado.seq[e.id] = Math.max(estado.seq[e.id] || 0, meu.seq[e.id] || 0);
      inserir(e, meu.dados[e.id].filter(function (r) { return !la[r._id]; }));
    });
    if (marcasVistas[JSON.stringify(estado.marca)]) estado.marca = meu.marca;
    if ((meu.prefs.ultimoBackup || "") > (estado.prefs.ultimoBackup || "")) estado.prefs.ultimoBackup = meu.prefs.ultimoBackup;
  }
  /** Única porta de gravação: fn altera o estado atual; false se fn desistir ou se o navegador não gravar (nada muda). */
  var gravando = false;
  async function gravar(fn, op) {
    op = op || {};
    if (gravando || !window.LUME_CLOUD.ready || ilegivel) return false;
    var antes = JSON.parse(JSON.stringify(estado));
    var id = (Math.random().toString(36).slice(2) + "00000000").slice(0, 8);
    gravando = true;
    window.LUME_CLOUD.busy(true);
    try {
      if (fn() === false) { estado = antes; return false; }
      await escrever([id]);
      if (!window.LUME_CLOUD.ready) return false;
      if (falhaNaTela) tirarAvisoFixo(true);
      return true;
    } catch (er) {
      estado = antes; erroGravar = er;
      if (window.LUME_CLOUD.ready) avisarFalha();
      return false;
    } finally {
      gravando = false;
      window.LUME_CLOUD.busy(false);
    }
  }
  function usoEspaco() {
    return new TextEncoder().encode(JSON.stringify(estado)).length / 500000;
  }
  var DICA_ESPACO = "Baixe um backup e solicite ampliação antes de atingir o limite desta versão.";
  function textoEspaco() {
    return "Uso aproximado da base-piloto: " + Math.min(100, Math.floor(usoEspaco() * 100)) + "%. " + DICA_ESPACO;
  }
  function avisoFixo(titulo, linhas, comBackup, foraDaJanela) {
    tirarAvisoFixo(true);
    var cx = h("div", { class: "aviso alerta", id: "aviso-gravacao", role: "alert" },
      h("div", { class: "aviso-txt" }, h("p", null, h("strong", null, titulo + ". "), linhas[0]), linhas.slice(1).map(function (l) { return h("p", null, l); })),
      h("div", { class: "aviso-bts" }, comBackup ? h("button", { type: "button", class: "btn peq", id: "aviso-backup", onclick: exportarJSON }, ilegivel ? "Baixar cópia" : "Baixar backup") : null,
        h("button", { type: "button", class: "btn peq", onclick: tirarAvisoFixo }, "Entendi")));
    var pe = !foraDaJanela && dlg && dlg.open ? dlg.querySelector(".dlg-pe") : null;
    if (pe) pe.parentNode.insertBefore(cx, pe);
    else { cx.classList.add("fixo"); document.body.appendChild(cx); }
  }
  /** deVez: a pessoa tocou em "Entendi" ou o motivo acabou; sem ele, o aviso de dados só na memória fica. */
  function tirarAvisoFixo(deVez) {
    if (soNaMemoria && !deVez) return;
    falhaNaTela = false;
    var a = document.getElementById("aviso-gravacao");
    if (a) a.remove();
  }
  function avisoAntigaPorCima() {
    avisoFixo("A versão antiga gravou por cima", ["Ela foi usada depois desta, e cadastros ou lançamentos feitos aqui podem ter sumido.",
      "1) Feche as abas da versão antiga e não use mais aquela cópia. 2) Confira seus dados. 3) Se faltar algo, baixe um backup de agora e depois restaure, em Configurações e backup, o último feito nesta versão.",
      "Restaurar troca todos os dados: o que veio depois dele precisa ser digitado de novo."], true);
    document.querySelector("#aviso-gravacao .aviso-bts button:last-child").addEventListener("click", avisoVisto);
  }
  function avisoVisto() {}
  function avisoMemoria() {
    if (!soNaMemoria) return;
    avisoFixo("Baixe um backup agora", ["Outra aba gravou por cima de lançamentos desta e não houve espaço para gravar de novo. Eles só existem nesta janela: baixe o backup antes de fechar ou recarregar. Feche também as outras abas deste sistema."], true);
    if (dlg && dlg.open) dlg.addEventListener("close", function () { setTimeout(avisoMemoria, 0); }, { once: true });
  }
  function avisarFalha() {
    if (soNaMemoria) { avisoMemoria(); return; }
    avisoDeFalha();
    falhaNaTela = true;
  }
  function avisoDeFalha() {
    var motivo = erroGravar && erroGravar.message === "CONFLITO" ? "Outra sessão alterou a agenda. Recarregue a página e confira o registro antes de tentar novamente." :
      erroGravar && erroGravar.message === "LIMITE" ? "O limite do piloto foi alcançado. Baixe um backup e fale com o suporte." :
      "Não foi possível confirmar a gravação na nuvem. Confira sua conexão, recarregue e verifique se o registro aparece antes de tentar outra vez.";
    avisoFixo("Gravação não confirmada", [motivo], true);
  }
  function porId(e, id) { return regs(e.id).find(function (x) { return x._id === id; }) || null; }
  /** Acrescenta registros aos dados atuais: não repete _id e dá número novo quando o número já está em uso. */
  function inserir(e, novos) {
    var lista = regs(e.id), ids = {}, ns = {}, max = estado.seq[e.id] || 0;
    lista.forEach(function (r) { ids[r._id] = 1; ns[r._n] = 1; if (r._n > max) max = r._n; });
    novos.forEach(function (r) {
      if (ids[r._id]) return;
      var n = r._n > 0 && !ns[r._n] ? r._n : max + 1;
      if (n > max) max = n;
      ids[r._id] = ns[n] = 1;
      lista.push(Object.assign({}, r, { _n: n }));
    });
    estado.seq[e.id] = max;
  }
  function trocarTudo(novo) { return function () { estado.dados = {}; Object.keys(novo.dados).forEach(function (k) { estado.dados[k] = novo.dados[k].slice(); }); estado.seq = Object.assign({}, novo.seq); if (novo.marca) estado.marca = novo.marca; }; }
  /** Outra aba mudou os dados: atualiza a tela sem tirar a pessoa do lugar nem mexer no formulário aberto. */
  function conferirAbas() {
    sincronizar();
    if (!mudouFora || document.hidden) return;
    var at = document.activeElement, id = at && main.contains(at) ? at.id : "", ini = at && at.type === "search" ? at.selectionStart : null, y = window.scrollY, av = document.getElementById("aviso-minimo");
    if (/^#\/config/.test(location.hash)) { mudouFora = false; aplicarTema(); atualizarTopo(); } // a marca que está sendo digitada fica
    else {
      render();
      if (av) main.insertBefore(av, main.firstChild);
      window.scrollTo(0, y);
      var de = id && document.getElementById(id);
      if (de) { de.focus({ preventScroll: true }); if (ini !== null) de.setSelectionRange(ini, ini); }
    }
    if (dlg && dlg.open && dlg.atualizarRefs) dlg.atualizarRefs();
  }
  function regs(entId) { return estado.dados[entId] || (estado.dados[entId] = []); }
  function totalRegistros() { return C.entidades.reduce(function (a, e) { return a + regs(e.id).length; }, 0); }
  function marca() {
    var m = {}, base = C.marca || {}, st = estado.marca;
    ["nome", "sub", "cor", "logo", "telefone", "email", "endereco", "documento", "rodape"].forEach(function (k) { m[k] = st[k] || base[k] || ""; });
    if (!m.nome) m.nome = C.nome;
    if (!m.sub) m.sub = C.titulo || "";
    if (!m.cor) m.cor = C.cor || "#2563eb";
    return m;
  }

  /* ---------- valores ---------- */
  function totalItens(v) { return Array.isArray(v) ? v.reduce(function (a, it) { return a + (Number(it.q) || 0) * (Number(it.v) || 0); }, 0) : 0; }
  /* Extras 2 (16/12/2026): calc com centavos: true sai arredondada ao centavo. */
  function valorNum(c, r) {
    var v = valorNumBruto(c, r);
    if (c && c.semMenosZero) return Math.round(v * 100) / 100 + 0; // o + 0 troca -0 por 0
    return c && c.tipo === "calc" && c.centavos ? Math.round(v * 100) / 100 : v;
  }
  function valorNumBruto(c, r) {
    if (!c) return 0;
    if (c.tipo === "itens") return totalItens(r[c.id]);
    if (c.tipo === "calc" && c.calc[0] === "saldoMov") {
      // [saldoMov, campoInicial, entidadeMov, campoRef, campoQtd, campoTipo, entrada, saida]
      var k = c.calc, eM = ENT[k[2]], base = k[1] ? valorNum(ENT[c.ent].mapa[k[1]], r) : 0;
      return regs(k[2]).reduce(function (a, mv) {
        if (mv[k[3]] !== r._id) return a;
        var q = valorNum(eM.mapa[k[4]], mv);
        return mv[k[5]] === k[6] ? a + q : mv[k[5]] === k[7] ? a - q : a;
      }, base);
    }
    if (c.tipo === "calc" && c.calc[0] === "horas") {
      // [horas, entrada1, saida1, entrada2?, saida2?]: horas trabalhadas entre pares de horário
      var min = function (hh) { return /^\d{2}:\d{2}$/.test(hh || "") ? +hh.slice(0, 2) * 60 + +hh.slice(3) : null; };
      var tot = 0;
      for (var p = 1; p + 1 < c.calc.length; p += 2) {
        var a1 = min(r[c.calc[p]]), b1 = min(r[c.calc[p + 1]]);
        if (a1 !== null && b1 !== null) tot += b1 >= a1 ? b1 - a1 : b1 + 1440 - a1;
      }
      return Math.round(tot / 60 * 100) / 100;
    }
    if (c.tipo === "calc" && c.calc[0] === "doRef") {
      // [doRef, campoRef, campoDoCadastro]: valor do campo no registro escolhido
      var alvoR = refAlvo(c, r);
      return alvoR ? valorNum(alvoR.e.mapa[c.calc[2]], alvoR.r) : 0;
    }
    if (c.tipo === "calc" && c.calc[0] === "baixaItens") {
      // [baixaItens, entidade, campoItens, campoFiltro?, valoresQueNaoContam?]: quantidade nas linhas com o nome deste registro
      var bx = c.calc, nomeR = semAcento(String(r.nome || "").trim());
      if (!nomeR && !r._id) return 0;
      return regs(bx[1]).reduce(function (a, x) {
        if (bx[3] && (bx[4] || []).indexOf(x[bx[3]]) >= 0) return a;
        return a + (Array.isArray(x[bx[2]]) ? x[bx[2]] : []).reduce(function (s, it) { return (it.p ? it.p === r._id : !!nomeR && semAcento(String(it.d || "").trim()) === nomeR) ? s + (Number(it.q) || 0) : s; }, 0);
      }, 0);
    }
    if (c.tipo === "calc" && c.calc[0] === "somaRel") {
      // [somaRel, entidade, campoRef, campoValor, campoFiltro?, valorFiltro?]: soma dos registros ligados a este
      var q = c.calc, eR = ENT[q[1]];
      return regs(q[1]).reduce(function (a, x) {
        if (x[q[2]] !== r._id || (q[4] && (Array.isArray(q[5]) ? q[5].indexOf(x[q[4]]) < 0 : x[q[4]] !== q[5]))) return a;
        return a + (q[3] ? valorNum(eR.mapa[q[3]], x) : 1);
      }, 0);
    }
    if (c.tipo === "calc") {
      var op = c.calc[0], args = c.calc.slice(1).map(function (id) { return valorNum(ENT[c.ent].mapa[id], r); });
      if (op === "mult") return args.reduce(function (a, b) { return a * b; }, 1);
      if (op === "sub") return args[0] - args.slice(1).reduce(function (a, b) { return a + b; }, 0);
      if (op === "div") return args[1] ? args[0] / args[1] : 0;
      if (op === "pct") return args[0] * args[1] / 100;
      return args.reduce(function (a, b) { return a + b; }, 0);
    }
    var n = Number(r[c.id]);
    return isFinite(n) ? n : 0;
  }
  function rotuloRef(entId, id) {
    var e = ENT[entId];
    if (!e || !id) return "";
    var r = regs(entId).find(function (x) { return x._id === id; });
    return r ? String(r[e.titulo] || "") : "(removido)";
  }
  function rotuloCompleto(c, r) {
    var e2 = ENT[c.ref];
    var rot = function (x) { return c.refRotulo.map(function (f) { return e2.mapa[f] ? texto(e2.mapa[f], x) : ""; }).filter(Boolean).join(" · "); };
    var iguais = regs(c.ref).filter(function (x) { return semAcento(x[e2.titulo] || "") === semAcento(r[e2.titulo] || ""); }); // como na importação do CSV
    if (iguais.length < 2) return tituloReg(e2, r);
    var meu = rot(r), chave = semAcento(meu);
    return iguais.filter(function (x) { return semAcento(rot(x)) === chave; }).length > 1 ? meu + " · nº " + r._n : meu;
  }
  function texto(c, r) {
    var v = r[c.id];
    switch (c.tipo) {
      case "moeda": return v === "" || v === undefined ? "" : moeda(v);
      case "numero": return v === "" || v === undefined ? "" : fNum.format(v) + (c.sufixo ? " " + c.sufixo : "");
      case "data": return dataBR(v);
      case "simnao": return v ? "Sim" : "Não";
      case "ref": if (c.refCompleto && v) { var rc = regs(c.ref).find(function (x) { return x._id === v; }); return rc ? rotuloCompleto(c, rc) : "(removido)"; }
        return rotuloRef(c.ref, v);
      case "itens": return Array.isArray(v) && v.length ? v.map(function (i) { return (i.q && i.q !== 1 ? fNum.format(i.q) + "× " : "") + i.d; }).join(", ") + " · " + moeda(totalItens(v)) : "";
      case "calc": if (c.calc[0] === "doRef") { var ar = refAlvo(c, r); return ar && ar.e.mapa[c.calc[2]] ? texto(ar.e.mapa[c.calc[2]], ar.r) : ""; }
        return c.formato === "moeda" ? moeda(valorNum(c, r)) : fNum.format(valorNum(c, r)) + (c.sufixo ? " " + c.sufixo : "");
      default: return v === undefined || v === null ? "" : String(v);
    }
  }
  function celula(c, r) {
    if (c.tipo === "sel" && r[c.id]) return h("span", { class: "selo s" + (c.opcoes.indexOf(r[c.id]) % 6) }, r[c.id]);
    return texto(c, r);
  }
  function tituloReg(e, r) { if (e.titulo === "_n") return e.nome + " nº " + numero(r); var c = e.mapa[e.titulo]; return (c ? texto(c, r) : "") || e.nome + " " + r._n; }
  function numero(r) { var n = String(r._n || 0); while (n.length < 4) n = "0" + n; return n; }

  /* ---------- filtros e cálculos ---------- */
  function noPeriodo(v, p) {
    if (!v) return false;
    var hj = hoje();
    var mes = hj.slice(0, 7);
    switch (p) {
      case "hoje": return v === hj;
      case "semana": return v >= hj && v <= somaDias(hj, 6);
      case "mes": return v.slice(0, 7) === mes;
      case "mesPassado": { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return v.slice(0, 7) === iso(d).slice(0, 7); }
      case "ano": return v.slice(0, 4) === hj.slice(0, 4);
      case "futuro": return v >= hj;
      case "passado": return v < hj;
      case "ate_hoje": return v <= hj;
      case "3meses": return v >= somaDias(hj, -92) && v <= hj;
      case "aniversarioMes": return v.slice(5, 7) === hj.slice(5, 7);
      default: return true;
    }
  }
  function confere(e, r, cond) {
    var c = e.mapa[cond[0]], op = cond[1], val = cond[2];
    var v = c && (c.tipo === "itens" || c.tipo === "calc") ? valorNum(c, r) : r[cond[0]];
    switch (op) {
      case "=": return v === val;
      case "!=": return v !== val;
      case "em": return val.indexOf(v) >= 0;
      case "fora": return val.indexOf(v) < 0;
      case "vazio": return v === "" || v === undefined || v === null || v === false;
      case "cheio": return !(v === "" || v === undefined || v === null || v === false);
      case "<": return Number(v) < val;
      case ">": return Number(v) > val;
      case "<=minimo": { var mn = valorNum(e.mapa[val], r); return Number(v) < 0 || (mn > 0 && Number(v) <= mn); }
      case "<=campo": return v !== "" && Number(v) <= valorNum(e.mapa[val], r);
      case "haMais": return !!v && /^\d{4}-\d{2}-\d{2}/.test(String(v)) && String(v).slice(0, 10) < somaDias(hoje(), -val);
      default: return noPeriodo(v, op);
    }
  }
  function filtrar(e, onde) {
    var lista = regs(e.id);
    if (!onde || !onde.length) return lista.slice();
    return lista.filter(function (r) { return onde.every(function (cond) { return confere(e, r, cond); }); });
  }
  function calcularCartao(k) {
    var e = ENT[k.ent];
    var lista = filtrar(e, k.onde);
    var c = k.campo ? e.mapa[k.campo] : null;
    if (k.op === "contar") return lista.length;
    if (k.op === "somar") return lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0);
    if (k.op === "media") return lista.length ? lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0) / lista.length : 0;
    if (k.op === "saldo") {
      return lista.reduce(function (a, r) {
        var t = r[k.por];
        if (t === k.mais) return a + valorNum(c, r);
        if (t === k.menos) return a - valorNum(c, r);
        return a;
      }, 0);
    }
    return 0;
  }
  function agrupar(g, periodo) {
    var e = ENT[g.ent];
    var lista = filtrar(e, g.onde);
    var dataCampo = g.data || e.periodo;
    if (periodo && periodo !== "tudo" && dataCampo) lista = lista.filter(function (r) { return noPeriodo(r[dataCampo], periodo); });
    var c = g.somar ? e.mapa[g.somar] : null;
    var mapa = {}, ordem = [];
    lista.forEach(function (r) {
      var k;
      if (g.por === "mes") { var d = r[dataCampo]; k = d ? d.slice(0, 7) : "sem data"; }
      else if (g.por === "dsem") { var dd = r[dataCampo]; k = dd ? ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][new Date(dd + "T12:00").getDay()] : "sem data"; }
      else { var cc = e.mapa[g.por]; k = cc ? texto(cc, r) || g.rotuloVazio || "(sem " + cc.rotulo.toLowerCase() + ")" : "Total"; }
      if (!mapa[k]) { mapa[k] = { chave: k, qtd: 0, total: 0 }; ordem.push(k); }
      mapa[k].qtd += 1;
      if (g.saldo) {
        var t = r[g.saldo.por];
        mapa[k].total += t === g.saldo.mais ? valorNum(c, r) : t === g.saldo.menos ? -valorNum(c, r) : 0;
      } else if (c) mapa[k].total += valorNum(c, r);
    });
    var linhas = ordem.map(function (k) { return mapa[k]; });
    if (g.por === "mes") {
      linhas.sort(function (a, b) { return a.chave < b.chave ? -1 : 1; });
      linhas.forEach(function (l) { if (l.chave !== "sem data") l.rotulo = mesRotulo(l.chave); });
    } else if (g.por === "dsem") {
      var od = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
      linhas.sort(function (a, b) { return od.indexOf(a.chave) - od.indexOf(b.chave); });
    } else {
      var cs = e.mapa[g.por];
      if (cs && cs.tipo === "sel") linhas.sort(function (a, b) { return cs.opcoes.indexOf(a.chave) - cs.opcoes.indexOf(b.chave); });
      else linhas.sort(function (a, b) { return (c ? b.total - a.total : b.qtd - a.qtd); });
    }
    var totalTudo = linhas.reduce(function (a, l) { return a + (c ? l.total : l.qtd); }, 0);
    if (g.limite) linhas = linhas.slice(0, g.limite);
    linhas.forEach(function (l) { l.rotulo = l.rotulo || l.chave; l.valor = c ? l.total : l.qtd; });
    return { linhas: linhas, moeda: !!(c && (c.tipo === "moeda" || c.tipo === "itens" || c.formato === "moeda")), total: g.rotuloQtd ? totalTudo : linhas.reduce(function (a, l) { return a + l.valor; }, 0), qtd: lista.length };
  }

  /* ---------- gráficos (SVG próprio) ---------- */
  var PALETA = ["#2563eb", "#d97706", "#16a34a", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];
  function fmtValor(v, emMoeda) { return emMoeda ? moeda(v) : fNum.format(v); }
  function grafico(g, dados) {
    var box = h("div", { class: "grafico" });
    var L = dados.linhas;
    if (!L.length) { box.appendChild(h("p", { class: "vazio" }, "Sem dados neste período.")); return box; }
    var tipo = g.tipo || (g.por === "mes" || g.por === "dsem" ? "colunas" : "barras");
    if (tipo === "pizza") {
      var tot = L.reduce(function (a, l) { return a + Math.max(0, l.valor); }, 0) || 1;
      var svgP = s("svg", { viewBox: "0 0 220 220", role: "img", "aria-label": g.titulo || "gráfico" });
      var ang = -Math.PI / 2;
      L.forEach(function (l, i) {
        var frac = Math.max(0, l.valor) / tot;
        if (frac <= 0) return;
        var a2 = ang + frac * Math.PI * 2;
        var cor = PALETA[i % PALETA.length];
        if (frac >= 0.9999) svgP.appendChild(s("circle", { cx: 110, cy: 110, r: 90, fill: "none", stroke: cor, "stroke-width": 36 }));
        else {
          var x1 = 110 + 90 * Math.cos(ang), y1 = 110 + 90 * Math.sin(ang), x2 = 110 + 90 * Math.cos(a2), y2 = 110 + 90 * Math.sin(a2);
          svgP.appendChild(s("path", { d: "M" + x1.toFixed(2) + " " + y1.toFixed(2) + " A90 90 0 " + (frac > 0.5 ? 1 : 0) + " 1 " + x2.toFixed(2) + " " + y2.toFixed(2), fill: "none", stroke: cor, "stroke-width": 36 }));
        }
        ang = a2;
      });
      svgP.appendChild(s("text", { x: 110, y: 106, "text-anchor": "middle", class: "rot", text: fmtValor(dados.total, dados.moeda) }));
      svgP.appendChild(s("text", { x: 110, y: 126, "text-anchor": "middle", text: "total" }));
      var w = h("div", { style: "max-width:240px;margin:0 auto" }, svgP);
      box.appendChild(w);
      box.appendChild(h("div", { class: "legenda" }, L.map(function (l, i) {
        var sp = h("span", null, l.rotulo + ": " + fmtValor(l.valor, dados.moeda));
        sp.style.setProperty("--c", PALETA[i % PALETA.length]);
        return sp;
      })));
      return box;
    }
    var max = Math.max.apply(null, L.map(function (l) { return Math.abs(l.valor); }).concat([1]));
    if (tipo === "colunas") {
      var W = Math.max(320, L.length * 56), H = 210, base = 170;
      var svgC = s("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": g.titulo || "gráfico" });
      svgC.appendChild(s("line", { x1: 0, y1: base, x2: W, y2: base, stroke: "currentColor", "stroke-opacity": 0.2 }));
      var bw = W / L.length;
      L.forEach(function (l) {
        var i = L.indexOf(l);
        var alt = Math.abs(l.valor) / max * 140;
        var x = i * bw + bw * 0.18;
        var y = l.valor >= 0 ? base - alt : base;
        svgC.appendChild(s("rect", { x: x.toFixed(1), y: y.toFixed(1), width: (bw * 0.64).toFixed(1), height: Math.max(alt, 1).toFixed(1), rx: 4, fill: l.valor >= 0 ? "var(--cor)" : "#dc2626" }));
        svgC.appendChild(s("text", { x: (i * bw + bw / 2).toFixed(1), y: 188, "text-anchor": "middle", text: String(l.rotulo).slice(0, 10) }));
        svgC.appendChild(s("text", { x: (i * bw + bw / 2).toFixed(1), y: Math.max(12, y - 5).toFixed(1), "text-anchor": "middle", class: "rot", text: dados.moeda ? "R$ " + fNum.format(Math.round(l.valor)) : fNum.format(l.valor) }));
      });
      box.appendChild(svgC);
      return box;
    }
    var linhaH = 34, Wb = 520, Hb = L.length * linhaH + 6, rotW = 150;
    var svgB = s("svg", { viewBox: "0 0 " + Wb + " " + Hb, role: "img", "aria-label": g.titulo || "gráfico" });
    L.forEach(function (l, i) {
      var y = i * linhaH + 4;
      var larg = Math.abs(l.valor) / max * (Wb - rotW - 110);
      svgB.appendChild(s("text", { x: 0, y: y + 19, class: "rot", text: String(l.rotulo).slice(0, 20) }));
      svgB.appendChild(s("rect", { x: rotW, y: y + 4, width: Math.max(larg, 2).toFixed(1), height: 22, rx: 5, fill: l.valor >= 0 ? PALETA[i % PALETA.length] : "#dc2626" }));
      svgB.appendChild(s("text", { x: (rotW + Math.max(larg, 2) + 8).toFixed(1), y: y + 20, text: fmtValor(l.valor, dados.moeda) }));
    });
    box.appendChild(svgB);
    return box;
  }

  /* ---------- tema e marca ---------- */
  function luminancia(hex) {
    var n = parseInt(hex.slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function aplicarTema() {
    var m = marca(); m.cor = C.cor; m.nome = C.nome;
    var root = document.documentElement;
    var tema = estado.prefs.tema || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
    root.setAttribute("data-tema", tema);
    root.style.setProperty("--cor", m.cor);
    var lum = luminancia(m.cor);
    root.style.setProperty("--cor-texto", lum > 0.36 ? "#111111" : "#ffffff");
    // cor da marca usada como texto: escurece no claro e clareia no escuro até ter contraste
    var mistura = tema === "escuro" ? (lum < 0.18 ? "color-mix(in srgb, " + m.cor + " 45%, #ffffff)" : m.cor) : (lum > 0.2 ? "color-mix(in srgb, " + m.cor + " 55%, #000000)" : m.cor);
    root.style.setProperty("--cor-link", mistura);
    document.title = m.nome;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", m.cor);
  }

  /* ---------- estrutura da tela ---------- */
  var app = document.getElementById("app");
  var main, menuEl, topoNome, topoSub, topoLogo;
  var ui = { busca: {}, filtros: {}, ordem: {}, periodo: {}, mesAgenda: null, diaAgenda: null, relatorio: 0, periodoRel: "mes" };
  var promptInstalar = null;
  window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); promptInstalar = ev; });

  function rotas() {
    var r = [{ href: "#/painel", rot: "Painel", ic: "painel" }];
    C.entidades.forEach(function (e) { if (!e.oculta) r.push({ href: "#/e/" + e.id, rot: e.plural, ic: e.agenda ? "agenda" : e.kanban ? "kanban" : "lista" }); });
    if (C.relatorios && C.relatorios.length) r.push({ href: "#/relatorios", rot: "Relatórios", ic: "relatorio" });
    r.push({ sep: true });
    r.push({ href: "#/config", rot: "Configurações e backup", ic: "config" });
    return r;
  }
  function montar() {
    app.textContent = "";
    var btnMenu = h("button", { class: "icone-btn so-celular", id: "btn-menu", "aria-label": "Abrir menu", "aria-expanded": "false", onclick: function () {
      var aberto = menuEl.classList.toggle("aberto");
      btnMenu.setAttribute("aria-expanded", aberto ? "true" : "false");
    } }, icone("menu", 24));
    topoLogo = h("span");
    topoNome = h("span", { class: "nome" });
    topoSub = h("span", { class: "sub" });
    var btnTema = h("button", { class: "icone-btn", id: "btn-tema", "aria-label": "Trocar tema claro ou escuro", title: "Tema claro ou escuro", onclick: async function () {
      var atual = document.documentElement.getAttribute("data-tema");
      var tema = atual === "escuro" ? "claro" : "escuro";
      if (!await gravar(function () { estado.prefs.tema = tema; }, { quieto: true })) estado.prefs.tema = tema; // sem espaço: vale só até fechar
      aplicarTema();
      atualizarTopo();
      conferirAbas();
    } });
    var topo = h("header", { class: "topo" }, btnMenu, topoLogo, h("div", { class: "nomes" }, topoNome, topoSub), btnTema, h("button", { class: "btn peq", id: "lume-sair", onclick: function () { window.LUME_CLOUD.logout(); } }, "Sair"));
    menuEl = h("nav", { class: "menu", "aria-label": "Menu principal" });
    main = h("main", { id: "conteudo", tabindex: "-1" });
    app.appendChild(topo);
    app.appendChild(h("div", { class: "corpo" }, menuEl, main));
    app.appendChild(h("div", { id: "impressao", "aria-hidden": "true" }));
    rotas().forEach(function (r) {
      if (r.sep) { menuEl.appendChild(h("div", { class: "sep" })); return; }
      menuEl.appendChild(h("a", { href: r.href, onclick: function () { menuEl.classList.remove("aberto"); } }, icone(r.ic), r.rot));
    });
    atualizarTopo();
  }
  function atualizarTopo() {
    var m = marca();
    topoNome.textContent = C.nome;
    topoSub.textContent = C.titulo;
    topoLogo.textContent = "";
    topoLogo.appendChild(h("span", { class: "monograma", "aria-hidden": "true" }, C.nome.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase() || "S"));
    var bt = document.getElementById("btn-tema");
    if (bt) { bt.textContent = ""; bt.appendChild(icone(document.documentElement.getAttribute("data-tema") === "escuro" ? "sol" : "lua", 22)); }
  }
  function marcarMenu() {
    var h0 = location.hash || "#/painel";
    menuEl.querySelectorAll("a").forEach(function (a) {
      var alvo = a.getAttribute("href");
      if (h0 === alvo || h0.indexOf(alvo + "/") === 0) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function cabeca(titulo, acoes) {
    return h("div", { class: "cabeca" }, h("h1", null, titulo), acoes ? h("div", { class: "acoes" }, acoes) : null);
  }
  function render() {
    var partes = (location.hash || "#/painel").replace(/^#\/?/, "").split("/");
    if (mudouFora) { mudouFora = false; aplicarTema(); atualizarTopo(); }
    main.textContent = "";
    if (partes[0] === "e" && ENT[partes[1]]) {
      var e = ENT[partes[1]];
      var modo = partes[2] || (e.vista || "lista");
      if (modo === "kanban" && e.kanban) telaKanban(e);
      else if (modo === "agenda" && e.agenda) telaAgenda(e);
      else telaLista(e);
    } else if (partes[0] === "relatorios") telaRelatorios();
    else if (partes[0] === "config") telaConfig();
    else telaPainel();
    marcarMenu();
    window.scrollTo(0, 0);
  }

  /* ---------- painel ---------- */
  function avisoBackup() {
    var ult = estado.prefs.ultimoBackup;
    if (!totalRegistros()) return null;
    var dias = ult ? (Date.now() - Date.parse(ult)) / 864e5 : Infinity;
    if (dias < 7) return null;
    return h("div", { class: "aviso", role: "note" },
      h("p", null, ult ? "Último backup há " + Math.floor(dias) + " dias. Os dados ficam só na sua agenda na nuvem: guarde uma cópia." : "Você ainda não fez backup. Os dados ficam só na sua agenda na nuvem: guarde uma cópia."),
      h("button", { class: "btn peq", onclick: exportarJSON }, icone("baixar", 18), "Fazer backup agora"));
  }
  function avisoEspaco() {
    if (usoEspaco() < 0.8) return null;
    return h("div", { class: "aviso alerta", id: "aviso-espaco", role: "note" }, h("p", null, h("strong", null, "Espaço quase cheio. "), textoEspaco()),
      h("button", { type: "button", class: "btn peq", onclick: exportarJSON }, icone("baixar", 18), "Fazer backup agora"));
  }
  function botoesAtalho(e) {
    return (e.atalhos || []).map(function (a) { return h("button", { class: "btn primario", "data-atalho": a.rotulo, onclick: function () { abrirForm(e, null, a.preset, a.rotulo); } }, icone("entregar", 18), a.rotulo); });
  }
  function telaPainel() {
    var P = C.painel || {};
    var prefer = P.novos ? P.novos.map(function (id) { return ENT[id]; }) : C.entidades.filter(function (e) { return e.agenda || e.kanban; }).concat(C.entidades).filter(function (e, i, a) { return !e.oculta && a.indexOf(e) === i; }).slice(0, 2);
    var atalhos = [].concat.apply([], C.entidades.map(botoesAtalho));
    var novos = prefer.map(function (e, i) {
      return h("button", { class: "btn" + (i === 0 && !atalhos.length ? " primario" : ""), onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e));
    });
    main.appendChild(cabeca("Painel", atalhos.concat(novos)));
    if (!totalRegistros()) {
      main.appendChild(h("div", { class: "aviso" },
        h("p", null, "Tudo pronto. Comece cadastrando seus serviços e clientes para organizar os atendimentos."),
        null));
    }
    var ab = avisoBackup();
    if (ab) main.appendChild(ab);
    var es = avisoEspaco();
    if (es) main.appendChild(es);
    if (P.cartoes && P.cartoes.length) {
      var grade = h("div", { class: "grade-kpi" });
      P.cartoes.forEach(function (k) {
        var v = calcularCartao(k);
        var c = k.campo ? ENT[k.ent].mapa[k.campo] : null;
        var emMoeda = k.formato ? k.formato === "moeda" : !!(c && (c.tipo === "moeda" || c.tipo === "itens" || c.formato === "moeda"));
        var cls = "valor" + (k.op === "saldo" ? (v < 0 ? " neg" : " pos") : "");
        grade.appendChild(h("div", { class: "cartao kpi" }, h("span", { class: "rotulo" }, k.rotulo), h("span", { class: cls }, emMoeda ? moeda(v) : fNum.format(Math.round(v * 10) / 10) + (k.sufixo ? " " + k.sufixo : ""))));
      });
      main.appendChild(grade);
    }
    var blocos = [];
    (P.graficos || []).forEach(function (g) {
      blocos.push(h("section", { class: "cartao" }, h("h2", null, g.titulo), grafico(g, agrupar(g, g.periodo || "tudo"))));
    });
    (P.listas || []).forEach(function (l) {
      var e = ENT[l.ent];
      var lista = filtrar(e, l.onde);
      if (l.ordem) ordenar(e, lista, l.ordem.replace("-", ""), l.ordem[0] === "-" ? -1 : 1, l.ordem2);
      lista = lista.slice(0, l.limite || 6);
      var ul = h("ul", { class: "lista-mini" });
      lista.forEach(function (r) {
        var sub = (l.mostrar || []).map(function (id) { var c = e.mapa[id], v = texto(c, r); return v && (c.tipo === "numero" || c.tipo === "calc") ? c.rotulo + ": " + v : v; }).filter(Boolean).join(" · ");
        var direita = l.valor ? texto(e.mapa[l.valor], r) : "";
        ul.appendChild(h("li", { role: "button", tabindex: "0", style: "cursor:pointer", onclick: function () { abrirForm(e, r); }, onkeydown: function (ev) { if (ev.key === "Enter") abrirForm(e, r); } },
          h("div", null, h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null), direita ? h("strong", null, direita) : null));
      });
      blocos.push(h("section", { class: "cartao" }, h("h2", null, l.titulo), lista.length ? ul : h("p", { class: "vazio" }, l.vazio || "Nada por aqui.")));
    });
    if (blocos.length) main.appendChild(h("div", { class: "grade-2" }, blocos));
  }

  /* ---------- lista ---------- */
  function ordenar(e, lista, campo, dir, campo2) {
    var c = e.mapa[campo], c2 = campo2 ? e.mapa[campo2] : null;
    function chave(cc, r) {
      if (!cc) return r._n;
      if (cc.tipo === "numero" || cc.tipo === "moeda" || cc.tipo === "itens" || cc.tipo === "calc") return valorNum(cc, r);
      if (cc.tipo === "sel") return cc.opcoes.indexOf(r[cc.id]);
      if (cc.tipo === "data" || cc.tipo === "hora") return r[cc.id] || "";
      return semAcento(texto(cc, r));
    }
    lista.sort(function (a, b) {
      var x = chave(c, a), y = chave(c, b);
      if (x === y && c2) { x = chave(c2, a); y = chave(c2, b); }
      if (x === "" && y !== "") return 1;
      if (y === "" && x !== "") return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * dir || (e.novosPrimeiro ? b._n - a._n : 0);
    });
    return lista;
  }
  function listaFiltrada(e) {
    var lista = regs(e.id).slice();
    var termo = semAcento(ui.busca[e.id] || "").trim();
    var f = ui.filtros[e.id] || {};
    (e.filtros || []).forEach(function (id) { var c = e.mapa[id]; if (c && c.refCompleto && f[id] && !regs(c.ref).some(function (x) { return x._id === f[id]; })) delete f[id]; });
    Object.keys(f).forEach(function (k) { if (f[k]) lista = lista.filter(function (r) { return r[k] === f[k]; }); });
    var p = ui.periodo[e.id];
    if (p && p !== "tudo" && e.periodo) lista = lista.filter(function (r) { return noPeriodo(r[e.periodo], p); });
    if (termo) {
      var partes = termo.split(/\s+/);
      lista = lista.filter(function (r) {
        var alvo = semAcento(e.campos.map(function (c) { return c.tipo === "itens" ? (r[c.id] || []).map(function (i) { return i.d; }).join(" ") : texto(c, r); }).join(" ") + " " + numero(r));
        return partes.every(function (p2) { return alvo.indexOf(p2) >= 0; });
      });
    }
    var o = ui.ordem[e.id] || e.ordem || (e.periodo ? "-" + e.periodo : "-_n");
    return ordenar(e, lista, o.replace(/^-/, ""), o[0] === "-" ? -1 : 1, e.ordem2);
  }
  function botoesVista(e, atual) {
    var b = [];
    if (!e.kanban && !e.agenda) return b;
    b.push(h("a", { class: "btn" + (atual === "lista" ? " primario" : ""), href: "#/e/" + e.id + "/lista" }, icone("lista", 18), h("span", { class: "rot-btn" }, "Lista")));
    if (e.agenda) b.push(h("a", { class: "btn" + (atual === "agenda" ? " primario" : ""), href: "#/e/" + e.id + "/agenda", id: "vista-agenda" }, icone("agenda", 18), h("span", { class: "rot-btn" }, "Agenda")));
    if (e.kanban) b.push(h("a", { class: "btn" + (atual === "kanban" ? " primario" : ""), href: "#/e/" + e.id + "/kanban", id: "vista-kanban" }, icone("kanban", 18), h("span", { class: "rot-btn" }, "Quadro")));
    return b;
  }
  function opcoesFiltro(c) {
    if (c.tipo === "ref") { var e2 = ENT[c.ref]; return ordenar(e2, regs(c.ref).slice(), e2.titulo, 1).map(function (r) { return [r._id, c.refCompleto ? rotuloCompleto(c, r) : tituloReg(e2, r)]; }); }
    return c.opcoes.map(function (o) { return [o, o]; });
  }
  function botaoMais(vistos, total, mais) {
    return h("p", { class: "mostrar-mais", "data-mais": "" }, h("span", null, "Mostrando " + fNum.format(vistos) + " de " + fNum.format(total) + "."), h("button", { type: "button", class: "btn", onclick: function (ev) {
      var caixa = ev.currentTarget.closest("[data-mais]").parentNode;
      mais();
      var linha = caixa.querySelectorAll("tbody tr")[vistos]; // o foco segue na primeira linha nova, não volta ao topo
      if (linha) { linha.tabIndex = linha.classList.contains("linha") ? 0 : -1; linha.focus({ preventScroll: true }); }
    } }, "Mostrar mais"));
  }
  function telaLista(e) {
    var btnNovo = h("button", { class: "btn" + (e.atalhos ? "" : " primario"), id: "btn-novo", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e));
    var arqCsv = h("input", { type: "file", accept: ".csv,text/csv", hidden: true, id: "arquivo-csv", onchange: function () { if (arqCsv.files[0]) importarCSV(e, arqCsv.files[0]); arqCsv.value = ""; } });
    main.appendChild(cabeca(e.plural, botoesAtalho(e).concat(btnNovo, botoesVista(e, "lista"))));
    var tabelaBox = h("div");
    var buscaIn = h("input", { type: "search", id: "busca", placeholder: "Buscar em " + e.plural.toLowerCase(), "aria-label": "Buscar", value: ui.busca[e.id] || "", oninput: function () { ui.busca[e.id] = buscaIn.value; desenhar(); } });
    var ferr = h("div", { class: "ferramentas" }, h("label", { class: "busca" }, icone("busca", 18), buscaIn));
    e.filtros.forEach(function (fid) {
      var c = e.mapa[fid];
      var sel = h("select", { "aria-label": "Filtrar por " + c.rotulo, "data-filtro": fid, onchange: function () { ui.filtros[e.id] = ui.filtros[e.id] || {}; ui.filtros[e.id][fid] = sel.value; desenhar(); } },
        h("option", { value: "" }, c.rotulo + ": todos"), opcoesFiltro(c).map(function (o) { return h("option", { value: o[0], selected: (ui.filtros[e.id] || {})[fid] === o[0] }, o[1]); }));
      ferr.appendChild(sel);
    });
    if (e.periodo) {
      var per = h("select", { "aria-label": "Período", id: "filtro-periodo", onchange: function () { ui.periodo[e.id] = per.value; desenhar(); } },
        [["tudo", "Qualquer data"], ["hoje", "Hoje"], ["semana", "Próximos 7 dias"], ["mes", "Este mês"], ["mesPassado", "Mês passado"], ["3meses", "Últimos 3 meses"], ["ano", "Este ano"], ["futuro", "De hoje em diante"], ["passado", "Antes de hoje"]].map(function (o) {
          return h("option", { value: o[0], selected: (ui.periodo[e.id] || "tudo") === o[0] }, o[1]);
        }));
      ferr.appendChild(per);
    }
    ferr.appendChild(h("button", { class: "btn", id: "btn-csv-exportar", "aria-label": "Exportar CSV", title: "Exportar CSV", onclick: function () { exportarCSV(e, listaFiltrada(e)); } }, icone("baixar", 18), h("span", { class: "rot-btn" }, "Exportar CSV")));
    ferr.appendChild(h("button", { class: "btn", id: "btn-csv-importar", "aria-label": "Importar CSV", title: "Importar CSV", onclick: function () { arqCsv.click(); } }, icone("subir", 18), h("span", { class: "rot-btn" }, "Importar")));
    ferr.appendChild(arqCsv);
    main.appendChild(ferr);
    main.appendChild(tabelaBox);
    main.appendChild(h("button", { class: "btn primario fab", "aria-label": novoRot(e), onclick: function () { abrirForm(e, null); } }, icone("mais", 20), "Novo"));
    var cabem = e.porVez || Infinity;
    function desenhar() {
      tabelaBox.textContent = "";
      var lista = listaFiltrada(e);
      var total = regs(e.id).length;
      if (!total) {
        tabelaBox.appendChild(h("div", { class: "cartao vazio" }, h("p", null, (e.fem ? "Nenhuma " : "Nenhum ") + e.nome.toLowerCase() + (e.fem ? " cadastrada" : " cadastrado") + " ainda."),
          h("button", { class: "btn primario", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), "Cadastrar agora"),
          null));
        return;
      }
      var cols = e.colunas.map(function (id) { return e.mapa[id]; }).filter(Boolean);
      var o = ui.ordem[e.id] || e.ordem || (e.periodo ? "-" + e.periodo : "-_n");
      var thead = h("tr", null, cols.map(function (c) {
        var num = c.tipo === "moeda" || c.tipo === "numero" || c.tipo === "calc";
        var sort = o.replace(/^-/, "") === c.id ? (o[0] === "-" ? "descending" : "ascending") : null;
        return h("th", { class: num ? "num" : null, scope: "col", "aria-sort": sort, tabindex: "0", onclick: function () { ordenarPor(c.id); }, onkeydown: function (ev) { if (ev.key === "Enter") ordenarPor(c.id); } }, c.rotulo);
      }), h("th", { class: "acoes", scope: "col" }, h("span", { class: "sr" }, "")));
      function ordenarPor(id) {
        var at = ui.ordem[e.id] || e.ordem || "";
        ui.ordem[e.id] = at === id ? "-" + id : id;
        desenhar();
      }
      var tbody = h("tbody");
      (lista.length > cabem ? lista.slice(0, cabem) : lista).forEach(function (r) {
        var acoes = [];
        if (e.imprimir) acoes.push(h("button", { class: "btn icone peq", "data-acao": "imprimir", "aria-label": "Imprimir " + tituloReg(e, r), title: "Imprimir", onclick: function (ev) { ev.stopPropagation(); imprimirRegistro(e, r); } }, icone("imprimir", 18)));
        acoes.push(h("button", { class: "btn icone peq", "data-acao": "editar", "aria-label": "Editar " + tituloReg(e, r), title: "Editar", onclick: function (ev) { ev.stopPropagation(); abrirForm(e, r); } }, icone("lapis", 18)));
        acoes.push(h("button", { class: "btn icone peq perigo", "data-acao": "apagar", "aria-label": "Apagar " + tituloReg(e, r), title: "Apagar", onclick: function (ev) { ev.stopPropagation(); apagar(e, r); } }, icone("lixo", 18)));
        tbody.appendChild(h("tr", { class: "linha", "data-id": r._id, onclick: function () { abrirForm(e, r); } },
          cols.map(function (c) {
            var num = c.tipo === "moeda" || c.tipo === "numero" || c.tipo === "calc";
            return h("td", { class: num ? "num" : null, "data-rotulo": c.rotulo }, celula(c, r));
          }), h("td", { class: "acoes" }, acoes)));
      });
      var somas = cols.map(function (c) { return (c.tipo === "moeda" || c.tipo === "itens" || (c.tipo === "calc" && c.formato === "moeda")) ? lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0) : null; });
      var tfoot = null;
      if (somas.some(function (x) { return x !== null; }) && lista.length) {
        tfoot = h("tfoot", null, h("tr", null, cols.map(function (c, i) {
          return h("td", { class: somas[i] !== null && c.tipo !== "itens" ? "num" : null, "data-rotulo": i === 0 ? "" : c.rotulo }, i === 0 && somas[0] === null ? "Total" : somas[i] !== null ? moeda(somas[i]) : "");
        }), h("td")));
      }
      tabelaBox.appendChild(h("p", { class: "contagem", id: "contagem", "aria-live": "polite" }, lista.length === total ? total + (total === 1 ? " registro" : " registros") : lista.length + " de " + total + " registros"));
      if (!lista.length) tabelaBox.appendChild(h("div", { class: "cartao vazio" }, "Nada encontrado com esse filtro."));
      else tabelaBox.appendChild(h("div", { class: "tabela-wrap" }, h("table", { class: "tabela" }, h("thead", null, thead), tbody, tfoot)));
      if (lista.length > cabem) tabelaBox.appendChild(botaoMais(cabem, lista.length, function () { cabem += e.porVez; desenhar(); }));
    }
    desenhar();
  }

  /* ---------- kanban ---------- */
  function telaKanban(e) {
    var c = e.mapa[e.kanban];
    main.appendChild(cabeca(e.plural, [h("button", { class: "btn primario", id: "btn-novo", onclick: function () { abrirForm(e, null); } }, icone("mais", 18), novoRot(e))].concat(botoesVista(e, "kanban"))));
    var quadro = h("div", { class: "kanban", id: "quadro" });
    main.appendChild(quadro);
    var arrastando = null;
    async function mover(r, op) {
      var quando = new Date().toISOString();
      var foi = await gravar(function () {
        var l = regs(e.id), i = l.findIndex(function (x) { return x._id === r._id; });
        if (i < 0) return false;
        l[i] = Object.assign({}, l[i], { _alterado: quando });
        l[i][c.id] = op;
      });
      desenhar();
      if (foi) toast("Movido para " + op);
      else if (!porId(e, r._id)) toast("Este registro foi apagado em outra aba.");
    }
    function desenhar() {
      quadro.textContent = "";
      var lista = ordenar(e, regs(e.id).slice(), e.ordem ? e.ordem.replace(/^-/, "") : "_n", e.ordem && e.ordem[0] === "-" ? -1 : 1, e.ordem2);
      var LIMITE = 25;
      c.opcoes.forEach(function (op, idx) {
        var itens = lista.filter(function (r) { return r[c.id] === op; });
        var soma = e.valorKanban ? itens.reduce(function (a, r) { return a + valorNum(e.mapa[e.valorKanban], r); }, 0) : null;
        var col = h("section", { class: "coluna", "data-coluna": op, "aria-label": op,
          ondragover: function (ev) { ev.preventDefault(); col.classList.add("sobre"); },
          ondragleave: function () { col.classList.remove("sobre"); },
          ondrop: function (ev) { ev.preventDefault(); col.classList.remove("sobre"); if (arrastando && arrastando[c.id] !== op) mover(arrastando, op); } },
          h("h2", null, h("span", null, op), h("span", { class: "selo s" + (idx % 6) }, soma !== null ? moeda(soma) : String(itens.length))));
        var mostrar = itens.slice(0, LIMITE);
        mostrar.forEach(function (r) {
          var cv = e.valorKanban ? e.mapa[e.valorKanban] : null;
          var resumo = cv && cv.tipo === "itens" ? (r[cv.id] || []).map(function (i) { return (i.q && i.q !== 1 ? fNum.format(i.q) + "× " : "") + i.d; }).join(", ") : "";
          var valorK = cv ? (cv.tipo === "itens" ? moeda(totalItens(r[cv.id])) : texto(cv, r)) : "";
          var sub = (e.cartao || []).map(function (id) { return texto(e.mapa[id], r); }).filter(Boolean).join(" · ");
          var ant = c.opcoes[idx - 1], prox = c.opcoes[idx + 1];
          col.appendChild(h("article", { class: "cartao-k", draggable: "true", "data-id": r._id,
            ondragstart: function () { arrastando = r; }, ondragend: function () { arrastando = null; },
            onclick: function () { abrirForm(e, r); } },
            h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null, resumo ? h("div", { class: "s resumo" }, resumo) : null,
            h("div", { class: "mover" },
              ant ? h("button", { class: "btn icone peq", "aria-label": "Mover para " + ant, title: "Mover para " + ant, onclick: function (ev) { ev.stopPropagation(); mover(r, ant); } }, icone("esq", 18)) : h("span"),
              valorK ? h("strong", null, valorK) : h("span"),
              prox ? h("button", { class: "btn icone peq", "data-mover": "prox", "aria-label": "Mover para " + prox, title: "Mover para " + prox, onclick: function (ev) { ev.stopPropagation(); mover(r, prox); } }, icone("dir", 18)) : h("span"))));
        });
        if (itens.length > LIMITE) col.appendChild(h("a", { class: "s", href: "#/e/" + e.id + "/lista" }, "e mais " + (itens.length - LIMITE) + " (veja na lista)"));
        if (!itens.length) col.appendChild(h("p", { class: "vazio" }, "Vazio"));
        quadro.appendChild(col);
      });
    }
    desenhar();
  }

  /* ---------- agenda ---------- */
  function telaAgenda(e) {
    var A = e.agenda;
    var hj = hoje();
    if (!ui.mesAgenda) ui.mesAgenda = hj.slice(0, 7);
    if (!ui.diaAgenda) ui.diaAgenda = hj;
    main.appendChild(cabeca(e.plural, [h("button", { class: "btn primario", id: "btn-novo", onclick: function () { abrirForm(e, null, preset()); } }, icone("mais", 18), novoRot(e))].concat(botoesVista(e, "agenda"))));
    function preset() { var p = {}; p[A.data] = ui.diaAgenda; return p; }
    var grade = h("div", { class: "agenda" });
    main.appendChild(grade);
    function desenhar() {
      grade.textContent = "";
      var p = ui.mesAgenda.split("-");
      var ano = +p[0], mes = +p[1] - 1;
      var primeiro = new Date(ano, mes, 1);
      var inicio = new Date(ano, mes, 1 - primeiro.getDay());
      var porDia = {};
      regs(e.id).forEach(function (r) { var d = r[A.data]; if (d) (porDia[d] = porDia[d] || []).push(r); });
      var cal = h("div", { class: "cal", role: "grid", "aria-label": "Calendário" });
      ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].forEach(function (d) { cal.appendChild(h("div", { class: "dsem" }, d)); });
      for (var i = 0; i < 42; i++) {
        var d = new Date(inicio); d.setDate(inicio.getDate() + i);
        var di = iso(d);
        var qt = (porDia[di] || []).length;
        (function (di2) {
          cal.appendChild(h("button", { class: (d.getMonth() !== mes ? "fora " : "") + (di2 === hj ? "hoje " : "") + (di2 === ui.diaAgenda ? "sel" : ""), "data-dia": di2, "aria-label": dataBR(di2) + (qt ? ", " + qt + " registros" : ""), onclick: function () { ui.diaAgenda = di2; ui.mesAgenda = di2.slice(0, 7); desenhar(); } },
            h("span", { class: "n" }, String(d.getDate())), qt ? h("span", { class: "qt" }, String(qt)) : null));
        })(di);
      }
      var mudar = function (n) { var dd = new Date(ano, mes + n, 1); ui.mesAgenda = iso(dd).slice(0, 7); desenhar(); };
      grade.appendChild(h("section", { class: "cartao" },
        h("div", { class: "mes-cab" }, h("button", { class: "btn icone", "aria-label": "Mês anterior", onclick: function () { mudar(-1); } }, icone("esq")),
          h("strong", null, MESES_LONGOS[mes].charAt(0).toUpperCase() + MESES_LONGOS[mes].slice(1) + " de " + ano),
          h("div", null, h("button", { class: "btn peq", onclick: function () { ui.mesAgenda = hj.slice(0, 7); ui.diaAgenda = hj; desenhar(); } }, "Hoje"), " ", h("button", { class: "btn icone", "aria-label": "Próximo mês", onclick: function () { mudar(1); } }, icone("dir")))),
        cal));
      var doDia = (porDia[ui.diaAgenda] || []).slice().sort(function (a, b) { return String(a[A.hora] || "").localeCompare(String(b[A.hora] || "")); });
      var ul = h("ul", { class: "lista-mini", id: "lista-dia" });
      doDia.forEach(function (r) {
        var sub = (A.mostrar || []).map(function (id) { return texto(e.mapa[id], r); }).filter(Boolean).join(" · ");
        ul.appendChild(h("li", { role: "button", tabindex: "0", style: "cursor:pointer;justify-content:flex-start", onclick: function () { abrirForm(e, r); }, onkeydown: function (ev) { if (ev.key === "Enter") abrirForm(e, r); } },
          A.hora ? h("span", { class: "hora" }, r[A.hora] || "--:--") : null,
          h("div", null, h("div", { class: "t" }, tituloReg(e, r)), sub ? h("div", { class: "s" }, sub) : null)));
      });
      grade.appendChild(h("section", { class: "cartao" }, h("h2", null, dataBR(ui.diaAgenda)),
        doDia.length ? ul : h("p", { class: "vazio" }, "Nada marcado neste dia."),
        h("button", { class: "btn primario", style: "margin-top:12px;width:100%", onclick: function () { abrirForm(e, null, preset()); } }, icone("mais", 18), "Marcar neste dia")));
    }
    desenhar();
  }

  /* ---------- formulário ---------- */
  var dlg;
  function dialogo(cls) {
    if (dlg) dlg.remove();
    dlg = h("dialog", { class: cls || "" });
    document.body.appendChild(dlg);
    dlg.addEventListener("close", function () { setTimeout(function () { if (dlg && !dlg.open) { dlg.remove(); dlg = null; } }, 0); });
    return dlg;
  }
  function campoEntrada(c, valor) {
    var nome = c.id, attrs = { name: nome, id: "f-" + nome };
    if (c.obrig) attrs.required = true;
    switch (c.tipo) {
      case "longo": return h("textarea", Object.assign(attrs, { maxlength: "4000", value: valor || "" }));
      case "numero": return h("input", Object.assign(attrs, { type: "text", inputmode: "decimal", autocomplete: "off", maxlength: "30", value: numCampo(valor) }));
      case "moeda": return h("input", Object.assign(attrs, { type: "text", inputmode: "decimal", placeholder: "0,00", value: valor === "" || valor === undefined ? "" : fNum.format(valor).replace(/\./g, "") }));
      case "data": return h("input", Object.assign(attrs, { type: "date", value: valor || "" }));
      case "hora": return h("input", Object.assign(attrs, { type: "time", value: valor || "" }));
      case "tel": return h("input", Object.assign(attrs, { type: "tel", inputmode: "tel", maxlength: "40", value: valor || "" }));
      case "email": return h("input", Object.assign(attrs, { type: "email", maxlength: "120", value: valor || "" }));
      case "sel": return h("select", attrs, h("option", { value: "" }, "Escolha"), c.opcoes.map(function (o) { return h("option", { value: o, selected: valor === o }, o); }));
      case "ref": {
        var e2 = ENT[c.ref];
        var opts = ordenar(e2, regs(c.ref).filter(function (x) { return x._id === valor || refPassa(c, x); }), e2.titulo, 1);
        return h("select", attrs, h("option", { value: "" }, opts.length ? "Escolha" : "Cadastre em " + e2.plural + " primeiro"), c.refCompleto && valor && !opts.some(function (x) { return x._id === valor; }) ? h("option", { value: valor, selected: true }, "(removido)") : null, opts.map(function (r) { return h("option", { value: r._id, selected: valor === r._id }, c.refRotulo ? c.refRotulo.map(function (f) { return e2.mapa[f] ? texto(e2.mapa[f], r) : ""; }).filter(Boolean).join(" · ") || tituloReg(e2, r) : tituloReg(e2, r)); }));
      }
      case "simnao": return h("input", Object.assign(attrs, { type: "checkbox", checked: !!valor }));
      default: return h("input", Object.assign(attrs, { type: "text", maxlength: "300", value: valor || "" }));
    }
  }
  /* Cadastro (nome + preço) que alimenta as linhas de itens: Serviços na agenda, Produtos no pedido etc.
   * c.fonte vem do config.js; config.js antigo (sem fonte) acha o cadastro cujos nomes de exemplo batem com os do campo. */
  /* Extras (16/12/2026): ref com refOnde/puxar e calc doRef. */
  function refAlvo(c, r) {
    var cr = ENT[c.ent] && ENT[c.ent].mapa[c.calc[1]], e2 = cr && ENT[cr.ref];
    if (!e2 || !r[cr.id]) return null;
    var x = regs(e2.id).find(function (y) { return y._id === r[cr.id]; });
    return x ? { e: e2, r: x } : null;
  }
  function doRefTexto(c) {
    var cr = ENT[c.ent] && ENT[c.ent].mapa[c.calc[1]], cd = cr && ENT[cr.ref] && ENT[cr.ref].mapa[c.calc[2]];
    return !!cd && ["numero", "moeda", "itens", "calc"].indexOf(cd.tipo) < 0;
  }
  function refPassa(c, x) {
    return !c.refOnde || c.refOnde.every(function (cond) { return confere(ENT[c.ref], x, cond); });
  }
  function ligarPuxar(e, editores) {
    e.campos.forEach(function (c) {
      if (c.tipo !== "ref" || !c.puxar || !editores[c.id]) return;
      var e2 = ENT[c.ref];
      editores[c.id].addEventListener("change", function () {
        var x = regs(c.ref).find(function (y) { return y._id === editores[c.id].value; });
        if (!x) return;
        Object.keys(c.puxar).forEach(function (k) {
          var ed = editores[k], cl = e.mapa[k], cr = e2.mapa[c.puxar[k]];
          if (!ed || !cl || !cr) return;
          var v = cr.tipo === "calc" ? valorNum(cr, x) : x[cr.id];
          if (v === undefined || v === null || v === "") return;
          if (cl.tipo === "simnao") ed.checked = !!v;
          else if (cl.tipo === "moeda") ed.value = fNum.format(Number(v) || 0).replace(/\./g, "");
          else ed.value = cl.tipo === "numero" ? numCampo(Math.round(v * 100) / 100) : String(v);
          ed.dispatchEvent(new Event("input", { bubbles: true }));
        });
      });
    });
  }
  function cadastroValido(e2) {
    return e2 && e2.mapa.nome && e2.mapa.nome.tipo === "texto" && e2.mapa.preco && e2.mapa.preco.tipo === "moeda";
  }
  function fonteItens(c) {
    if (c.fonte === false) return null;
    if (typeof c.fonte === "string") return ENT[c.fonte] && c.fonte !== c.ent && cadastroValido(ENT[c.fonte]) ? ENT[c.fonte] : null;
    var ex = (c.ex || []).map(function (x) { return semAcento(x[0]); });
    if (!ex.length) return null;
    var melhor = null, maior = 0;
    C.entidades.forEach(function (e2) {
      if (e2.id === c.ent || !cadastroValido(e2)) return;
      var nomes = e2.mapa.nome.exFixo || [];
      var bate = nomes.filter(function (n) { return ex.indexOf(semAcento(n)) >= 0; }).length;
      if (bate > maior) { maior = bate; melhor = e2; }
    });
    return melhor && maior * 2 >= ex.length ? melhor : null;
  }
  /** Sugestões [nome, preço] das linhas: o que está cadastrado (só ativos) e os ajustes do config que não são do cadastro
   * (Desconto, Frete...); sem nada cadastrado, os exemplos do config. Preço vazio no cadastro = null (não preenche). */
  function sugestoesItens(c) {
    var e2 = fonteItens(c);
    var lista = e2 ? regs(e2.id) : [];
    if (!lista.length) return (c.ex || []).map(function (x) { return [String(x[0]), Number(x[1]) || 0]; });
    var vistos = {}, out = [];
    ordenar(e2, lista.slice(), "nome", 1).forEach(function (r) {
      var nome = String(r.nome || "").trim();
      var k = semAcento(nome);
      if (!nome || vistos[k] || (e2.mapa.ativo && r.ativo === false)) return;
      vistos[k] = 1;
      out.push([nome, typeof r.preco === "number" && isFinite(r.preco) ? r.preco : null, r._id]);
    });
    var padrao = (e2.mapa.nome.exFixo || []).map(semAcento);
    (c.ex || []).forEach(function (x) {
      var k = semAcento(x[0]);
      if (vistos[k] || padrao.indexOf(k) >= 0) return;
      vistos[k] = 1;
      out.push([String(x[0]), Number(x[1]) || 0]);
    });
    return out;
  }
  function editorItens(c, valor) {
    var linhas = (Array.isArray(valor) && valor.length ? valor : [{ d: "", q: 1, v: "" }]).map(function (x) { return c.vinculo && x.p ? { d: x.d, q: x.q, v: x.v, p: x.p } : { d: x.d, q: x.q, v: x.v }; });
    var box = h("div", { class: "itens-box", "data-itens": c.id });
    var tot = h("div", { class: "total-itens" });
    var tbody = h("tbody");
    var sugestoes = null;
    var sug = sugestoesItens(c);
    if (sug.length) {
      sugestoes = h("datalist", { id: "sug-" + c.id }, sug.map(function (x) { return h("option", { value: x[0] }); }));
    }
    function achar(texto) {
      var t = semAcento(String(texto || "").trim());
      if (!t) return null;
      return sug.find(function (x) { return semAcento(x[0]) === t; }) || null;
    }
    function recalcular() {
      tot.textContent = (c.rotuloTotal || "Total") + ": " + moeda(linhas.reduce(function (a, l) { return a + (numBR(l.q) || 0) * (numBR(l.v) || 0); }, 0));
    }
    function desenhar() {
      tbody.textContent = "";
      linhas.forEach(function (l, i) {
        var tdTot = h("td", { class: "tot", "data-rotulo": "Total" });
        function atual() { tdTot.textContent = moeda((numBR(l.q) || 0) * (numBR(l.v) || 0)); recalcular(); }
        var d = h("input", { type: "text", maxlength: "200", value: l.d || "", "aria-label": (c.colDesc || "Descrição") + " " + (i + 1), list: sugestoes ? "sug-" + c.id : null, "data-item": "d",
          oninput: function () {
            l.d = d.value;
            if (c.vinculo) { var mv = achar(d.value); if (mv && mv[2]) l.p = mv[2]; else delete l.p; }
            // preenche o valor quando está vazio ou 0,00 ou quando foi o próprio sistema que preencheu (troca de serviço);
            // valor digitado pela pessoa fica
            if (!numBR(l.v) || l.auto) { var m = achar(d.value); if (m && m[1] !== null) { l.v = m[1]; l.auto = true; v.value = fNum.format(m[1]).replace(/\./g, ""); atual(); } }
          } });
        var q = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", maxlength: "30", value: numCampo(l.q), "aria-label": "Quantidade " + (i + 1), style: "width:74px", "data-item": "q", oninput: function () { l.q = q.value; atual(); } });
        var v = h("input", { type: "text", inputmode: "decimal", placeholder: "0,00", value: typeof l.v === "number" ? fNum.format(l.v).replace(/\./g, "") : l.v || "", "aria-label": "Valor unitário " + (i + 1), style: "width:110px", "data-item": "v", oninput: function () { l.v = v.value; l.auto = false; atual(); } });
        tbody.appendChild(h("tr", null, h("td", null, d), h("td", { "data-rotulo": "Qtd." }, q), h("td", { "data-rotulo": "Valor" }, v), tdTot,
          h("td", null, h("button", { type: "button", class: "btn icone peq perigo", "aria-label": "Remover linha " + (i + 1), onclick: function () { linhas.splice(i, 1); if (!linhas.length) linhas.push({ d: "", q: 1, v: "" }); desenhar(); } }, icone("fechar", 16)))));
        tdTot.textContent = moeda((numBR(l.q) || 0) * (numBR(l.v) || 0));
      });
      recalcular();
    }
    desenhar();
    box.appendChild(h("table", { class: "itens" }, h("thead", null, h("tr", null, h("th", null, c.colDesc || "Descrição"), h("th", null, "Qtd."), h("th", null, "Valor"), h("th", null, "Total"), h("th"))), tbody));
    if (sugestoes) box.appendChild(sugestoes);
    box.appendChild(h("button", { type: "button", class: "btn peq", style: "margin-top:6px", onclick: function () { linhas.push({ d: "", q: 1, v: "" }); desenhar(); } }, icone("mais", 16), "Adicionar linha"));
    box.appendChild(tot);
    box.erro = function () {
      for (var i = 0; i < linhas.length; i++) {
        if (isNaN(numBR(linhas[i].q))) return "Quantidade inválida na linha " + (i + 1) + ".";
        if (isNaN(numBR(linhas[i].v))) return "Valor inválido na linha " + (i + 1) + ".";
        if (casasDemais(linhas[i].v)) return "Use até 2 casas depois da vírgula no valor da linha " + (i + 1) + ".";
      }
      return null;
    };
    box.ler = function () {
      return linhas.map(function (l) { var o = { d: String(l.d || "").trim(), q: numBR(l.q) || 0, v: numBR(l.v) || 0 }; if (c.vinculo && l.p) o.p = l.p; return o; }).filter(function (l) { return l.d || l.v; });
    };
    return box;
  }
  /* Extras 2: contas do registro mostradas ao vivo no formulário (resumoForm). */
  function ligarResumo(e, editores, base, corpo) {
    var caixa = h("div", { class: "campo largo resumo-form", "aria-live": "polite" });
    function atualizar() {
      var r = Object.assign({}, base);
      e.campos.forEach(function (c) {
        var ed = editores[c.id];
        if (!ed) return;
        if (c.tipo === "itens") r[c.id] = ed.ler();
        else if (c.tipo === "simnao") r[c.id] = ed.checked;
        else if (c.tipo === "moeda" || c.tipo === "numero") { var n = ed.value.trim() === "" ? "" : numBR(ed.value); r[c.id] = n === "" || !isFinite(n) ? "" : n; }
        else r[c.id] = ed.value;
      });
      caixa.textContent = "";
      e.resumoForm.forEach(function (id) { var c = e.mapa[id]; if (c) caixa.appendChild(h("div", { class: "total-itens" }, c.rotulo + ": " + texto(c, r))); });
    }
    var apos = e.resumoApos && corpo.querySelector('[data-campo="' + e.resumoApos + '"]');
    if (apos && apos.nextSibling) corpo.insertBefore(caixa, apos.nextSibling); else corpo.appendChild(caixa);
    corpo.addEventListener("input", atualizar);
    corpo.addEventListener("change", atualizar);
    corpo.addEventListener("click", function () { setTimeout(atualizar, 0); });
    atualizar();
  }
  /* Extras 3 (16/12/2026): ref com limite (não vende mais do que há) e exclusivo (aparelho da troca uma vez só). */
  function conferirLimites(e, dados, base, novo, r, corpo) {
    var erros = 0;
    function marca(id, msg) {
      var cx = corpo.querySelector('[data-campo="' + id + '"]');
      if (!cx || cx.classList.contains("invalido")) return;
      erros++;
      cx.classList.add("invalido");
      cx.appendChild(h("span", { class: "erro", role: "alert" }, msg));
    }
    (e.conferir || []).forEach(function (k) { if (k.se.every(function (cd) { return confere(e, dados, cd); })) marca(k.campo, k.msg); });
    e.campos.forEach(function (c) {
      if (c.tipo !== "ref" || !dados[c.id] || !(c.limite || c.exclusivo)) return;
      var e2 = ENT[c.ref], alvo = regs(c.ref).find(function (x) { return x._id === dados[c.id]; });
      if (!e2 || !alvo) return;
      var X = c.exclusivo, contaX = function (x) { return X === true || !X.conta || X.conta.every(function (cd) { return confere(e, x, cd); }); };
      if (X && X.diferenteDe && dados[X.diferenteDe] === dados[c.id]) marca(c.id, "Escolha um registro diferente do campo " + (e.mapa[X.diferenteDe] ? e.mapa[X.diferenteDe].rotulo.replace(/[*]$/, "") : X.diferenteDe) + ".");
      if (X && contaX(dados) && regs(e.id).some(function (x) { return x !== r && x[c.id] === dados[c.id] && contaX(x); })) marca(c.id, tituloReg(e2, alvo) + " já está em outro cadastro de " + e.plural.toLowerCase() + ".");
      var L = c.limite;
      if (!L) return;
      function conta(x) { return !L.conta || L.conta.every(function (cd) { return confere(e, x, cd); }); }
      if (!conta(dados)) return;
      var q = L.qtd ? Number(dados[L.qtd]) || 0 : 1;
      if (L.qtd && !(q > 0)) { marca(L.qtd, "A quantidade precisa ser maior que zero."); return; }
      var livre = valorNum(e2.mapa[L.disp], alvo);
      if (!novo && base[c.id] === dados[c.id] && conta(base)) livre += L.qtd ? Number(base[L.qtd]) || 0 : 1;
      if (q > livre + 1e-9) marca(L.qtd || c.id, livre > 0 ? "Só há " + fNum.format(livre) + " disponível em " + tituloReg(e2, alvo) + "." : tituloReg(e2, alvo) + " não tem mais disponível.");
    });
    return erros;
  }
  /* Extras 4 (22/12/2026): aviso no alto da tela quando o registro salvo deixa o produto no mínimo ou abaixo. */
  function mostrarAvisoMinimo(e, r) {
    var A = e.avisoMinimo, e2 = ENT[e.mapa[A.ref].ref];
    var p = regs(e2.id).find(function (x) { return x._id === r[A.ref]; });
    if (!p || (A.se && !A.se.every(function (cd) { return confere(e, r, cd); }))) return;
    var atual = Math.round(valorNum(e2.mapa[A.atual], p) * 100) / 100, minimo = valorNum(e2.mapa[A.minimo], p);
    if (atual > minimo) return;
    var un = A.unidade && p[A.unidade] ? " " + p[A.unidade] : "", nome = tituloReg(e2, p);
    var titulo = atual < 0 ? "Saída maior que o estoque" : atual === 0 ? "Estoque zerado" : "Estoque acabando";
    var msg = atual < 0 ? nome + " ficou com " + fNum.format(atual) + un + ". Confira a quantidade lançada ou registre a entrada que faltou."
      : nome + " ficou com " + fNum.format(atual) + un + (minimo > 0 ? " (mínimo " + fNum.format(minimo) + ")" : "") + ". Hora de repor.";
    var caixa = h("div", { class: "aviso alerta", id: "aviso-minimo", role: "alert" }, h("p", null, h("strong", null, titulo + ": "), msg),
      h("button", { type: "button", class: "btn peq", onclick: function () { caixa.remove(); } }, "Entendi"));
    main.insertBefore(caixa, main.firstChild);
  }
  function abrirForm(e, r, preset, titulo) {
    sincronizar();
    if (r) r = porId(e, r._id) || r;
    var idNovo = novoId(), visto = r, recriar = false; // visto: última versão do registro que a pessoa viu
    var d = dialogo();
    var novo = !r;
    var base = r || {};
    var editores = {};
    var corpo = h("div", { class: "dlg-corpo" });
    e.campos.forEach(function (c) {
      if (c.tipo === "calc") return;
      var valor = novo ? (preset && preset[c.id] !== undefined ? preset[c.id] : c.padrao === "hoje" ? hoje() : c.padrao !== undefined ? c.padrao : c.tipo === "sel" && c.obrig && !c.semPadrao ? c.opcoes[0] : "") : base[c.id];
      var rot = h("span", null, c.rotulo, c.obrig ? h("span", { class: "obrig", "aria-hidden": "true" }, " *") : null);
      if (c.tipo === "itens") {
        var ed = editorItens(c, valor);
        editores[c.id] = ed;
        corpo.appendChild(h("div", { class: "campo largo", "data-campo": c.id }, rot, ed));
        return;
      }
      var inp = campoEntrada(c, valor);
      editores[c.id] = inp;
      var largo = c.tipo === "longo" || c.largo;
      if (c.tipo === "simnao") corpo.appendChild(h("label", { class: "campo" + (largo ? " largo" : ""), "data-campo": c.id, style: "flex-direction:row;align-items:center;gap:10px" }, inp, rot));
      else corpo.appendChild(h("label", { class: "campo" + (largo ? " largo" : ""), "data-campo": c.id }, rot, inp, c.ajuda ? h("small", { class: "ajuda" }, c.ajuda) : null));
    });
    ligarPuxar(e, editores);
    d.atualizarRefs = function () {
      e.campos.forEach(function (c) {
        if (c.tipo !== "ref") return;
        var ed = editores[c.id], v = ed.value, nova = campoEntrada(c, v);
        if (v && !porId(ENT[c.ref], v) && !Array.prototype.some.call(nova.options, function (o) { return o.value === v; })) nova.appendChild(h("option", { value: v }, "(apagado em outra aba)"));
        ed.textContent = "";
        while (nova.firstChild) ed.appendChild(nova.firstChild);
        ed.value = v;
      });
    };
    if (e.resumoForm) ligarResumo(e, editores, base, corpo);
    var form = h("form", { method: "dialog", novalidate: true, onsubmit: async function (ev) {
      ev.preventDefault();
      tirarAvisoFixo();
      sincronizar();
      var dados = {}, erros = 0, atual = novo ? null : porId(e, base._id);
      corpo.querySelectorAll(".campo").forEach(function (x) { x.classList.remove("invalido"); var er = x.querySelector(".erro"); if (er) er.remove(); });
      e.campos.forEach(function (c) {
        if (c.tipo === "calc") return;
        var ed = editores[c.id], v;
        if (c.tipo === "itens") v = ed.ler();
        else if (c.tipo === "simnao") v = ed.checked;
        else if (c.tipo === "moeda" || c.tipo === "numero") { v = ed.value.trim() === "" ? "" : numBR(ed.value); }
        else v = ed.value.trim();
        var erro = null;
        if (c.obrig && (v === "" || (Array.isArray(v) && !v.length))) erro = "Preencha este campo.";
        else if ((c.tipo === "moeda" || c.tipo === "numero") && v !== "" && !isFinite(v)) erro = c.tipo === "moeda" ? "Valor inválido. Use vírgula nos centavos e ponto só no milhar (ex.: 1.500,50)." : "Número inválido. Use vírgula para a parte quebrada (ex.: 2,5) e ponto só no milhar (ex.: 1.500).";
        else if (c.naoNegativo && v < 0 && v !== base[c.id]) erro = "Não pode ser negativo.";
        else if (c.maiorQueZero && v !== "" && !(limparValor(c, v) > 0)) erro = c.maiorQueZero;
        else if ((c.tipo === "moeda" || c.tipo === "numero") && casasDemais(v)) erro = "Use até 2 casas depois da vírgula.";
        else if (c.tipo === "itens" && ed.erro()) erro = ed.erro();
        else if (c.tipo === "ref" && v && v !== base[c.id] && !porId(ENT[c.ref], v)) erro = "Este cadastro foi apagado em outra aba. Escolha outro.";
        else if (c.tipo === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) erro = "E-mail inválido.";
        if (erro) {
          erros++;
          var cx = corpo.querySelector('[data-campo="' + c.id + '"]');
          cx.classList.add("invalido");
          cx.appendChild(h("span", { class: "erro", role: "alert" }, erro));
        }
        dados[c.id] = v;
      });
      // outra aba mexeu neste registro: o que a pessoa não tocou vem da versão atual; o que ela mudou fica
      var mudados = {}, conflitos = [];
      if (atual) e.campos.forEach(function (c) {
        if (c.tipo === "calc") return;
        function cmp(x) { return JSON.stringify(limparValor(c, x)); }
        if (cmp(dados[c.id]) === cmp(base[c.id])) { dados[c.id] = atual[c.id]; return; }
        mudados[c.id] = dados[c.id];
        if (cmp(atual[c.id]) !== cmp(visto[c.id]) && cmp(atual[c.id]) !== cmp(dados[c.id])) conflitos.push(c);
      });
      erros += conferirLimites(e, dados, atual || base, novo || !atual, atual, corpo);
      if (erros) { var pri = corpo.querySelector(".invalido input, .invalido select, .invalido textarea"); if (pri) pri.focus(); return; }
      if (!novo && !atual && !recriar) {
        recriar = true;
        avisoFixo("Registro apagado em outra aba", ["Nada foi salvo e o que você digitou continua aqui. Para guardar assim mesmo, toque em Salvar de novo."]);
        return;
      }
      if (conflitos.length) {
        var antesDele = visto;
        visto = atual;
        avisoFixo("Este registro mudou em outra aba" + (conflitos.length > 1 ? " (" + conflitos.length + " campos)" : ""), ["Toque em Salvar de novo para ficar com o que está nesta janela, ou em Cancelar para manter o da outra aba."].concat(conflitos.map(function (c) { return c.rotulo + ": lá está “" + (texto(c, atual) || "vazio") + "”, antes era “" + (texto(c, antesDele) || "vazio") + "”."; })));
        return;
      }
      var agora = new Date().toISOString(), limpo = limparRegistro(e, Object.assign({}, base, dados, { _alterado: agora }));
      if (novo) { limpo._id = idNovo; limpo._n = 0; limpo._criado = agora; }
      if (await gravar(!atual ? function () { inserir(e, [limpo]); } : function () {
        var l = regs(e.id), i = l.findIndex(function (x) { return x._id === limpo._id; });
        if (i < 0) return false;
        l[i] = limparRegistro(e, Object.assign({}, l[i], mudados, { _alterado: agora }));
      })) {
        limpo = porId(e, limpo._id);
        d.close();
        toast(novo ? e.nome + (e.fem ? " cadastrada." : " cadastrado.") : "Alterações salvas.");
        render();
        if (e.avisoMinimo) mostrarAvisoMinimo(e, limpo);
      }
    } },
      h("div", { class: "dlg-cab" }, h("h2", null, titulo || (novo ? novoRot(e) : e.nome + " nº " + numero(r))),
        h("button", { type: "button", class: "btn icone", "aria-label": "Fechar", onclick: function () { d.close(); } }, icone("fechar"))),
      corpo,
      h("div", { class: "dlg-pe" },
        !novo && e.imprimir ? h("button", { type: "button", class: "btn", onclick: function () { d.close(); sincronizar(); imprimirRegistro(e, porId(e, r._id) || r); } }, icone("imprimir", 18), "Imprimir") : null,
        !novo ? h("button", { type: "button", class: "btn perigo", onclick: function () { d.close(); apagar(e, r); } }, icone("lixo", 18), "Apagar") : null,
        h("button", { type: "button", class: "btn", onclick: function () { d.close(); } }, "Cancelar"),
        h("button", { type: "submit", class: "btn primario", id: "btn-salvar" }, "Salvar")));
    d.appendChild(form);
    d.showModal();
    var primeiro = corpo.querySelector("input,select,textarea");
    if (primeiro) primeiro.focus();
  }
  function confirmar(titulo, msg, rotuloSim) {
    return new Promise(function (ok) {
      var d = dialogo("pequeno");
      var resp = false;
      d.addEventListener("close", function () { ok(resp); });
      d.appendChild(h("form", { method: "dialog" },
        h("div", { class: "dlg-cab" }, h("h2", null, titulo)),
        h("div", { class: "dlg-corpo" }, msg.split("\n").map(function (p) { return h("p", null, p); })),
        h("div", { class: "dlg-pe" }, h("button", { type: "button", class: "btn", onclick: function () { d.close(); } }, "Cancelar"),
          h("button", { type: "button", class: "btn perigo cheio", id: "confirmar-sim", onclick: function () { resp = true; d.close(); } }, rotuloSim || "Confirmar"))));
      d.showModal();
    });
  }
  /** O que acontece com quem aponta para este registro. */
  function efeitoApagar(e, r) {
    var usos = [], itens = [];
    C.entidades.forEach(function (e2) {
      var n = regs(e2.id).filter(function (x) { return e2.campos.some(function (c) { return c.tipo === "ref" && c.ref === e.id && x[c.id] === r._id; }); }).length;
      if (n) usos.push(n + " em " + e2.plural);
      var m = regs(e2.id).filter(function (x) { return e2.campos.some(function (c) { return c.tipo === "itens" && Array.isArray(x[c.id]) && x[c.id].some(function (it) { return it.p === r._id; }); }); }).length;
      if (m) itens.push(m + " em " + e2.plural);
    });
    return (usos.length ? "\nTem registros ligados a este cadastro: " + usos.join(", ") + ". Eles continuam, mas mostram “(removido)” no lugar do nome." : "") + (itens.length ? "\nAparece nos itens de: " + itens.join(", ") + ". As linhas já lançadas continuam com o nome." : "");
  }
  function apagar(e, r) {
    sincronizar();
    confirmar("Apagar " + e.nome.toLowerCase() + "?", "“" + tituloReg(e, r) + "” será " + (e.fem ? "apagada" : "apagado") + " da sua agenda na nuvem. Esta ação não pode ser desfeita (a não ser por um backup)." + efeitoApagar(e, r) + (e.avisoApagar ? "\n" + e.avisoApagar : ""), "Apagar").then(async function (sim) {
      if (!sim) return;
      if (!await gravar(function () { estado.dados[e.id] = regs(e.id).filter(function (x) { return x._id !== r._id; }); })) { render(); return; }
      toast(e.nome + (e.fem ? " apagada." : " apagado."));
      render();
    });
  }

  /* ---------- impressão ---------- */
  function cabecalhoDoc() {
    var m = marca();
    var contato = [m.telefone, m.email, m.documento].filter(Boolean).join(" · ");
    return h("div", { class: "doc-cab" }, m.logo ? h("img", { src: m.logo, alt: "" }) : null,
      h("div", null, h("h1", null, m.nome), contato ? h("div", null, contato) : null, m.endereco ? h("div", null, m.endereco) : null));
  }
  function imprimir(conteudo) {
    var area = document.getElementById("impressao");
    area.textContent = "";
    area.appendChild(conteudo);
    // palavra enorme (mais de 20 letras) pode quebrar; senão alarga a tabela e corta a borda do papel
    area.querySelectorAll(".rel-lista td").forEach(function (td) { if (!td.children.length && /\S{21}/.test(td.textContent)) td.textContent = td.textContent.replace(/\S{20}(?=\S)/g, "$&\u200b"); });
    window.print();
  }
  function imprimirRegistro(e, r) {
    var P = e.imprimir || {};
    var m = marca();
    var doc = h("div", null, cabecalhoDoc());
    doc.appendChild(h("h2", null, (P.titulo || e.nome) + " nº " + numero(r)));
    var linhas = e.campos.filter(function (c) { return c.tipo !== "itens" && (P.campos ? P.campos.indexOf(c.id) >= 0 : true) && texto(c, r) !== ""; });
    doc.appendChild(h("table", null, h("tbody", null, linhas.map(function (c) { return h("tr", null, h("th", { style: "width:32%" }, c.rotulo), h("td", null, texto(c, r))); }))));
    e.campos.filter(function (c) { return c.tipo === "itens"; }).forEach(function (c) {
      var it = r[c.id] || [];
      if (!it.length) return;
      doc.appendChild(h("h2", null, c.rotulo));
      doc.appendChild(h("table", null, h("thead", null, h("tr", null, h("th", null, c.colDesc || "Descrição"), h("th", { class: "num" }, "Qtd."), h("th", { class: "num" }, "Valor unit."), h("th", { class: "num" }, "Total"))),
        h("tbody", null, it.map(function (x) { return h("tr", null, h("td", null, x.d), h("td", { class: "num" }, fNum.format(x.q)), h("td", { class: "num" }, moeda(x.v)), h("td", { class: "num" }, moeda(x.q * x.v))); }))));
      doc.appendChild(h("div", { class: "total" }, "Total: " + moeda(totalItens(it))));
    });
    if (P.texto) doc.appendChild(h("p", { class: "rodape-doc" }, P.texto));
    if (m.rodape) doc.appendChild(h("p", { class: "rodape-doc" }, m.rodape));
    doc.appendChild(h("p", { class: "rodape-doc" }, "Emitido em " + dataBR(hoje())));
    if (P.assinaturas && P.assinaturas.length) doc.appendChild(h("div", { class: "assin" }, P.assinaturas.map(function (a) { return h("div", null, a); })));
    imprimir(doc);
  }

  /* ---------- relatórios ---------- */
  var PERIODOS = [["mes", "Este mês"], ["mesPassado", "Mês passado"], ["3meses", "Últimos 3 meses"], ["ano", "Este ano"], ["tudo", "Tudo"]];
  function telaRelatorios() {
    var R = C.relatorios;
    main.appendChild(cabeca("Relatórios"));
    var selR = h("select", { id: "rel-escolha", "aria-label": "Relatório", onchange: function () { ui.relatorio = +selR.value; desenhar(); } }, R.map(function (r, i) { return h("option", { value: String(i), selected: ui.relatorio === i }, r.titulo); }));
    var selP = h("select", { id: "rel-periodo", "aria-label": "Período", onchange: function () { ui.periodoRel = selP.value; desenhar(); } }, PERIODOS.map(function (p) { return h("option", { value: p[0], selected: ui.periodoRel === p[0] }, p[1]); }));
    var saida = h("div");
    var conteudoAtual = null;
    var filtrosRel = R.some(function (g) { return g.lista; }) ? h("span", { class: "rel-filtros" }) : null;
    if (filtrosRel) selR.classList.add("rel-escolha-larga");
    main.appendChild(h("div", { class: "ferramentas" }, selR, selP, filtrosRel,
      h("button", { class: "btn", id: "rel-csv", onclick: function () { if (conteudoAtual && conteudoAtual.csv) conteudoAtual.csv(); else if (conteudoAtual) exportarRelatorio(conteudoAtual.g, conteudoAtual.dados); } }, icone("baixar", 18), "CSV"),
      h("button", { class: "btn", id: "rel-imprimir", onclick: function () {
        if (!conteudoAtual) return;
        if (conteudoAtual.doc) { imprimir(conteudoAtual.doc()); return; }
        var copia = conteudoAtual.no.cloneNode(true);
        if (filtrosRel) copia.querySelectorAll("table").forEach(function (t) { t.className = "rel-lista"; }); // tabela no papel, não cartões
        var doc = h("div", null, cabecalhoDoc(), h("h2", null, conteudoAtual.g.titulo + " · " + PERIODOS.find(function (p) { return p[0] === ui.periodoRel; })[1]), copia);
        imprimir(doc);
      } }, icone("imprimir", 18), "Imprimir")));
    main.appendChild(saida);
    function desenhar() {
      saida.textContent = "";
      var g = R[ui.relatorio] || R[0];
      if (filtrosRel) { filtrosRel.textContent = ""; selP.hidden = !!g.lista && !ENT[g.ent].periodo; }
      if (g.lista) { conteudoAtual = relatorioLista(g, saida, filtrosRel, desenhar); return; }
      var dados = agrupar(g, ENT[g.ent].periodo || g.data ? ui.periodoRel : "tudo");
      var e = ENT[g.ent];
      var rotGrupo = g.por === "mes" ? "Mês" : g.por === "dsem" ? "Dia da semana" : (e.mapa[g.por] ? e.mapa[g.por].rotulo : "Grupo");
      var tabela = h("table", { class: "tabela" },
        h("thead", null, h("tr", null, h("th", null, rotGrupo), h("th", { class: "num" }, g.rotuloQtd || "Quantidade"), g.somar || g.saldo ? h("th", { class: "num" }, g.rotuloValor || "Valor") : null)),
        h("tbody", null, dados.linhas.map(function (l) {
          return h("tr", null, h("td", { "data-rotulo": rotGrupo }, l.rotulo), h("td", { class: "num", "data-rotulo": g.rotuloQtd || "Quantidade" }, String(l.qtd)), g.somar || g.saldo ? h("td", { class: "num", "data-rotulo": g.rotuloValor || "Valor" }, fmtValor(l.total, dados.moeda)) : null);
        })),
        h("tfoot", null, h("tr", null, h("td", null, "Total"), h("td", { class: "num", "data-rotulo": g.rotuloQtd }, String(dados.qtd)), g.somar || g.saldo ? h("td", { class: "num", "data-rotulo": g.rotuloQtd && g.rotuloValor }, fmtValor(dados.total, dados.moeda)) : null)));
      var no = h("div", null, h("section", { class: "cartao", style: "margin-bottom:14px" }, h("h2", null, g.titulo), filtrosRel && !dados.linhas.length && regs(e.id).length && (e.periodo || g.data) && ui.periodoRel !== "tudo" ? vazioNoPeriodo() : grafico(g, dados)), dados.linhas.length ? h("div", { class: "tabela-wrap" }, tabela) : null);
      saida.appendChild(no);
      conteudoAtual = { g: g, dados: dados, no: no };
    }
    desenhar();
  }

  /* Extras 4 (22/12/2026): relatório linha a linha (g.lista), com filtros, total, CSV e impressão. */
  function vazioNoPeriodo(comFiltro) {
    return h("div", { class: "cartao vazio" }, h("p", null, "Nada encontrado em “" + PERIODOS.find(function (p) { return p[0] === ui.periodoRel; })[1] + "”" + (comFiltro ? " com esse filtro" : "") + "."),
      h("button", { type: "button", class: "btn", id: "rel-tudo", onclick: function () { var p = document.getElementById("rel-periodo"); p.value = "tudo"; p.dispatchEvent(new Event("change")); p.focus(); } }, "Ver todo o período"));
  }
  function relatorioLista(g, saida, filtrosEl, redesenhar) {
    var e = ENT[g.ent], cols = g.colunas.map(function (id) { return e.mapa[id]; });
    var temPeriodo = !!e.periodo, chaveF = String(ui.relatorio), S = g.situacao;
    ui.filtrosRel = ui.filtrosRel || {};
    var F = ui.filtrosRel[chaveF] || (ui.filtrosRel[chaveF] = {});
    var lista = filtrar(e, g.onde), escolhidos = [];
    if (temPeriodo && ui.periodoRel !== "tudo") lista = lista.filter(function (r) { return noPeriodo(r[e.periodo], ui.periodoRel); });
    (g.filtros || []).forEach(function (fid) {
      var c = e.mapa[fid], ops = opcoesFiltro(c);
      if (F[fid] && !ops.some(function (o) { return o[0] === F[fid]; })) delete F[fid];
      var sel = h("select", { "aria-label": "Filtrar por " + c.rotulo, "data-filtro-rel": fid, onchange: function () { F[fid] = sel.value; redesenhar(); var n = filtrosEl.querySelector('[data-filtro-rel="' + fid + '"]'); if (n) n.focus(); } },
        h("option", { value: "" }, c.rotulo + ": todos"), ops.map(function (o) { return h("option", { value: o[0], selected: F[fid] === o[0] }, o[1]); }));
      filtrosEl.appendChild(sel);
      if (F[fid]) {
        lista = lista.filter(function (r) { return r[fid] === F[fid]; });
        escolhidos.push(c.rotulo + ": " + ops.find(function (o) { return o[0] === F[fid]; })[1]);
      }
    });
    if (g.ordem) ordenar(e, lista, g.ordem.replace(/^-/, ""), g.ordem[0] === "-" ? -1 : 1);
    function ehNum(c) { return c.tipo === "moeda" || c.tipo === "numero" || (c.tipo === "calc" && !(c.calc[0] === "doRef" && doRefTexto(c))); }
    function porUnidade(c) {
      var m = {}, ord = [];
      lista.forEach(function (r) { var u = texto(e.mapa[g.somarPor], r); if (m[u] === undefined) { m[u] = 0; ord.push(u); } m[u] += valorNum(c, r); });
      return h("span", null, ord.sort().map(function (u, i) { return [i ? " · " : "", h("span", { class: "rel-parte" }, fNum.format(m[u]) + (u ? " " + u : ""))]; }));
    }
    function somaDe(c) { return lista.reduce(function (a, r) { return a + valorNum(c, r); }, 0); }
    function situ(r) { return S.se.every(function (cd) { return confere(e, r, cd); }); }
    function tabela(paraTela, linhas) {
      var somar = g.somar || [];
      return h("table", { class: paraTela ? "tabela rel-lista" : "rel-lista" },
        h("thead", null, h("tr", null, comS(cols.map(function (c) { return h("th", { class: ehNum(c) ? "num" : null, scope: "col" }, c.rotulo); }), S && h("th", { scope: "col" }, S.rotulo)))),
        paraTela ? h("tbody", null, linhas.map(linha)) : [h("tbody", null, linhas.slice(0, -3).map(linha)), h("tbody", { class: "rel-fim" }, linhas.slice(-3).map(linha), somar.length ? h("tr", null, h("td", { colspan: cols.length + (S ? 1 : 0) }, h("strong", null, "Total"), somar.map(function (id) { var c = e.mapa[id]; return [" · " + c.rotulo + ": ", h("strong", null, totalDe(c))]; }))) : null)],
        paraTela && somar.length ? h("tfoot", null, h("tr", null, comS(cols.map(function (c, i) {
          var v = somar.indexOf(c.id) >= 0 ? totalDe(c) : i === 0 ? "Total" : "";
          return h("td", { class: ehNum(c) ? "num" : null, "data-rotulo": i === 0 || !v ? "" : c.rotulo }, v);
        }), S && h("td")))) : null);
      function totalDe(c) { return g.somarPor && c.tipo !== "moeda" && c.formato !== "moeda" ? porUnidade(c) : fmtValor(somaDe(c), c.tipo === "moeda" || c.formato === "moeda"); }
      function linha(r) {
          return h("tr", null, comS(cols.map(function (c) { return h("td", { class: ehNum(c) ? "num" : null, "data-rotulo": c.rotulo }, texto(c, r) || "—"); }),
            S && h("td", { "data-rotulo": S.rotulo }, situ(r) ? h("strong", { class: "rel-alerta" }, S.sim) : S.nao)));
      }
    }
    function comS(celulas, s) { if (s) celulas.splice(1, 0, s); return celulas; } // a situação vem logo depois do nome
    var periodo = temPeriodo ? PERIODOS.find(function (p) { return p[0] === ui.periodoRel; })[1] : "Em " + dataBR(hoje());
    var resumo = [periodo].concat(escolhidos, lista.length + " " + (g.contagem || ["registro", "registros"])[lista.length === 1 ? 0 : 1]).join(" · ");
    var nota = "";
    if (g.fora && !F[g.fora.sem]) {
      var nFora = filtrar(e, g.fora.se).filter(function (r) { return (!temPeriodo || ui.periodoRel === "tudo" || noPeriodo(r[e.periodo], ui.periodoRel)) && (g.filtros || []).every(function (fid) { return !F[fid] || r[fid] === F[fid]; }); }).length;
      if (nFora) nota = nFora + " " + g.fora.textos[nFora === 1 ? 0 : 1];
    }
    saida.appendChild(h("h2", { class: "rel-titulo" }, g.titulo));
    saida.appendChild(h("p", { class: "contagem", id: "rel-resumo", "aria-live": "polite" }, resumo));
    if (nota) saida.appendChild(h("p", { class: "contagem", id: "rel-fora" }, nota));
    var cabem = e.porVez || Infinity, caixa = h("div");
    function pintar() {
      caixa.textContent = "";
      caixa.appendChild(h("div", { class: "tabela-wrap" }, tabela(true, lista.length > cabem ? lista.slice(0, cabem) : lista)));
      if (lista.length > cabem) caixa.appendChild(botaoMais(cabem, lista.length, function () { cabem += e.porVez; pintar(); }));
    }
    if (lista.length) pintar();
    saida.appendChild(lista.length ? caixa : regs(e.id).length && temPeriodo && ui.periodoRel !== "tudo" ? vazioNoPeriodo(escolhidos.length) : h("div", { class: "cartao vazio" }, regs(e.id).length ? "Nada encontrado com esse período ou filtro." : "Ainda não há registros em " + e.plural + "."));
    return {
      doc: function () { return h("div", null, cabecalhoDoc(), h("h2", null, g.titulo), h("p", null, resumo), nota ? h("p", null, nota) : null, tabela(false, lista), h("p", { class: "rodape-doc" }, "Emitido em " + dataBR(hoje()))); },
      csv: function () {
        var linhas = [comS(cols.map(function (c) { return celulaCsv(c.rotulo); }), S && celulaCsv(S.rotulo)).join(";")];
        // número negativo sai como número (a proteção contra fórmula o transformaria em texto na planilha)
        lista.forEach(function (r) { linhas.push(comS(cols.map(function (c) { var v = valorCsv(c, r); return ehNum(c) && /^-?\d+(,\d+)?$/.test(v) ? v : celulaCsv(v); }), S && celulaCsv(situ(r) ? S.sim : S.nao)).join(";")); });
        baixar(slug(g.titulo) + "-" + hoje() + ".csv", "﻿" + linhas.join("\r\n"), "text/csv;charset=utf-8");
        toast("CSV baixado: " + lista.length + (lista.length === 1 ? " linha." : " linhas."));
      },
    };
  }

  /* ---------- CSV ---------- */
  function celulaCsv(v) {
    var t = String(v === null || v === undefined ? "" : v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // evita fórmula ao abrir no Excel
    return /[";\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function valorCsv(c, r) {
    var v = r[c.id];
    if (c.tipo === "itens") return (v || []).map(function (i) { return [i.d, fNum.format(i.q), fNum.format(i.v)].join(" | "); }).join(" ; ");
    if (c.tipo === "moeda" || c.tipo === "numero") return v === "" ? "" : String(v).replace(".", ",");
    if (c.tipo === "calc" && c.calc[0] === "doRef" && doRefTexto(c)) return texto(c, r);
    if (c.tipo === "calc") return String(Math.round(valorNum(c, r) * 100) / 100).replace(".", ",");
    return texto(c, r);
  }
  function exportarCSV(e, lista) {
    var cols = e.campos;
    var linhas = [["Nº"].concat(cols.map(function (c) { return c.rotulo; })).map(celulaCsv).join(";")];
    lista.forEach(function (r) { linhas.push([numero(r)].concat(cols.map(function (c) { return valorCsv(c, r) || (c.obrig ? VAZIO : ""); })).map(celulaCsv).join(";")); });
    baixar(slug(marca().nome) + "-" + e.id + "-" + hoje() + ".csv", "﻿" + linhas.join("\r\n"), "text/csv;charset=utf-8");
    toast("CSV de " + e.plural.toLowerCase() + " baixado.");
  }
  function exportarRelatorio(g, dados) {
    var linhas = [["Grupo", g.rotuloQtd || "Quantidade", (g.rotuloQtd && g.rotuloValor) || "Valor"].join(";")];
    dados.linhas.forEach(function (l) { linhas.push([celulaCsv(l.rotulo), l.qtd, String(Math.round(l.total * 100) / 100).replace(".", ",")].join(";")); });
    baixar(slug(g.titulo) + "-" + hoje() + ".csv", "﻿" + linhas.join("\r\n"), "text/csv;charset=utf-8");
  }
  function lerCsv(txt) {
    txt = txt.replace(/^﻿/, "");
    var sep = (txt.split("\n")[0].match(/;/g) || []).length >= (txt.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
    var linhas = [], linha = [], campo = "", aspas = false, n = 0;
    function fecha() { n++; if (linha.some(function (x) { return x.trim() !== ""; })) { linha.n = n; linhas.push(linha); } } // n: a linha como aparece na planilha
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (aspas) {
        if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
        else campo += ch;
      } else if (ch === '"') aspas = true;
      else if (ch === sep) { linha.push(campo); campo = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && txt[i + 1] === "\n") i++;
        linha.push(campo); campo = "";
        fecha();
        linha = [];
      } else campo += ch;
    }
    linha.push(campo);
    fecha();
    return linhas;
  }
  var CASAS = "mais de 2 casas depois da vírgula";
  var VAZIO = "(vazio)", REMOVIDO = "(removido)"; // o que o CSV exportado mostra num campo obrigatório sem valor; na volta entra em branco, com aviso
  function textoCsv(bytes) {
    try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch (e) { return new TextDecoder("windows-1252").decode(bytes); }
  }
  function dataReal(c, v) { // 31/02 e 25:99 têm o formato certo e não existem
    if (c.tipo === "hora") return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    var d = new Date(v + "T12:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === v;
  }
  /** Linhas de itens do CSV: "descrição | quantidade | valor", separadas por " ; ". A descrição pode ter " | ". */
  function itemCsv(p, ruim) {
    var q = p.split(" | "), v = q.length > 2 ? q.pop() : "", n = q.length > 1 ? q.pop() : "", nq = numBR(n), nv = numBR(v);
    if (isNaN(nq)) ruim(n);
    if (isNaN(nv)) ruim(v);
    else if (casasDemais(v)) ruim(v, CASAS);
    return { d: q.join(" | "), q: nq === null ? 1 : nq, v: nv || 0 };
  }
  function importarCSV(e, arq) {
    if (arq.size > 5e6) { toast("Arquivo grande demais (máximo 5 MB)."); return; }
    lerArquivo(arq, "bytes").then(async function (bytes) {
      var L = lerCsv(textoCsv(bytes));
      if (L.length < 2) { toast("CSV vazio ou sem cabeçalho."); return; }
      var cab = L[0].map(function (x) { return semAcento(x.replace(/\*/g, "").trim()); });
      var mapa = cab.map(function (t) { return e.campos.find(function (c) { return semAcento(c.rotulo) === t || c.id.toLowerCase() === t; }) || null; });
      if (!mapa.some(Boolean)) { toast("Nenhuma coluna do CSV corresponde aos campos de " + e.plural.toLowerCase() + "."); return; }
      sincronizar();
      var novos = [], brancos = {}, erros = e.campos.filter(function (c) { return c.obrig && c.tipo !== "calc" && c.tipo !== "simnao" && mapa.indexOf(c) < 0; }).map(function (c) { return "Linha " + L[0].n + ": falta a coluna " + c.rotulo + ", que é obrigatória"; });
      var iNum = cab.indexOf(semAcento("Nº")), foraDaRegra = {};
      L.slice(1).forEach(function (cel) {
        var propria = iNum >= 0 && /^\d+$/.test((cel[iNum] || "").trim()); // linha exportada pelo sistema: um valor antigo que a regra nova não aceita volta, com aviso
        function antigo(c) { if (propria) foraDaRegra[c.rotulo] = (foraDaRegra[c.rotulo] || 0) + 1; return propria; }
        var r = {};
        mapa.forEach(function (c, i) {
          if (!c || c.tipo === "calc") return;
          var v = (cel[i] || "").trim().replace(/^'(?=[=+\-@])/, "");
          if (c.tipo === "data" && /^\d{2}\/\d{2}\/\d{4}$/.test(v)) v = v.split("/").reverse().join("-");
          else if (c.tipo === "ref") {
            var alvo = (c.refCompleto && v && regs(c.ref).find(function (x) { return semAcento(rotuloCompleto(c, x)) === semAcento(v); })) || regs(c.ref).find(function (x) { return semAcento(x[ENT[c.ref].titulo] || "") === semAcento(v); });
            v = alvo ? alvo._id : "";
          } else if (c.tipo === "itens") {
            v = v ? v.split(" ; ").map(function (p) { return itemCsv(p, ruim); }) : [];
          }
          function ruim(x, msg) { erros.push("Linha " + cel.n + ", " + c.rotulo + ": " + (msg || "“" + String(x).slice(0, 30) + "” não é um número")); }
          var veio = (cel[i] || "").trim(), semValor = c.obrig && (veio === VAZIO || (c.tipo === "ref" && veio === REMOVIDO));
          if ((c.tipo === "data" || c.tipo === "hora") && limparValor(c, v) && !dataReal(c, v) && !antigo(c)) v = "";
          if (semValor) { v = c.tipo === "itens" ? [] : ""; brancos[c.rotulo] = (brancos[c.rotulo] || 0) + 1; }
          else if (c.obrig && c.tipo !== "simnao" && !veio) ruim("", "está em branco e é obrigatório");
          else if (c.obrig && c.tipo === "ref" && !v) ruim("", "“" + veio.slice(0, 30) + "” não está em " + ENT[c.ref].plural + "; cadastre ou importe antes");
          else if (c.obrig && ["sel", "data", "hora"].indexOf(c.tipo) >= 0 && !limparValor(c, v)) ruim("", "“" + veio.slice(0, 30) + "” não é um valor aceito");
          else if (c.tipo === "numero" || c.tipo === "moeda") {
            if (isNaN(numBR(v))) ruim(v);
            else if (c.naoNegativo && numBR(v) < 0 && !antigo(c)) ruim(v, "não pode ser negativo");
            else if (c.maiorQueZero && !(limparValor(c, v) > 0) && !antigo(c)) ruim(v, c.maiorQueZero.charAt(0).toLowerCase() + c.maiorQueZero.slice(1).replace(/\.$/, ""));
            else if (casasDemais(v)) ruim(v, CASAS);
          } else if (["ref", "sel", "data", "hora"].indexOf(c.tipo) >= 0 && veio && !limparValor(c, v)) brancos[c.rotulo] = (brancos[c.rotulo] || 0) + 1;
          r[c.id] = v;
        });
        var limpo = limparRegistro(e, r);
        if (!limpo) return;
        limpo._id = novoId();
        limpo._n = 0;
        novos.push(limpo);
      });
      if (erros.length) {
        avisoFixo("Nada foi importado", ["Corrija na planilha e importe de novo:"].concat(erros.slice(0, 5), erros.length > 5 ? "e mais " + (erros.length - 5) + "." : []));
        return;
      }
      if (!await gravar(function () { inserir(e, novos); })) { render(); return; }
      function lista(o) { return Object.keys(o).map(function (k) { return k + " (" + o[k] + ")"; }).join(", "); }
      var notas = [];
      if (lista(brancos)) notas.push("Alguns valores não foram reconhecidos e ficaram em branco: " + lista(brancos) + ".");
      if (lista(foraDaRegra)) notas.push("Vieram como estavam na exportação, mesmo zerados, negativos ou com data que não existe. Confira: " + lista(foraDaRegra) + ".");
      if (notas.length) avisoFixo(novos.length + " registros importados", notas);
      else toast(novos.length + " registros importados do CSV.");
      render();
    }).catch(function () { toast("Não consegui ler o arquivo."); });
  }

  /* ---------- backup JSON ---------- */
  async function exportarJSON() {
    sincronizar();
    if (ilegivel) { baixar("dados-danificados-" + C.id + "-" + hoje() + ".txt", bruto, "text/plain;charset=utf-8"); return; }
    var pacote = { app: "sistemas-prontos", sistema: C.id, versao: VERSAO, exportadoEm: new Date().toISOString(), marca: estado.marca, seq: estado.seq, dados: estado.dados };
    baixar("backup-" + slug(marca().nome) + "-" + hoje() + ".json", JSON.stringify(pacote, null, 1), "application/json");
    var quando = new Date().toISOString();
    await gravar(function () { estado.prefs.ultimoBackup = quando; }, { quieto: true }); // sem espaço para a data, o arquivo já desceu
    toast("Backup baixado. Guarde o arquivo em local seguro.");
  }
  function importarJSON(arq) {
    if (arq.size > 25e6) { toast("Arquivo grande demais."); return; }
    lerArquivo(arq).then(function (txt) {
      var p;
      try { p = JSON.parse(txt); } catch (e) { toast("Arquivo inválido: não é um backup JSON."); return; }
      if (!p || p.app !== "sistemas-prontos" || !p.dados || typeof p.dados !== "object") { toast("Este arquivo não é um backup deste sistema."); return; }
      var outro = p.sistema !== C.id;
      confirmar("Restaurar backup?", (outro ? "Atenção: o backup é de outro sistema (" + String(p.sistema).slice(0, 40) + "); só os cadastros com o mesmo nome entram. " : "") + "Os dados atuais da sua agenda na nuvem serão substituídos pelos do arquivo.", "Restaurar").then(async function (sim) {
        if (!sim) return;
        if (await gravar(trocarTudo(normalizarEstado({ dados: p.dados, seq: p.seq, marca: p.marca })), { troca: true })) {
          aplicarTema();
          atualizarTopo();
          toast("Backup restaurado: " + totalRegistros() + " registros.");
          render();
        }
      });
    }).catch(function () { toast("Não consegui ler o arquivo."); });
  }

  /* ---------- dados de exemplo ---------- */
  function prng(seed) {
    var a = 0;
    for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var NOMES = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio", "Gabriela", "Heitor", "Isabela", "João", "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael", "Sabrina", "Tiago", "Vanessa", "Wagner", "Yasmin", "Lucas", "Camila", "Renato"];
  var SOBRE = ["A.", "B.", "C.", "D.", "F.", "G.", "L.", "M.", "N.", "P.", "R.", "S.", "T.", "V."];
  function gerarExemplos() {
    var rnd = prng(C.id);
    var unicosEx = {};
    function pega(a) { return a[Math.floor(rnd() * a.length)]; }
    function entre(a, b) { return a + rnd() * (b - a); }
    var hj = hoje();
    var dados = {}, seq = {};
    C.entidades.forEach(function (e) {
      var n = e.exN || 8;
      var lista = [];
      for (var i = 0; i < n; i++) {
        var r = { _id: novoId() + i, _n: i + 1 };
        var pendPuxar = [];
        e.campos.forEach(function (c) {
          if (c.tipo === "calc") return;
          var ex = c.ex;
          if (c.exFixo) { r[c.id] = c.exFixo[i % c.exFixo.length]; return; }
          switch (c.tipo) {
            case "texto":
              if (ex) r[c.id] = c.exSeq ? ex[i % ex.length] : pega(ex);
              else if (/nome|cliente|aluno|paciente|respons|contato|membro|morador|funcion|tutor|motorista|hospede|comprador|dono|titular|locat|inquil|propriet|corretor|tecnico|vendedor|lider|participante|convidado|doador|voluntario|professor|instrutor|segurado|noivo|leitor|solicitante|atendente/.test(c.id)) r[c.id] = NOMES[(i * 7 + e.id.length) % NOMES.length] + " " + pega(SOBRE);
              else r[c.id] = c.rotulo + " " + (i + 1);
              break;
            case "longo": r[c.id] = ex ? pega(ex) : ""; break;
            case "numero": { var f = c.faixa || [1, 20]; var v = entre(f[0], f[1]); r[c.id] = c.inteiro === false ? Math.round(v * 10) / 10 : Math.round(v); break; }
            case "moeda": { var fm = c.faixa || [30, 500]; var vm = entre(fm[0], fm[1]); r[c.id] = vm > 100 ? Math.round(vm / 5) * 5 : Math.round(vm); break; }
            case "data": { if (c.exAposRef) { var rx = (dados[e.mapa[c.exAposRef[0]].ref] || []).find(function (y) { return y._id === r[c.exAposRef[0]]; }); if (rx && rx[c.exAposRef[1]]) { var dx = somaDias(rx[c.exAposRef[1]], Math.round(entre(c.exAposRef[2], c.exAposRef[3]))); r[c.id] = dx > hj ? hj : dx; break; } }
              if (c.exApos && r[c.exApos[0]]) { r[c.id] = somaDias(r[c.exApos[0]], Math.round(entre(c.exApos[1], c.exApos[2]))); break; } var dd = c.exDias || [-25, 20]; r[c.id] = c.exHoje && rnd() < c.exHoje ? hj : somaDias(hj, Math.round(entre(dd[0], dd[1]))); break; }
            case "hora": r[c.id] = ex ? pega(ex) : pad(8 + Math.floor(rnd() * 10)) + ":" + (rnd() < 0.5 ? "00" : "30"); break;
            case "tel": r[c.id] = "(00) 9" + String(1000 + Math.floor(rnd() * 8999)) + "-" + String(1000 + Math.floor(rnd() * 8999)); break;
            case "email": r[c.id] = semAcento(NOMES[(i * 7 + e.id.length) % NOMES.length]) + (i + 1) + "@example.com"; break;
            case "sel": r[c.id] = c.exPeso ? (function () { var x = rnd(), acc = 0; for (var k = 0; k < c.opcoes.length; k++) { acc += c.exPeso[k] || 0; if (x < acc) return c.opcoes[k]; } return c.opcoes[c.opcoes.length - 1]; })() : pega(c.opcoes); break;
            case "simnao": r[c.id] = rnd() < (c.exProb === undefined ? 0.5 : c.exProb); break;
            case "ref": {
              var alvo = dados[c.ref] || [];
              if (c.exIdx) { var ix = alvo[c.exIdx[i % c.exIdx.length]]; r[c.id] = ix ? ix._id : ""; }
              else if (c.exUnico || c.exOnde || c.exProb !== undefined) {
                var chU = e.id + "." + c.id, usadosU = unicosEx[chU] || (unicosEx[chU] = {});
                if (c.exProb !== undefined && rnd() >= c.exProb) { r[c.id] = ""; break; }
                var livres = alvo.filter(function (y) { return !(c.exUnico && usadosU[y._id]) && (!c.exOnde || c.exOnde.every(function (cd) { return confere(ENT[c.ref], y, cd); })); });
                var esc = livres.length ? livres[Math.floor(rnd() * livres.length)] : null;
                r[c.id] = esc ? esc._id : "";
                if (esc) usadosU[esc._id] = 1;
              } else r[c.id] = alvo.length ? pega(alvo)._id : "";
              if (c.puxar && r[c.id]) pendPuxar.push([c, alvo.find(function (y) { return y._id === r[c.id]; })]);
              break;
            }
            case "itens": {
              var q = 1 + Math.floor(rnd() * (c.exMax || 3));
              var usados = {}, it = [];
              for (var k = 0; k < q && ex; k++) { var x = pega(ex); if (usados[x[0]]) continue; usados[x[0]] = 1; it.push({ d: x[0], q: x[2] || 1 + Math.floor(rnd() * (c.exQtd || 2)), v: x[1] }); }
              if (c.vinculo && c.fonte && dados[c.fonte]) it.forEach(function (li) { var pr = dados[c.fonte].find(function (y) { return semAcento(String(y.nome || "").trim()) === semAcento(li.d); }); if (pr) li.p = pr._id; });
              r[c.id] = it;
              break;
            }
            default: r[c.id] = ex ? pega(ex) : "";
          }
        });
        pendPuxar.forEach(function (pp) { Object.keys(pp[0].puxar).forEach(function (k) { var vx = pp[1] && pp[1][pp[0].puxar[k]]; if (vx !== undefined && vx !== "") r[k] = vx; }); });
        e.campos.forEach(function (c) { if (c.exDe && (!c.exDe.se || c.exDe.se.every(function (cd) { return confere(e, r, cd); })) && rnd() < (c.exDe.prob === undefined ? 1 : c.exDe.prob)) r[c.id] = Math.round(valorNum(e.mapa[c.exDe.campo], r) * 100) / 100; });
        if (e.exAjuste) e.exAjuste.forEach(function (aj) { if ((Array.isArray(aj.se[0]) ? aj.se : [aj.se]).every(function (cd) { return confere(e, r, cd); })) r[aj.campo] = aj.valor === "hoje" ? hj : Array.isArray(aj.valor) ? pega(aj.valor) : aj.valor; });
        lista.push(limparRegistro(e, r));
      }
      dados[e.id] = lista;
      seq[e.id] = n;
    });
    return { dados: dados, seq: seq };
  }
  function carregarExemplos() {
    sincronizar();
    var vai = ilegivel ? confirmar("Apagar os dados danificados?", "Os dados guardados neste navegador não puderam ser lidos. Os exemplos entram no lugar deles. Uma cópia do que está guardado será baixada antes.", "Baixar cópia e carregar") : totalRegistros() ? confirmar("Carregar exemplos?", "Os dados de exemplo substituem os dados atuais da sua agenda na nuvem.", "Carregar") : Promise.resolve(true);
    vai.then(async function (sim) {
      if (!sim) return;
      var g = gerarExemplos();
      var trocar = trocarTudo(g), quando = new Date().toISOString();
      if (!await gravar(function () { trocar(); estado.prefs.ultimoBackup = estado.prefs.ultimoBackup || quando; }, { troca: true })) { render(); return; }
      toast("Dados de exemplo carregados.");
      render();
    });
  }

  /* ---------- pacote com a marca (ZIP gerado no navegador) ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(arquivos) {
    var partes = [], central = [], ofs = 0, enc = new TextEncoder();
    arquivos.forEach(function (a) {
      var nome = enc.encode(a.nome), dados = a.dados, crc = crc32(dados);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x5921, true); lh.setUint32(14, crc, true); lh.setUint32(18, dados.length, true); lh.setUint32(22, dados.length, true);
      lh.setUint16(26, nome.length, true); lh.setUint16(28, 0, true);
      partes.push(new Uint8Array(lh.buffer), nome, dados);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 0x5921, true); ch.setUint32(16, crc, true); ch.setUint32(20, dados.length, true); ch.setUint32(24, dados.length, true);
      ch.setUint16(28, nome.length, true); ch.setUint32(42, ofs, true);
      central.push(new Uint8Array(ch.buffer), nome);
      ofs += 30 + nome.length + dados.length;
    });
    var tamC = central.reduce(function (a, p) { return a + p.length; }, 0);
    var fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true); fim.setUint32(12, tamC, true); fim.setUint32(16, ofs, true);
    return new Blob(partes.concat(central, [new Uint8Array(fim.buffer)]), { type: "application/zip" });
  }
  function iconePng(tam, m) {
    return new Promise(function (ok) {
      var cv = document.createElement("canvas"); cv.width = cv.height = tam;
      var g = cv.getContext("2d");
      function fim() { cv.toBlob(function (b) { b.arrayBuffer().then(function (ab) { ok(new Uint8Array(ab)); }); }, "image/png"); }
      if (m.logo) {
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, tam, tam);
        var img = new Image();
        img.onload = function () { var p = tam * 0.12, l = tam - 2 * p, esc = Math.min(l / img.width, l / img.height); var w = img.width * esc, hh = img.height * esc; g.drawImage(img, (tam - w) / 2, (tam - hh) / 2, w, hh); fim(); };
        img.onerror = fim;
        img.src = m.logo;
      } else {
        g.fillStyle = m.cor; g.fillRect(0, 0, tam, tam);
        g.fillStyle = luminancia(m.cor) > 0.36 ? "#111111" : "#ffffff";
        g.font = "800 " + Math.round(tam * 0.42) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(m.nome.split(" ").filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase(), tam / 2, tam / 2 + tam * 0.02);
        fim();
      }
    });
  }
  function escHtml(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function gerarPacote() {
    if (!/^https?:$/.test(location.protocol)) {
      toast("Para gerar o pacote, abra o sistema pelo endereço publicado ou por um servidor local (veja o guia).");
      return;
    }
    var m = marca();
    var enc = new TextEncoder();
    var pasta = slug(m.nome) + "/";
    var cfg = JSON.parse(JSON.stringify(C));
    C.entidades.forEach(function (e, i) { cfg.entidades[i].campos.forEach(function (c) { delete c.ent; }); delete cfg.entidades[i].mapa; });
    cfg.marca = { nome: m.nome, sub: m.sub, cor: m.cor, telefone: m.telefone, email: m.email, endereco: m.endereco, documento: m.documento, rodape: m.rodape };
    if (m.logo) cfg.marca.logo = m.logo;
    var manifest = { name: m.nome, short_name: m.nome.slice(0, 24), description: C.descricao || "", start_url: "./index.html", scope: "./", display: "standalone", background_color: "#f4f6fa", theme_color: m.cor, lang: "pt-BR",
      icons: [{ src: "icone-192.png", sizes: "192x192", type: "image/png" }, { src: "icone-512.png", sizes: "512x512", type: "image/png" }, { src: "icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
    toast("Gerando o pacote...");
    Promise.all(["index.html", "app.js", "app.css", "sw.js"].map(function (f) { return fetch(f, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(f); return r.text(); }); }))
      .then(function (t) {
        var index = t[0].replace(/<title>[^<]*<\/title>/, "<title>" + escHtml(m.nome) + "</title>").replace(/(<meta name="theme-color" content=")[^"]*/, "$1" + m.cor);
        var sw = t[3].replace(/var CACHE = "[^"]*"/, 'var CACHE = "' + slug(m.nome) + "-" + Date.now().toString(36) + '"');
        return Promise.all([iconePng(192, m), iconePng(512, m), iconePng(64, m)]).then(function (ic) {
          var arquivos = [
            { nome: pasta + "index.html", dados: enc.encode(index) },
            { nome: pasta + "app.js", dados: enc.encode(t[1]) },
            { nome: pasta + "app.css", dados: enc.encode(t[2]) },
            { nome: pasta + "sw.js", dados: enc.encode(sw) },
            { nome: pasta + "config.js", dados: enc.encode("window.ZB_CONFIG = " + JSON.stringify(cfg) + ";\n") },
            { nome: pasta + "manifest.webmanifest", dados: enc.encode(JSON.stringify(manifest, null, 2)) },
            { nome: pasta + "icone-192.png", dados: ic[0] },
            { nome: pasta + "icone-512.png", dados: ic[1] },
            { nome: pasta + "favicon.png", dados: ic[2] },
            { nome: pasta + "LEIA-ME.txt", dados: enc.encode(m.nome + "\r\n\r\nAbra o index.html no navegador ou publique esta pasta (GitHub Pages, Netlify ou Cloudflare Pages).\r\nOs dados ficam no aparelho de quem usa: faça backup em Configurações e backup.\r\n" + (C.avisoLeiaMe ? "\r\n" + C.avisoLeiaMe + "\r\n" : "")) },
          ];
          baixar(slug(m.nome) + ".zip", zip(arquivos));
          toast("Pacote com a marca baixado.");
        });
      })
      .catch(function () { toast("Não consegui ler os arquivos do sistema para montar o pacote."); });
  }

  /* ---------- configurações ---------- */
  function telaConfig() {
    var m = marca();
    main.appendChild(cabeca("Configurações e backup"));
    var nome = h("input", { id: "marca-nome", maxlength: "80", value: estado.marca.nome || "" , placeholder: C.nome });
    var sub = h("input", { id: "marca-sub", maxlength: "80", value: estado.marca.sub || "", placeholder: C.titulo || "" });
    var cor = h("input", { id: "marca-cor", type: "color", value: m.cor });
    var tel = h("input", { id: "marca-telefone", type: "tel", maxlength: "80", value: estado.marca.telefone || "" });
    var email = h("input", { id: "marca-email", type: "email", maxlength: "80", value: estado.marca.email || "" });
    var doc = h("input", { id: "marca-documento", maxlength: "80", value: estado.marca.documento || "", placeholder: "CPF ou CNPJ (opcional)" });
    var end = h("input", { id: "marca-endereco", maxlength: "300", value: estado.marca.endereco || "" });
    var rod = h("textarea", { id: "marca-rodape", maxlength: "300", value: estado.marca.rodape || "", placeholder: "Ex.: Orçamento válido por 7 dias. Pix na chave do telefone." });
    var prev = h("img", { class: "logo-prev", alt: "Logo atual", src: m.logo || null, hidden: !m.logo });
    var logoNovo = estado.marca.logo || "", marcaVista = null;
    var arqLogo = h("input", { type: "file", id: "marca-logo", accept: "image/png,image/jpeg,image/webp", onchange: function () {
      var f = arqLogo.files[0];
      if (!f) return;
      if (f.size > 8e6) { toast("Imagem grande demais (máximo 8 MB)."); return; }
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(1, 256 / Math.max(img.width, img.height));
        var cv = document.createElement("canvas"); cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        logoNovo = cv.toDataURL("image/png");
        prev.src = logoNovo; prev.hidden = false;
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { toast("Não consegui abrir essa imagem."); URL.revokeObjectURL(url); };
      img.src = url;
    } });
    var cartaoMarca = h("section", { class: "cartao" }, h("h2", null, "Dados do seu negócio"),
      h("div", { class: "linha-campos" },
        h("label", { class: "campo" }, h("span", null, "Nome do negócio (nos documentos)"), nome),
        h("label", { class: "campo" }, h("span", null, "Descrição do negócio (nos documentos)"), sub),
        h("div", { style: "display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap" },
          
          h("label", { class: "campo", style: "flex:1;min-width:200px" }, h("span", null, "Logo do negócio (nos documentos)"), arqLogo), prev,
          h("button", { class: "btn peq", type: "button", onclick: function () { logoNovo = ""; prev.hidden = true; arqLogo.value = ""; } }, "Tirar logo")),
        h("label", { class: "campo" }, h("span", null, "Telefone ou WhatsApp (sai nos documentos)"), tel),
        h("label", { class: "campo" }, h("span", null, "E-mail"), email),
        h("label", { class: "campo" }, h("span", null, "Documento"), doc),
        h("label", { class: "campo" }, h("span", null, "Endereço"), end),
        h("label", { class: "campo" }, h("span", null, "Texto no fim dos documentos impressos"), rod)),
      h("div", { class: "acoes" }, h("button", { class: "btn primario", id: "marca-salvar", onclick: async function () {
        var digitada = lerMarca(), vista = marcaVista;
        if (await gravar(function () {
          var nova = Object.assign({}, estado.marca); // só o que mudou nesta tela: a outra aba pode ter mudado o resto
          Object.keys(Object.assign({}, vista, digitada)).forEach(function (k) { if ((digitada[k] || "") !== (vista[k] || "")) nova[k] = digitada[k] || ""; else if (!nova[k]) nova[k] = digitada[k]; });
          estado.marca = limparMarca(nova);
        })) { marcaVista = digitada; aplicarTema(); atualizarTopo(); toast("Dados salvos."); }
      } }, "Salvar dados do negócio")),
      h("p", { class: "ajuda" }, "Os dados do negócio aparecem nos seus documentos. A identidade da Agenda Lume permanece fixa."));
    function lerMarca() { return limparMarca({ nome: nome.value, sub: sub.value, cor: cor.value, telefone: tel.value, email: email.value, documento: doc.value, endereco: end.value, rodape: rod.value, logo: logoNovo }); }
    marcaVista = lerMarca(); // o que a tela mostrou ao abrir: só o que mudar daqui é gravado
    var arqJson = h("input", { type: "file", id: "arquivo-json", accept: ".json,application/json", hidden: true, onchange: function () { if (arqJson.files[0]) importarJSON(arqJson.files[0]); arqJson.value = ""; } });
    var ult = estado.prefs.ultimoBackup;
    var cartaoBackup = h("section", { class: "cartao" }, h("h2", null, "Backup dos dados"), avisoEspaco(),
      h("p", null, "Os dados são gravados na sua agenda privada na nuvem. Baixe backups regularmente e guarde-os em local seguro."),
      h("p", { class: "ajuda" }, ult ? "Último backup: " + dataBR(ult.slice(0, 10)) : "Nenhum backup feito ainda."),
      h("div", { class: "acoes" },
        h("button", { class: "btn primario", id: "btn-exportar-json", onclick: exportarJSON }, icone("baixar", 18), "Baixar backup (JSON)"),
        h("button", { class: "btn", id: "btn-importar-json", onclick: function () { arqJson.click(); } }, icone("subir", 18), "Restaurar backup"), arqJson),
      h("p", { class: "ajuda" }, "Cada cadastro também exporta e importa planilha (CSV) pela própria tela."));
    var cartaoDados = h("section", { class: "cartao" }, h("h2", null, "Dados de exemplo e limpeza"),
      h("p", null, "Use os exemplos para conhecer o sistema ou para demonstrar ao cliente. Antes de começar de verdade, apague tudo."),
      h("div", { class: "acoes" },
        h("button", { class: "btn", id: "btn-exemplos", onclick: carregarExemplos }, "Carregar dados de exemplo"),
        h("button", { class: "btn perigo", id: "btn-apagar-tudo", onclick: function () {
          confirmar("Apagar todos os dados?", "Todos os cadastros deste sistema serão apagados da sua agenda na nuvem. A marca fica. Faça um backup antes se quiser guardar.", "Apagar tudo").then(async function (sim) {
            if (!sim) return;
            var vazio = { dados: {}, seq: {} };
            C.entidades.forEach(function (e) { vazio.dados[e.id] = []; });
            if (await gravar(trocarTudo(vazio), { troca: true })) toast("Dados apagados.");
            render();
          });
        } }, icone("lixo", 18), "Apagar todos os dados")));
    var instalar = h("section", { class: "cartao" }, h("h2", null, "Instalar no celular ou no computador"),
      h("p", null, "Com o sistema publicado num endereço https, abra no navegador do celular e toque em “Adicionar à tela inicial” (no iPhone, pelo botão Compartilhar). Ele abre como aplicativo. A conexão com a internet é necessária para acessar e gravar."),
      promptInstalar ? h("button", { class: "btn primario", onclick: function () { promptInstalar.prompt(); promptInstalar = null; } }, "Instalar agora") : null,
      h("p", { class: "ajuda" }, "Versão do motor: " + VERSAO + " · " + C.nome));
    main.appendChild(h("div", { class: "config" }, cartaoMarca, h("div", { style: "display:grid;gap:14px;align-content:start" }, cartaoBackup, instalar)));
  }

  /* ---------- início ---------- */
  aplicarTema();
  montar();
  window.addEventListener("hashchange", function () { sincronizar(); render(); });
  window.addEventListener("storage", function (ev) { if (!ev.key || ev.key.slice(-CHAVE.length) === CHAVE) conferirAbas(); });
  window.addEventListener("beforeunload", function (ev) { if (soNaMemoria) { ev.preventDefault(); ev.returnValue = ""; } });
  window.addEventListener("focus", conferirAbas);
  window.addEventListener("pageshow", conferirAbas);
  document.addEventListener("visibilitychange", conferirAbas);
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (!estado.prefs.tema) { aplicarTema(); atualizarTopo(); } });
  render();
  if (ilegivel) avisarFalha();
  else if (antigaPorCima) avisoAntigaPorCima();
  // Sem cache offline de dados pessoais. O navegador pode criar um atalho para o endereço web.
  window.ZB = { versao: VERSAO, gerarExemplos: gerarExemplos, estado: function () { return estado; } };
})();

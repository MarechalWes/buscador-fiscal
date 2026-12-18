/* CONSTANTES UFs E REGRAS TRIBUTÁRIAS */
const ufsPrefix = {
  "11":"RO","12":"AC","13":"AM","14":"RR","15":"PA","16":"AP","17":"TO",
  "21":"MA","22":"PI","23":"CE","24":"RN","25":"PB","26":"PE","27":"AL",
  "28":"SE","29":"BA","31":"MG","32":"ES","33":"RJ","35":"SP","41":"PR",
  "42":"SC","43":"RS","50":"MS","51":"MT","52":"GO","53":"DF"
};

const sulSudesteSemES = ["SP", "RJ", "MG", "PR", "SC", "RS"];
const norteNordesteCO_ES = ["AC","AP","AM","PA","RO","RR","TO","AL","BA","CE","MA","PB","PE","PI","RN","SE","DF","GO","MT","MS","ES"];

const REGRAS_PADRAO_PROMPT = `1. Tratamento de Esboço e Notas Já Lançadas:
- Se o documento estiver em ESBOÇO, cancele/exclua o esboço primeiro para permitir a nova conferência e reatribuição completa conforme a listagem enviada.
- Se o documento já estiver LANÇADO / ESCRITURADO, não cancele o lançamento; apenas reporte o status/conferência sem tentar cancelar.

2. Substituição e Múltiplos Pedidos (mesmo documento):
- Se o mesmo documento (Tipo + Número + CNPJ) aparecer mais de uma vez na lista com Pedidos SAP diferentes, NÃO sobrescreva nem descarte o segundo pedido: associe TODOS os pedidos informados no bloco "Gerenciar pedidos" da nota.
- Se o documento aparecer apenas uma vez e já tiver algum pedido diferente do informado, substitua pelos pedidos desta lista.
- Para documentos CTE: na maioria dos casos o pedido de compra tem apenas uma linha, então aloque a primeira linha do pedido do CT-e para todos os CT-es.

3. Alocação de Linhas do Pedido de Compra (mesmo pedido para várias notas):
- Ao atribuir várias notas do mesmo fornecedor ao mesmo Pedido SAP no lote, considere o saldo abatido a cada linha alocada.
- Aloque na linha que bater com preço unitário, quantidade e saldo disponível; se a linha anterior fechou/zerou o saldo ou não bater, use a próxima linha disponível do mesmo pedido.
- Se não sobrar saldo suficiente em nenhuma linha do pedido, não force na linha esgotada e sinalize a nota para conferência/outro pedido.

4. Regra de Utilização por Projeto (quando houver Projeto preenchido, sem ser CR):
- Após atribuir o pedido e a linha, se a alocação tiver Projeto (sem ser Centro de Resultado / CR):
  * NF-e -> Utilização "33 - ATIVO IMOBILIZADO"
  * NFS-e / Serviço -> Utilização "73 - SERVIÇO ATIVO IMOB"
  * CT-e -> seguir a regra automática padrão do CT-e

5. Regras de Utilização SAP (quando aplicável):
- CFOP 5101, 5102, 5103, 6101, 6102, 5929 -> Utilização "Uso Consumo" (exceção: item for MASSA DE TAMPONAMENTO -> "INDUSTRIALIZAÇÃO")
- CFOP 5405, 5403 -> Utilização "Uso Consumo ST"
- CFOP 5655, 5656 -> Utilização "Combustível" (exceções: item for graxa ou GLP em vasilhame / empilhadeira -> "41 - Uso Consumo")

Ao final da resposta, retorne os identificadores/chaves encontrados separados nos grupos:
('NFS', 'NF sem_vinculo_com_cte', 'NF restante', 'CT')`;

const baseOfflinePadrao = [
  {c:"5003207", n:"Corumbá", u:"MS"},
  {c:"5002704", n:"Campo Grande", u:"MS"},
  {c:"5005400", n:"Ladário", u:"MS"},
  {c:"5003702", n:"Dourados", u:"MS"},
  {c:"5007901", n:"Sidrolândia", u:"MS"},
  {c:"5008305", n:"Três Lagoas", u:"MS"},
  {c:"4104808", n:"Cascavel", u:"PR"},
  {c:"4106902", n:"Curitiba", u:"PR"},
  {c:"4113700", n:"Londrina", u:"PR"},
  {c:"4115200", n:"Maringá", u:"PR"},
  {c:"4118501", n:"Pato Branco", u:"PR"},
  {c:"3550308", n:"São Paulo", u:"SP"},
  {c:"3548500", n:"Santos", u:"SP"},
  {c:"3552205", n:"Sorocaba", u:"SP"},
  {c:"3551702", n:"Sertãozinho", u:"SP"},
  {c:"3509502", n:"Campinas", u:"SP"},
  {c:"3106200", n:"Belo Horizonte", u:"MG"},
  {c:"3130101", n:"Igarapé", u:"MG"},
  {c:"3118601", n:"Contagem", u:"MG"},
  {c:"3106705", n:"Betim", u:"MG"},
  {c:"3170206", n:"Uberlândia", u:"MG"},
  {c:"3304557", n:"Rio de Janeiro", u:"RJ"},
  {c:"5103403", n:"Cuiabá", u:"MT"},
  {c:"5107602", n:"Rondonópolis", u:"MT"},
  {c:"5208707", n:"Goiânia", u:"GO"},
  {c:"5300108", n:"Brasília", u:"DF"}
];

const dicionarioCFOP = {
  "5101": "Venda de produção do estabelecimento no mesmo Estado.",
  "6101": "Venda de produção do estabelecimento para outro Estado.",
  "5102": "Venda de mercadoria adquirida ou recebida de terceiros no mesmo Estado.",
  "6102": "Venda de mercadoria adquirida ou recebida de terceiros para outro Estado.",
  "5103": "Venda de produção efetuada fora do estabelecimento no mesmo Estado.",
  "6103": "Venda de produção efetuada fora do estabelecimento para outro Estado.",
  "5104": "Venda de mercadoria de terceiros efetuada fora do estabelecimento no Estado.",
  "6104": "Venda de mercadoria de terceiros fora do estabelecimento para outro Estado.",
  "5401": "Venda de produção com mercadoria sujeita a Substituição Tributária (contribuinte substituto).",
  "6401": "Venda interestadual de produção com mercadoria sujeita a Substituição Tributária.",
  "5403": "Venda de mercadoria de terceiros com ST (contribuinte substituto).",
  "6403": "Venda interestadual de mercadoria de terceiros com ST (contribuinte substituto).",
  "5405": "Venda de mercadoria com ST na condição de contribuinte substituído (ICMS retido anteriormente).",
  "6404": "Venda interestadual de mercadoria com ST na condição de contribuinte substituído.",
  "5151": "Transferência de produção do estabelecimento para filial ou matriz no Estado.",
  "6151": "Transferência de produção do estabelecimento para filial ou matriz em outro Estado.",
  "5152": "Transferência de mercadoria adquirida de terceiros para filial ou matriz no Estado.",
  "6152": "Transferência de mercadoria adquirida de terceiros para filial ou matriz em outro Estado.",
  "5201": "Devolução de compra para industrialização no mesmo Estado.",
  "6201": "Devolução interestadual de compra para industrialização.",
  "5202": "Devolução de compra para comercialização no mesmo Estado.",
  "6202": "Devolução interestadual de compra para comercialização.",
  "5949": "Outra saída de mercadoria ou prestação de serviço não especificada no Estado.",
  "6949": "Outra saída de mercadoria ou prestação de serviço não especificada para outro Estado.",
  "5352": "Prestação de serviço de transporte a estabelecimento industrial no Estado.",
  "6352": "Prestação de serviço de transporte a estabelecimento industrial em outro Estado.",
  "5353": "Prestação de serviço de transporte a estabelecimento comercial no Estado.",
  "6353": "Prestação de serviço de transporte a estabelecimento comercial em outro Estado.",
  "5354": "Prestação de serviço de transporte para redespacho no Estado.",
  "6354": "Prestação interestadual de transporte para redespacho.",
  "5357": "Prestação de serviço de transporte a não contribuinte ou não tomador no Estado.",
  "6357": "Prestação interestadual de transporte a não contribuinte ou não tomador."
};

let dbImpostos = [];
let listaCidades = [];
let formatoAtual = 'codigo';
let cidadeSelecionadaOri = null;
let cidadeSelecionadaDes = null;
let favoritos = ["3550308", "5002704", "4104808", "5003207", "3130101"];
try {
  const f = localStorage.getItem('ibge_favs');
  if (f) favoritos = JSON.parse(f);
} catch (e) {}

let activeIndex = { origem: -1, destino: -1 };
let origemAguardandoTab = false;
let deparaSlotCount = 1;
let cfopSlotCount = 2;
let keySlotCount = 1;

let aliqRetencoes = {
  issqn: 0.0,
  irrf: 0.0,
  pcc: 0.0,
  inss: 0.0
};
let diferencaAtipicaDetectada = 0;
let lotesPromptGerados = [];

function normalizar(txt) {
  if (!txt) return "";
  return String(txt).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function normalizarChaveBusca(txt) {
  return normalizar(txt).replace(/1/g, 'i').replace(/0/g, 'o').replace(/[^a-z0-9]/g, '');
}

function alternarModulo(bodyId, btnId, keyStorage) {
  const body = document.getElementById(bodyId);
  const btn = document.getElementById(btnId);
  if (!body) return;
  const estaOculto = (body.style.display === 'none');
  if (estaOculto) {
    body.style.display = 'flex';
    if (btn) btn.textContent = '➖ Recolher Módulo';
    if (keyStorage) { try { localStorage.setItem(keyStorage, 'aberto'); } catch(e){} }
  } else {
    body.style.display = 'none';
    if (btn) btn.textContent = '➕ Expandir Módulo';
    if (keyStorage) { try { localStorage.setItem(keyStorage, 'recolhido'); } catch(e){} }
  }
}

function recolherTodosModulos() {
  ['ibgeBody', 'cfopBody', 'deparaBody', 'nfseCalcBody', 'keyBody', 'promptBody'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const b1 = document.getElementById('btnToggleIbge'); if (b1) b1.textContent = '➕ Expandir Módulo';
  const b2 = document.getElementById('btnToggleCfop'); if (b2) b2.textContent = '➕ Expandir Módulo';
  const b3 = document.getElementById('btnCollapseDePara'); if (b3) b3.textContent = '➕ Expandir Módulo';
  const b4 = document.getElementById('btnToggleNfseCalc'); if (b4) b4.textContent = '➕ Expandir Módulo';
  const b5 = document.getElementById('btnToggleKey'); if (b5) b5.textContent = '➕ Expandir Módulo';
  const b6 = document.getElementById('btnTogglePrompt'); if (b6) b6.textContent = '➕ Expandir Módulo';

  try {
    localStorage.setItem('ibge_col', 'recolhido');
    localStorage.setItem('cfop_col', 'recolhido');
    localStorage.setItem('depara_col', 'recolhido');
    localStorage.setItem('nfse_calc_col', 'recolhido');
    localStorage.setItem('key_col', 'recolhido');
    localStorage.setItem('prompt_col', 'recolhido');
  } catch(e){}
}

function expandirTodosModulos() {
  ['ibgeBody', 'cfopBody', 'deparaBody', 'nfseCalcBody', 'keyBody', 'promptBody'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'flex';
  });
  const b1 = document.getElementById('btnToggleIbge'); if (b1) b1.textContent = '➖ Recolher Módulo';
  const b2 = document.getElementById('btnToggleCfop'); if (b2) b2.textContent = '➖ Recolher Módulo';
  const b3 = document.getElementById('btnCollapseDePara'); if (b3) b3.textContent = '➖ Recolher Módulo';
  const b4 = document.getElementById('btnToggleNfseCalc'); if (b4) b4.textContent = '➖ Recolher Módulo';
  const b5 = document.getElementById('btnToggleKey'); if (b5) b5.textContent = '➖ Recolher Módulo';
  const b6 = document.getElementById('btnTogglePrompt'); if (b6) b6.textContent = '➖ Recolher Módulo';

  try {
    localStorage.setItem('ibge_col', 'aberto');
    localStorage.setItem('cfop_col', 'aberto');
    localStorage.setItem('depara_col', 'aberto');
    localStorage.setItem('nfse_calc_col', 'aberto');
    localStorage.setItem('key_col', 'aberto');
    localStorage.setItem('prompt_col', 'aberto');
  } catch(e){}
}

function carregarEstadosModulosSalvos() {
  const modulos = [
    { body: 'ibgeBody', btn: 'btnToggleIbge', key: 'ibge_col' },
    { body: 'cfopBody', btn: 'btnToggleCfop', key: 'cfop_col' },
    { body: 'deparaBody', btn: 'btnCollapseDePara', key: 'depara_col' },
    { body: 'nfseCalcBody', btn: 'btnToggleNfseCalc', key: 'nfse_calc_col' },
    { body: 'keyBody', btn: 'btnToggleKey', key: 'key_col' },
    { body: 'promptBody', btn: 'btnTogglePrompt', key: 'prompt_col' }
  ];
  modulos.forEach(m => {
    try {
      const estado = localStorage.getItem(m.key);
      const body = document.getElementById(m.body);
      const btn = document.getElementById(m.btn);
      if (estado === 'recolhido') {
        if (body) body.style.display = 'none';
        if (btn) btn.textContent = '➕ Expandir Módulo';
      } else {
        if (body) body.style.display = 'flex';
        if (btn) btn.textContent = '➖ Recolher Módulo';
      }
    } catch(e){}
  });
}

/* CARREGAR BASE DE IMPOSTOS JSON COM CACHE LOCAL */
async function carregarImpostos() {
  try {
    const res = await fetch('impostos.json');
    if (res.ok) {
      const dados = await res.json();
      if (Array.isArray(dados) && dados.length > 0) {
        dbImpostos = dados;
        try { localStorage.setItem('db_impostos_cache_v1', JSON.stringify(dados)); } catch (e) {}
        return;
      }
    }
  } catch (e) {
    console.warn("Falha ao buscar impostos.json pela rede, tentando cache local.", e);
  }

  try {
    const cached = localStorage.getItem('db_impostos_cache_v1');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        dbImpostos = parsed;
      }
    }
  } catch (e) {}
}

/* DE-PARA DE IMPOSTOS */
function adicionarSlotDePara() {
  deparaSlotCount++;
  const container = document.getElementById('deparaSlotsContainer');
  const div = document.createElement('div');
  const id = deparaSlotCount;
  div.innerHTML = `
    <div class="depara-slot" id="deparaSlot_${id}">
      <div class="depara-slot-header">
        <span class="depara-slot-title">🔎 Consulta #${id}</span>
        <button class="btn-remove-slot" onclick="removerSlotDePara(${id})">➖ Recolher (-)</button>
      </div>
      <div class="depara-input-row">
        <input type="text" id="inputCodAntigo_${id}" class="input-cidade input-depara" placeholder="Buscar por Cód. Antigo, Novo, CFOP ou Nome..." oninput="pesquisarImpostoSlot(${id})">
        <button class="btn-key-clear" onclick="limparSlotDePara(${id})">Limpar</button>
      </div>
      <div class="depara-matches-container" id="deparaMatchesBox_${id}"></div>
      <div class="depara-result-box" id="deparaResultBox_${id}">
        <div class="depara-main-row">
          <div class="depara-code-pair">
            <div>
              <div style="font-size:0.68rem; text-transform:uppercase; font-weight:700; color:var(--text-muted); margin-bottom:2px;">Código Antigo / Origem</div>
              <span class="depara-badge-old" id="deparaValAntigo_${id}">--</span>
            </div>
            <span class="depara-arrow">➔</span>
            <div>
              <div style="font-size:0.68rem; text-transform:uppercase; font-weight:700; color:var(--brand-green); margin-bottom:2px;">Código Novo SAP</div>
              <div class="depara-badge-new" id="deparaValNovo_${id}" onclick="copiarNovoCodigoImposto(this, ${id})">
                <span id="deparaNovoTxt_${id}">--</span>
                <span style="font-size:0.7rem; opacity:0.8;">📋</span>
              </div>
            </div>
          </div>
          <div>
            <div style="font-size:0.68rem; text-transform:uppercase; font-weight:700; color:var(--text-muted); margin-bottom:2px;">Operação</div>
            <span class="badge badge-destino" id="deparaOperacao_${id}" style="font-size:0.8rem;">--</span>
          </div>
        </div>
        <div class="depara-desc-title" id="deparaDescricao_${id}">Digite um código de imposto antigo acima para ver o novo formato e suas alíquotas.</div>
        <div class="depara-details-grid">
          <div class="depara-detail-item"><span class="depara-detail-lbl">ICMS</span><span class="depara-detail-val" id="deparaIcms_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">IPI</span><span class="depara-detail-val" id="deparaIpi_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">PIS</span><span class="depara-detail-val" id="deparaPis_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">COFINS</span><span class="depara-detail-val" id="deparaCofins_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">ISS</span><span class="depara-detail-val" id="deparaIss_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">Taxa Total SAP</span><span class="depara-detail-val" id="deparaTaxa_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">CFOP Entrada</span><span class="depara-detail-val" id="deparaCfopE_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">CFOP Saída</span><span class="depara-detail-val" id="deparaCfopS_${id}">--</span></div>
          <div class="depara-detail-item"><span class="depara-detail-lbl">Cód. Macro</span><span class="depara-detail-val" id="deparaMacro_${id}">--</span></div>
          <div class="depara-detail-item" style="grid-column: span 2;"><span class="depara-detail-lbl">Combinação</span><span class="depara-detail-val" id="deparaComb_${id}" style="font-size:0.75rem;">--</span></div>
        </div>
      </div>
    </div>
  `;
  container.appendChild(div.firstElementChild);
  document.getElementById('deparaBody').style.display = 'flex';
  document.getElementById('btnCollapseDePara').textContent = '➖ Recolher Módulo';
}

function removerSlotDePara(id) {
  const el = document.getElementById(`deparaSlot_${id}`);
  if (el) el.remove();
}

function pesquisarImpostoSlot(id) {
  const input = document.getElementById(`inputCodAntigo_${id}`);
  if (!input) return;
  const raw = input.value.trim();
  const termo = normalizar(raw);
  const termoFuzzy = normalizarChaveBusca(raw);
  const boxMatches = document.getElementById(`deparaMatchesBox_${id}`);

  if (!termo) {
    limparSlotVisual(id);
    if (boxMatches) boxMatches.style.display = 'none';
    return;
  }

  const matches = dbImpostos.filter(item => {
    const cAntigo = normalizar(item[0]);
    const cNovo = normalizar(item[1]);
    const cMacro = normalizar(item[2]);
    const cOper = normalizar(item[3]);
    const cDesc = normalizar(item[10] || "");
    const cCfopE = normalizar(item[12] || "");
    const cCfopS = normalizar(item[13] || "");
    const cAntigoFuzzy = normalizarChaveBusca(item[0]);
    const cNovoFuzzy = normalizarChaveBusca(item[1]);

    return cAntigo.includes(termo) || cNovo.includes(termo) || cDesc.includes(termo) ||
           cCfopE === termo || cCfopS === termo || cMacro.includes(termo) || cOper.includes(termo) ||
           (termoFuzzy.length >= 3 && (cAntigoFuzzy.includes(termoFuzzy) || cNovoFuzzy.includes(termoFuzzy)));
  });

  if (matches.length === 0) {
    if (boxMatches) boxMatches.style.display = 'none';
    document.getElementById(`deparaValAntigo_${id}`).textContent = raw.toUpperCase();
    document.getElementById(`deparaNovoTxt_${id}`).textContent = "Não encontrado";
    document.getElementById(`deparaOperacao_${id}`).textContent = "--";
    document.getElementById(`deparaDescricao_${id}`).textContent = "Nenhum código correspondente encontrado na tabela.";
    document.getElementById(`deparaIcms_${id}`).textContent = "--";
    document.getElementById(`deparaIpi_${id}`).textContent = "--";
    document.getElementById(`deparaPis_${id}`).textContent = "--";
    document.getElementById(`deparaCofins_${id}`).textContent = "--";
    document.getElementById(`deparaIss_${id}`).textContent = "--";
    document.getElementById(`deparaTaxa_${id}`).textContent = "--";
    document.getElementById(`deparaCfopE_${id}`).textContent = "--";
    document.getElementById(`deparaCfopS_${id}`).textContent = "--";
    document.getElementById(`deparaMacro_${id}`).textContent = "--";
    document.getElementById(`deparaComb_${id}`).textContent = "--";
    return;
  }

  const exact = matches.find(item => 
    normalizar(item[0]) === termo || normalizar(item[1]) === termo ||
    normalizarChaveBusca(item[0]) === termoFuzzy || normalizarChaveBusca(item[1]) === termoFuzzy
  );
  const selected = exact || matches[0];
  exibirImpostoSlot(selected, id);

  if (matches.length > 1 && boxMatches) {
    let html = '';
    matches.slice(0, 8).forEach(m => {
      const codExib = (m[0] && m[0] !== '-') ? m[0] : 'Novo Direto';
      html += `
        <div class="depara-match-row" onclick="selecionarImpostoPelaLinhaSlot('${m[1]}', ${id})">
          <span style="font-family:Consolas, monospace; font-weight:bold; color:var(--destino);">${codExib}</span>
          <span style="color:var(--text-muted); font-size:0.75rem;">➔</span>
          <span style="font-family:Consolas, monospace; font-weight:bold; color:var(--brand-green);">${m[1]}</span>
          <span style="font-size:0.72rem; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:400px; margin-left:6px;">${m[10] || ''}</span>
        </div>
      `;
    });
    boxMatches.innerHTML = html;
    boxMatches.style.display = 'flex';
  } else if (boxMatches) {
    boxMatches.style.display = 'none';
  }
}

function exibirImpostoSlot(item, id) {
  const codAntigo = (item[0] && item[0] !== '-') ? item[0] : "Novo Direto (Sem código antigo)";
  document.getElementById(`deparaValAntigo_${id}`).textContent = codAntigo;
  document.getElementById(`deparaNovoTxt_${id}`).textContent = item[1] || "--";
  document.getElementById(`deparaMacro_${id}`).textContent = item[2] || "--";
  document.getElementById(`deparaOperacao_${id}`).textContent = item[3] || "--";
  document.getElementById(`deparaIcms_${id}`).textContent = item[4] || "--";
  document.getElementById(`deparaIpi_${id}`).textContent = item[5] || "--";
  document.getElementById(`deparaPis_${id}`).textContent = item[6] || "--";
  document.getElementById(`deparaCofins_${id}`).textContent = item[7] || "--";
  document.getElementById(`deparaIss_${id}`).textContent = item[8] || "--";
  document.getElementById(`deparaComb_${id}`).textContent = item[9] || "-";
  document.getElementById(`deparaDescricao_${id}`).textContent = item[10] || "Descrição não cadastrada";
  document.getElementById(`deparaTaxa_${id}`).textContent = item[11] || "--";
  document.getElementById(`deparaCfopE_${id}`).textContent = item[12] || "--";
  document.getElementById(`deparaCfopS_${id}`).textContent = item[13] || "--";
}

function selecionarImpostoPelaLinhaSlot(codNovo, id) {
  const item = dbImpostos.find(x => x[1] === codNovo);
  if (item) {
    document.getElementById(`inputCodAntigo_${id}`).value = item[1];
    const boxMatches = document.getElementById(`deparaMatchesBox_${id}`);
    if (boxMatches) boxMatches.style.display = 'none';
    exibirImpostoSlot(item, id);
  }
}

function copiarNovoCodigoImposto(el, id) {
  const texto = document.getElementById(`deparaNovoTxt_${id}`).textContent.trim();
  if (!texto || texto === "--" || texto.includes("Não encontrado")) return;
  navigator.clipboard.writeText(texto).then(() => {
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 900);
  });
}

function limparSlotDePara(id) {
  const input = document.getElementById(`inputCodAntigo_${id}`);
  if (input) { input.value = ""; input.focus(); }
  const boxMatches = document.getElementById(`deparaMatchesBox_${id}`);
  if (boxMatches) boxMatches.style.display = 'none';
  limparSlotVisual(id);
}

function limparSlotVisual(id) {
  document.getElementById(`deparaValAntigo_${id}`).textContent = "--";
  document.getElementById(`deparaNovoTxt_${id}`).textContent = "--";
  document.getElementById(`deparaOperacao_${id}`).textContent = "--";
  document.getElementById(`deparaDescricao_${id}`).textContent = "Digite um código antigo, código novo, CFOP ou palavra-chave acima.";
  document.getElementById(`deparaIcms_${id}`).textContent = "--";
  document.getElementById(`deparaIpi_${id}`).textContent = "--";
  document.getElementById(`deparaPis_${id}`).textContent = "--";
  document.getElementById(`deparaCofins_${id}`).textContent = "--";
  document.getElementById(`deparaIss_${id}`).textContent = "--";
  document.getElementById(`deparaTaxa_${id}`).textContent = "--";
  document.getElementById(`deparaCfopE_${id}`).textContent = "--";
  document.getElementById(`deparaCfopS_${id}`).textContent = "--";
  document.getElementById(`deparaMacro_${id}`).textContent = "--";
  document.getElementById(`deparaComb_${id}`).textContent = "--";
}

/* CALCULADORA DE RETENÇÕES & ENGENHARIA REVERSA */
function parseMoney(valStr) {
  if (!valStr) return 0;
  const clean = valStr.toString().replace(/\./g, '').replace(',', '.').replace(/[^0-9.-]/g, '');
  return parseFloat(clean) || 0;
}

function fmtMoney(val) {
  return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtFrac(val) {
  return val.toFixed(5).replace('.', ',');
}

function extrairNumeroLimpo(str) {
  if (!str) return "0,00";
  let clean = str.toString().replace(/R\$/g, '').replace(/[\+\-📋✓]/g, '').replace(/exato:/gi, '').replace(/Copiado!/gi, '').trim();
  const match = clean.match(/[0-9]+(?:\.[0-9]{3})*(?:,[0-9]{1,5})?/);
  if (match) return match[0];
  return clean;
}

function copiarValorAvulso(el, idOrigem) {
  let rawText = "";
  if (idOrigem) {
    const origEl = document.getElementById(idOrigem);
    rawText = origEl ? (origEl.innerText || origEl.textContent) : "";
  } else if (el) {
    rawText = el.innerText || el.textContent;
  }

  const valorLimpo = extrairNumeroLimpo(rawText);
  navigator.clipboard.writeText(valorLimpo).then(() => {
    const target = el || document.getElementById(idOrigem);
    const originalHtml = target.innerHTML;
    target.innerHTML = `<span style="color:var(--brand-green); font-weight:800;">✓ Copiado (${valorLimpo})!</span>`;
    setTimeout(() => { target.innerHTML = originalHtml; }, 900);
  });
}

function copiarDeducaoIdentificada(btn) {
  const titulo = document.getElementById('diagPerfilNome').innerText;
  const texto = document.getElementById('diagPerfilTexto').innerText;
  const bruto = document.getElementById('resumoBruto').innerText;
  const desc = document.getElementById('resumoDesconto').innerText;
  const retencao = document.getElementById('resumoRetencoes').innerText;
  const liquido = document.getElementById('resumoLiquido').innerText;

  const textoCompleto = `${titulo}\n${texto}\nBruto: ${bruto} | Desconto Condicional: ${desc} | Retenções: ${retencao} | Líquido: ${liquido}`;
  navigator.clipboard.writeText(textoCompleto).then(() => {
    const orig = btn.innerText;
    btn.innerText = "✓ Copiado!";
    setTimeout(() => { btn.innerText = orig; }, 1000);
  });
}

function limparBruto() {
  document.getElementById('calcValorBruto').value = "";
  document.getElementById('boxDiagnosticoReverso').style.display = 'none';
  recalcularModoDireto();
  document.getElementById('calcValorBruto').focus();
}

function limparDesconto() {
  document.getElementById('calcValorDesconto').value = "";
  aoDigitarValoresCalc();
  document.getElementById('calcValorDesconto').focus();
}

function limparLiquidoReverso() {
  document.getElementById('calcValorLiquidoInput').value = "";
  document.getElementById('boxDiagnosticoReverso').style.display = 'none';
  recalcularModoDireto();
  document.getElementById('calcValorLiquidoInput').focus();
}

function limparAmbosCamposCalculadora() {
  document.getElementById('calcValorBruto').value = "";
  document.getElementById('calcValorDesconto').value = "";
  document.getElementById('calcValorLiquidoInput').value = "";
  document.getElementById('boxDiagnosticoReverso').style.display = 'none';

  aliqRetencoes.issqn = 0;
  aliqRetencoes.irrf = 0;
  aliqRetencoes.pcc = 0;
  aliqRetencoes.inss = 0;

  atualizarPillsPorValor('issqn', 0);
  atualizarPillsPorValor('irrf', 0);
  atualizarPillsPorValor('pcc', 0);
  atualizarPillsPorValor('inss', 0);

  recalcularModoDireto();
  document.getElementById('calcValorBruto').focus();
}

function converterDiferencaEmDesconto() {
  if (diferencaAtipicaDetectada > 0) {
    document.getElementById('calcValorDesconto').value = fmtMoney(diferencaAtipicaDetectada);
    aoDigitarValoresCalc();
  }
}

function aoDigitarValoresCalc() {
  const bruto = parseMoney(document.getElementById('calcValorBruto').value);
  const liquidoStr = document.getElementById('calcValorLiquidoInput').value.trim();
  if (liquidoStr) {
    executarEngenhariaReversa();
  } else {
    recalcularModoDireto();
  }
}

function atualizarPillsPorValor(tipo, valor) {
  const box = document.getElementById(`boxRet${tipo.charAt(0).toUpperCase() + tipo.slice(1)}`);
  if (!box) return;
  const pills = box.querySelectorAll('.ret-pill');
  pills.forEach(p => {
    const pVal = parseFloat(p.getAttribute('data-val') || '0');
    if (Math.abs(pVal - valor) < 0.01) {
      p.classList.add('active');
    } else {
      p.classList.remove('active');
    }
  });
}

function executarEngenhariaReversa() {
  const bruto = parseMoney(document.getElementById('calcValorBruto').value);
  const desconto = parseMoney(document.getElementById('calcValorDesconto').value);
  const liquido = parseMoney(document.getElementById('calcValorLiquidoInput').value);
  const boxDiag = document.getElementById('boxDiagnosticoReverso');
  const btnConverter = document.getElementById('btnConverterDesconto');

  if (bruto <= 0 || liquido <= 0) {
    boxDiag.style.display = 'none';
    btnConverter.style.display = 'none';
    recalcularModoDireto();
    return;
  }

  const diffTotal = Math.max(0, bruto - liquido);
  const diffImpostos = Math.max(0, diffTotal - desconto);
  const pctImpostos = bruto > 0 ? (diffImpostos / bruto) * 100 : 0;
  diferencaAtipicaDetectada = diffImpostos;

  boxDiag.style.display = 'flex';

  if (diffTotal === 0) {
    document.getElementById('diagPerfilNome').textContent = "🎯 Dedução Identificada: Sem Abatimentos (Líquido = Bruto)";
    document.getElementById('diagPerfilTexto').textContent = "O valor líquido é igual ao bruto. A fatura não possui retenções nem descontos.";
    btnConverter.style.display = 'none';
    atualizarPillsPorValor('issqn', 0);
    atualizarPillsPorValor('irrf', 0);
    atualizarPillsPorValor('pcc', 0);
    atualizarPillsPorValor('inss', 0);
    atualizarInterfacePorValores(bruto, desconto, 0, 0, 0, 0);
    return;
  }

  if (diffImpostos <= 0.02 && desconto > 0) {
    document.getElementById('diagPerfilNome').textContent = `🎯 Dedução Identificada: Desconto Condicional / Abatimento de R$ ${fmtMoney(desconto)}`;
    document.getElementById('diagPerfilTexto').textContent = `Diferença total de R$ ${fmtMoney(diffTotal)} 100% explicada pelo Desconto Condicional informado. Sem retenções na fonte de impostos.`;
    btnConverter.style.display = 'none';
    atualizarPillsPorValor('issqn', 0);
    atualizarPillsPorValor('irrf', 0);
    atualizarPillsPorValor('pcc', 0);
    atualizarPillsPorValor('inss', 0);
    atualizarInterfacePorValores(bruto, desconto, 0, 0, 0, 0);
    return;
  }

  const irrf_opts = [0.0, 0.010, 0.015];
  const pcc_opts = [0.0, 0.0465];
  const inss_opts = [0.0, 0.035, 0.11];
  const iss_opts = [0.0, 0.02, 0.03, 0.04, 0.05];

  let melhorMatch = null;
  let menorDiff = 999999;

  for (const ir of irrf_opts) {
    for (const pc of pcc_opts) {
      for (const inss of inss_opts) {
        for (const iss of iss_opts) {
          if (ir === 0 && pc === 0 && inss === 0 && iss === 0) continue;

          const v_ir = Math.round(bruto * ir * 100) / 100;
          const v_pi = pc > 0 ? Math.round(bruto * 0.0065 * 100) / 100 : 0;
          const v_co = pc > 0 ? Math.round(bruto * 0.0300 * 100) / 100 : 0;
          const v_cs = pc > 0 ? Math.round(bruto * 0.0100 * 100) / 100 : 0;
          const v_pc = v_pi + v_co + v_cs;
          const v_in = Math.round(bruto * inss * 100) / 100;
          const v_is = Math.round(bruto * iss * 100) / 100;
          const totalSimulado = v_ir + v_pc + v_in + v_is;

          const diff = Math.abs(totalSimulado - diffImpostos);
          if (diff < menorDiff && diff <= 0.05) {
            menorDiff = diff;

            const partes = [];
            if (ir > 0) partes.push(`IRRF ${(ir*100).toFixed(1).replace('.0', '')}%`);
            if (pc > 0) partes.push("PCC 4,65%");
            if (inss > 0) partes.push(`INSS ${(inss*100).toFixed(1).replace('.0', '')}%`);
            if (iss > 0) partes.push(`ISSQN ${(iss*100).toFixed(0)}%`);

            const aliqTotal = (ir + pc + inss + iss) * 100;
            const titulo = `Retenção de ${aliqTotal.toFixed(2).replace('.', ',')}% (${partes.join(' + ')})`;

            let desc = "Retenção apurada por decomposição tributária oficial.";
            if (inss > 0 && ir === 0.01) {
              desc = "Fornecimento / cessão de mão de obra (IRRF 1%, INSS 11% e contribuições sociais).";
            } else if (ir === 0.015 && pc > 0 && inss === 0 && iss === 0) {
              desc = "Tributação Federal plena de serviços técnicos / profissionais.";
            } else if (iss > 0 && ir === 0 && pc === 0 && inss === 0) {
              desc = "Retenção municipal exclusiva de ISSQN pelo tomador de serviço.";
            }

            melhorMatch = {
              titulo: `🎯 Dedução Identificada: ${titulo}`,
              desc: `Diferença de impostos de <strong>R$ ${fmtMoney(diffImpostos)} (${pctImpostos.toFixed(2).replace('.', ',')}%)</strong>.<br>${desc}`,
              irrf_rate: ir * 100,
              pcc_rate: pc * 100,
              inss_rate: inss * 100,
              iss_rate: iss * 100,
              v_ir, v_pc, v_in, v_is
            };
          }
        }
      }
    }
  }

  if (melhorMatch) {
    document.getElementById('diagPerfilNome').textContent = melhorMatch.titulo;
    document.getElementById('diagPerfilTexto').innerHTML = melhorMatch.desc;
    btnConverter.style.display = 'none';

    aliqRetencoes.issqn = melhorMatch.iss_rate;
    aliqRetencoes.irrf = melhorMatch.irrf_rate;
    aliqRetencoes.pcc = melhorMatch.pcc_rate;
    aliqRetencoes.inss = melhorMatch.inss_rate;

    atualizarPillsPorValor('issqn', melhorMatch.iss_rate);
    atualizarPillsPorValor('irrf', melhorMatch.irrf_rate);
    atualizarPillsPorValor('pcc', melhorMatch.pcc_rate);
    atualizarPillsPorValor('inss', melhorMatch.inss_rate);

    atualizarInterfacePorValores(bruto, desconto, melhorMatch.v_is, melhorMatch.v_ir, melhorMatch.v_pc, melhorMatch.v_in);
  } else {
    const baseEstimadaPcc = Math.round((diffImpostos / 0.0465) * 100) / 100;
    let textoDica = `Diferença calculada de <strong>R$ ${fmtMoney(diffImpostos)}</strong> (${pctImpostos.toFixed(2).replace('.', ',')}% do total).<br>`;

    if (Math.abs(Math.round(baseEstimadaPcc * 0.0465 * 100) / 100 - diffImpostos) <= 0.04 && baseEstimadaPcc < bruto) {
      textoDica += `💡 <strong>Atenção Fiscal:</strong> Esse valor bate exatamente com retenção de <strong>PCC (4,65%) sobre Base Reduzida de R$ ${fmtMoney(baseEstimadaPcc)}</strong> (art. 8º da IN SRF 459/2004), ou pode ser um <strong>Desconto Condicional</strong> destacado na fatura.`;
    } else {
      textoDica += `Pode se tratar de Desconto Comercial / Condicional na fatura, dedução de materiais da base ou alíquota municipal específica.`;
    }

    document.getElementById('diagPerfilNome').textContent = `🎯 Dedução Identificada: Diferença Não Padrão (${pctImpostos.toFixed(2).replace('.', ',')}%)`;
    document.getElementById('diagPerfilTexto').innerHTML = textoDica;
    btnConverter.style.display = 'inline-block';

    atualizarInterfacePorValores(bruto, desconto, diffImpostos, 0, 0, 0);
  }
}

function atualizarInterfacePorValores(bruto, desconto, vIss, vIrrf, vPcc, vInss) {
  document.getElementById('valRetIssqnMain').textContent = `R$ ${fmtMoney(vIss)}`;
  document.getElementById('valRetIrrfMain').textContent = `R$ ${fmtMoney(vIrrf)}`;
  document.getElementById('valRetPccMain').textContent = `R$ ${fmtMoney(vPcc)}`;
  document.getElementById('valRetInssMain').textContent = `R$ ${fmtMoney(vInss)}`;

  const exatoIss = (vIss > 0 && bruto > 0) ? (bruto * (aliqRetencoes.issqn || 5.0) / 100) : 0;
  const exatoIrrf = (vIrrf > 0 && bruto > 0) ? (bruto * (aliqRetencoes.irrf || 1.5) / 100) : 0;
  const exatoPcc = (vPcc > 0 && bruto > 0) ? (bruto * (aliqRetencoes.pcc || 4.65) / 100) : 0;
  const exatoInss = (vInss > 0 && bruto > 0) ? (bruto * (aliqRetencoes.inss || 11.0) / 100) : 0;

  document.getElementById('valRetIssqnFrac').textContent = `exato: ${fmtFrac(exatoIss)} 📋`;
  document.getElementById('valRetIrrfFrac').textContent = `exato: ${fmtFrac(exatoIrrf)} 📋`;
  document.getElementById('valRetPccFrac').textContent = `exato: ${fmtFrac(exatoPcc)} 📋`;
  document.getElementById('valRetInssFrac').textContent = `exato: ${fmtFrac(exatoInss)} 📋`;

  const vPis = vPcc > 0 ? (bruto * 0.0065) : 0;
  const vCof = vPcc > 0 ? (bruto * 0.0300) : 0;
  const vCsl = vPcc > 0 ? (bruto * 0.0100) : 0;

  document.getElementById('fracPisVal').textContent = `R$ ${fmtMoney(vPis)} (ex: ${fmtFrac(vPis)}) 📋`;
  document.getElementById('fracCofinsVal').textContent = `R$ ${fmtMoney(vCof)} (ex: ${fmtFrac(vCof)}) 📋`;
  document.getElementById('fracCsllVal').textContent = `R$ ${fmtMoney(vCsl)} (ex: ${fmtFrac(vCsl)}) 📋`;

  document.getElementById('chkIssqnRetido').checked = (vIss > 0);
  document.getElementById('chkIrrfRetido').checked = (vIrrf > 0);
  document.getElementById('chkPccRetido').checked = (vPcc > 0);
  document.getElementById('chkInssRetido').checked = (vInss > 0);

  document.getElementById('boxRetIssqn').classList.toggle('active', vIss > 0);
  document.getElementById('boxRetIrrf').classList.toggle('active', vIrrf > 0);
  document.getElementById('boxRetPcc').classList.toggle('active', vPcc > 0);
  document.getElementById('boxRetInss').classList.toggle('active', vInss > 0);

  const totalRetImpostos = vIss + vIrrf + vPcc + vInss;
  const liquido = Math.max(0, bruto - desconto - totalRetImpostos);

  document.getElementById('resumoBruto').textContent = `R$ ${fmtMoney(bruto)}`;
  document.getElementById('resumoDesconto').textContent = `R$ ${fmtMoney(desconto)}`;
  document.getElementById('resumoRetencoes').textContent = `R$ ${fmtMoney(totalRetImpostos)}`;
  document.getElementById('resumoLiquido').textContent = `R$ ${fmtMoney(liquido)}`;
}

function setAliqRet(tipo, valor, el) {
  aliqRetencoes[tipo] = valor;
  const parent = el.parentElement;
  parent.querySelectorAll('.ret-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');

  const chk = document.getElementById(`chk${tipo.charAt(0).toUpperCase() + tipo.slice(1)}Retido`);
  if (chk) chk.checked = (valor > 0);

  document.getElementById('boxDiagnosticoReverso').style.display = 'none';
  document.getElementById('calcValorLiquidoInput').value = "";
  recalcularModoDireto();
}

function aoMudarCheckboxManual() {
  document.getElementById('boxDiagnosticoReverso').style.display = 'none';
  document.getElementById('calcValorLiquidoInput').value = "";
  recalcularModoDireto();
}

function recalcularModoDireto() {
  const bruto = parseMoney(document.getElementById('calcValorBruto').value);
  const desconto = parseMoney(document.getElementById('calcValorDesconto').value);
  const chkIss = document.getElementById('chkIssqnRetido').checked;
  const chkIrrf = document.getElementById('chkIrrfRetido').checked;
  const chkPcc = document.getElementById('chkPccRetido').checked;
  const chkInss = document.getElementById('chkInssRetido').checked;

  const vIss = (chkIss && aliqRetencoes.issqn > 0) ? Math.round(bruto * (aliqRetencoes.issqn / 100) * 100) / 100 : 0;
  const vIrrf = (chkIrrf && aliqRetencoes.irrf > 0) ? Math.round(bruto * (aliqRetencoes.irrf / 100) * 100) / 100 : 0;
  const vPcc = (chkPcc && aliqRetencoes.pcc > 0) ? Math.round(bruto * (aliqRetencoes.pcc / 100) * 100) / 100 : 0;
  const vInss = (chkInss && aliqRetencoes.inss > 0) ? Math.round(bruto * (aliqRetencoes.inss / 100) * 100) / 100 : 0;

  atualizarInterfacePorValores(bruto, desconto, vIss, vIrrf, vPcc, vInss);
}

function copiarValorLiquido() {
  const el = document.getElementById('resumoLiquido');
  let texto = extrairNumeroLimpo(el.innerText || el.textContent);
  navigator.clipboard.writeText(texto).then(() => {
    const orig = el.textContent;
    el.textContent = `✓ Copiado (${texto})!`;
    setTimeout(() => { el.textContent = orig; }, 900);
  });
}

/* CFOPS */
function adicionarCfopSlot() {
  cfopSlotCount++;
  const container = document.getElementById('cfopSlotsContainer');
  const div = document.createElement('div');
  const id = cfopSlotCount;
  div.innerHTML = `
    <div class="cfop-box" id="cfopSlot_${id}">
      <div class="cfop-header">
        <span class="cfop-title custom">🔍 Consulta CFOP #${id}</span>
        <button class="btn-remove-slot" onclick="removerCfopSlot(${id})">➖ Recolher (-)</button>
      </div>
      <div class="cfop-input-group">
        <input type="text" id="manualCfop_${id}" class="cfop-input-manual" placeholder="5102" value="5102" maxlength="5" oninput="atualizarDescricaoCFOPGenerico(${id})">
        <button class="btn-copy-cfop-manual" onclick="copiarCFOPManual('manualCfop_${id}', this)">Copiar CFOP</button>
      </div>
      <div class="cfop-desc-box" id="descCfop_${id}"><strong>CFOP 5102:</strong>&nbsp;Venda de mercadoria adquirida ou recebida de terceiros no mesmo Estado.</div>
    </div>
  `;
  container.appendChild(div.firstElementChild);
  document.getElementById('cfopBody').style.display = 'flex';
  document.getElementById('btnToggleCfop').textContent = '➖ Recolher Módulo';
  atualizarDescricaoCFOPGenerico(id);
}

function removerCfopSlot(id) {
  const el = document.getElementById(`cfopSlot_${id}`);
  if (el) el.remove();
}

function atualizarDescricaoCFOPGenerico(id) {
  const input = document.getElementById(`manualCfop_${id}`);
  const descBox = document.getElementById(`descCfop_${id}`);
  if (!input || !descBox) return;
  const rawVal = input.value.trim().replace(/\D/g, '');
  if (rawVal.length < 4) {
    descBox.textContent = "Digite os 4 dígitos do CFOP para exibir a descrição oficial.";
    return;
  }
  descBox.innerHTML = `<strong>CFOP ${rawVal}:</strong>&nbsp;` + buscarDescricaoCFOP(rawVal);
}

function buscarDescricaoCFOP(codigo) {
  codigo = codigo.replace(/\D/g, '');
  if (dicionarioCFOP[codigo]) return dicionarioCFOP[codigo];
  const suf = codigo.substring(1);
  const tipoOp = (codigo.startsWith('1') || codigo.startsWith('5')) ? "no mesmo Estado" : "para outro Estado";
  if (suf === '102') return `Venda de mercadoria adquirida de terceiros ${tipoOp}.`;
  if (suf === '405') return `Venda de mercadoria com Substituição Tributária ${tipoOp}.`;
  if (suf === '152') return `Transferência de mercadoria de terceiros ${tipoOp}.`;
  if (suf === '202') return `Devolução de compra para comercialização ${tipoOp}.`;
  if (suf === '949') return `Outra saída de mercadoria não especificada ${tipoOp}.`;
  if (suf === '353') return `Prestação de serviço de transporte a estabelecimento comercial ${tipoOp}.`;
  if (suf === '352') return `Prestação de serviço de transporte a estabelecimento industrial ${tipoOp}.`;
  return "Código CFOP válido. Verifique os detalhes na legislação do ICMS.";
}

function atualizarDescricaoCFOP(tipo) {
  const input = document.getElementById(tipo === 'nfe' ? 'manualCfopNfe' : 'manualCfopCte');
  const descBox = document.getElementById(tipo === 'nfe' ? 'descCfopNfe' : 'descCfopCte');
  if (!input || !descBox) return;
  const rawVal = input.value.trim().replace(/\D/g, '');
  if (rawVal.length < 4) {
    descBox.textContent = "Digite os 4 dígitos do CFOP para exibir a descrição oficial.";
    return;
  }
  descBox.innerHTML = `<strong>CFOP ${rawVal}:</strong>&nbsp;` + buscarDescricaoCFOP(rawVal);
}

function copiarCFOPManual(inputId, btn) {
  const input = document.getElementById(inputId);
  let valor = input.value.trim().replace(/\D/g, '');
  if (!valor) return;
  navigator.clipboard.writeText(valor).then(() => {
    btn.innerText = "✓ Copiado!";
    setTimeout(() => { btn.innerText = "Copiar CFOP"; }, 900);
  });
}

function aplicarPresetCFOP(tipo, sulfixo) {
  const prefixo = obterPrefixoOperacao();
  let codigo = prefixo + sulfixo;
  if (sulfixo === '405' && prefixo === '6') codigo = '6403';
  const inputId = tipo === 'nfe' ? 'manualCfopNfe' : 'manualCfopCte';
  const btnId = tipo === 'nfe' ? 'btnCopyNfe' : 'btnCopyCte';
  const input = document.getElementById(inputId);
  input.value = codigo;
  atualizarDescricaoCFOP(tipo);
  copiarCFOPManual(inputId, document.getElementById(btnId));
}

/* DESMEMBRADOR DE CHAVES */
function adicionarKeySlot() {
  keySlotCount++;
  const container = document.getElementById('keySlotsContainer');
  const div = document.createElement('div');
  const id = keySlotCount;
  div.innerHTML = `
    <div class="key-slot" id="keySlot_${id}">
      <div class="key-slot-header">
        <span class="key-slot-title">🔑 Chave #${id}</span>
        <button class="btn-remove-slot" onclick="removerKeySlot(${id})">➖ Recolher (-)</button>
      </div>
      <div class="key-input-row">
        <input type="text" id="inputChaveAcesso_${id}" class="input-cidade input-key" placeholder="Cole a chave aqui (44 dígitos NF-e/CT-e ou 50 dígitos NFS-e)..." oninput="desmembrarChaveSlot(${id})">
        <button class="btn-sefaz-consult" id="btnConsultarPortal_${id}" onclick="abrirConsultaSefazSlot(${id})">🔍 Consultar Portal</button>
        <button class="btn-key-clear" onclick="limparChaveSlot(${id})">Limpar</button>
      </div>
      <div class="key-grid-results">
        <div class="key-chip-result key-chip-full" onclick="copiarTextoValor(this, 'valDescCompleta_${id}')">
          <div class="key-chip-label"><span>Descrição Completa</span><span>📋 copiar</span></div>
          <div class="key-chip-val highlight" id="valDescCompleta_${id}">--</div>
          <span class="feedback-badge">Copiado!</span>
        </div>
        <div class="key-chip-result" onclick="copiarTextoValor(this, 'valChaveLimpa_${id}')">
          <div class="key-chip-label"><span>Chave Limpa</span><span>📋 copiar</span></div>
          <div class="key-chip-val highlight" id="valChaveLimpa_${id}">--</div>
          <span class="feedback-badge">Copiado!</span>
        </div>
        <div class="key-chip-result" onclick="copiarTextoValor(this, 'valCnpjEmitente_${id}')">
          <div class="key-chip-label"><span>CNPJ / CPF Prestador/Emitente</span><span>📋 copiar</span></div>
          <div class="key-chip-val" id="valCnpjEmitente_${id}">--</div>
          <span class="feedback-badge">Copiado!</span>
        </div>
        <div class="key-chip-result" onclick="copiarTextoValor(this, 'valDocSerie_${id}')">
          <div class="key-chip-label"><span>Documento & Série</span><span>📋 copiar</span></div>
          <div class="key-chip-val highlight" id="valDocSerie_${id}">--</div>
          <span class="feedback-badge">Copiado!</span>
        </div>
        <div class="key-chip-result" onclick="copiarTextoValor(this, 'valInfoAdicional_${id}')">
          <div class="key-chip-label"><span>Município / UF &bull; Emissão &bull; Modelo</span><span>📋 copiar</span></div>
          <div class="key-chip-val" id="valInfoAdicional_${id}">--</div>
          <span class="feedback-badge">Copiado!</span>
        </div>
      </div>
    </div>
  `;
  container.appendChild(div.firstElementChild);
  document.getElementById('keyBody').style.display = 'flex';
  document.getElementById('btnToggleKey').textContent = '➖ Recolher Módulo';
}

function removerKeySlot(id) {
  const el = document.getElementById(`keySlot_${id}`);
  if (el) el.remove();
}

function desmembrarChaveSlot(id) {
  const input = document.getElementById(`inputChaveAcesso_${id}`);
  let chave = input.value.trim().replace(/\D/g, '');

  const elDescComp = document.getElementById(`valDescCompleta_${id}`);
  const elLimpa = document.getElementById(`valChaveLimpa_${id}`);
  const elCnpj = document.getElementById(`valCnpjEmitente_${id}`);
  const elDocSerie = document.getElementById(`valDocSerie_${id}`);
  const elInfo = document.getElementById(`valInfoAdicional_${id}`);
  const btnPortal = document.getElementById(`btnConsultarPortal_${id}`);

  if (!chave) {
    elDescComp.textContent = "--"; elLimpa.textContent = "--"; elCnpj.textContent = "--"; elDocSerie.textContent = "--"; elInfo.textContent = "--";
    return;
  }

  elLimpa.textContent = chave;

  // NFS-E PADRÃO NACIONAL (50 DÍGITOS)
  if (chave.length >= 50) {
    chave = chave.substring(0, 50);
    elLimpa.textContent = chave;

    const cMun = chave.substring(0, 7);
    const cnpjRaw = chave.substring(9, 23);
    const nNfsRaw = chave.substring(23, 36);
    const nDoc = parseInt(nNfsRaw, 10).toString();
    const aamm = chave.substring(36, 40);

    const cnpjFmt = cnpjRaw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
    elCnpj.textContent = cnpjFmt;

    elDocSerie.textContent = `NFSE ${nDoc}`;
    elDescComp.textContent = `NFSE ${nDoc} CHAVE ${chave}`;

    const siglaUf = ufsPrefix[cMun.substring(0, 2)] || cMun.substring(0, 2);
    const ano = "20" + aamm.substring(0, 2);
    const mes = aamm.substring(2, 4);

    const munObj = listaCidades.find(m => m.c === cMun);
    const nomeMun = munObj ? munObj.n : `Mun ${cMun}`;

    elInfo.textContent = `${nomeMun}/${siglaUf} • ${mes}/${ano} • NFS-e Nacional`;
    if (btnPortal) btnPortal.textContent = "🔍 Portal NFS-e";
  }
  // NF-E / CT-E / MDF-E (44 DÍGITOS)
  else if (chave.length >= 44) {
    chave = chave.substring(0, 44);
    elLimpa.textContent = chave;
    const cUF = chave.substring(0, 2);
    const aamm = chave.substring(2, 6);
    const cnpjRaw = chave.substring(6, 20);
    const mod = chave.substring(20, 22);
    const serie = parseInt(chave.substring(22, 25), 10);
    const nDoc = chave.substring(25, 34);

    const cnpjFormatado = cnpjRaw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
    elCnpj.textContent = cnpjFormatado;

    let nomeMod = (mod === "57") ? "CTE" : ((mod === "65") ? "NFCE" : ((mod === "58") ? "MDFE" : "NFE"));
    elDocSerie.textContent = `${nomeMod} ${nDoc} SERIE ${serie}`;
    elDescComp.textContent = `${nomeMod} ${nDoc} SERIE ${serie} CHAVE ${chave}`;

    const siglaUf = ufsPrefix[cUF] || cUF;
    const ano = "20" + aamm.substring(0, 2);
    const mes = aamm.substring(2, 4);
    elInfo.textContent = `${siglaUf} • ${mes}/${ano} • Mod ${mod}`;
    if (btnPortal) btnPortal.textContent = (mod === "57") ? "🔍 Portal CT-e" : "🔍 Portal NF-e";
  } else {
    elDescComp.textContent = `Aguardando dígitos (${chave.length} de 44 ou 50)`;
    elCnpj.textContent = `--`;
    elDocSerie.textContent = `--`;
    elInfo.textContent = `--`;
  }
}

function limparChaveSlot(id) {
  const input = document.getElementById(`inputChaveAcesso_${id}`);
  if (input) { input.value = ""; desmembrarChaveSlot(id); input.focus(); }
}

function abrirConsultaSefazSlot(id) {
  const input = document.getElementById(`inputChaveAcesso_${id}`);
  let chave = input.value.trim().replace(/\D/g, '');
  if (!chave) { alert("Cole a chave antes de consultar."); input.focus(); return; }

  navigator.clipboard.writeText(chave).then(() => {
    if (chave.length >= 50) {
      window.open("https://www.nfse.gov.br/consultapublica", '_blank');
      return;
    }
    const mod = chave.length >= 22 ? chave.substring(20, 22) : "55";
    const urlSefaz = (mod === "57")
      ? "https://www.cte.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=resumo&tipoConteudo=cktLvUUKqh0="
      : "https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=resumo&tipoConteudo=7PhJ+gAVw2g=";
    window.open(urlSefaz, '_blank');
  });
}

function copiarTextoValor(elemento, idValor) {
  const el = document.getElementById(idValor);
  if (!el || el.textContent === "--" || el.textContent.includes("Aguardando")) return;
  let texto = el.textContent.trim();
  if (idValor.includes('valCnpjEmitente')) texto = texto.replace(/\D/g, '');
  navigator.clipboard.writeText(texto).then(() => {
    elemento.classList.add('copied');
    setTimeout(() => elemento.classList.remove('copied'), 900);
  });
}

function checarTeclas(event, tipo) {
  if (event.key === 'Escape') { limparCard(tipo); return; }
  if (event.key === 'Tab' && !event.shiftKey) {
    if (tipo === 'origem' && (origemAguardandoTab || cidadeSelecionadaOri)) {
      event.preventDefault();
      const desInput = document.getElementById('cidadeDestino');
      desInput.focus();
      desInput.select();
      origemAguardandoTab = false;
      return;
    }
  }
  const container = document.getElementById(tipo === 'origem' ? 'resOrigem' : 'resDestino');
  const cards = container.querySelectorAll('.item-card');
  if (cards.length === 0) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (activeIndex[tipo] < cards.length - 1) {
      activeIndex[tipo]++;
      atualizarDestaqueTeclado(cards, activeIndex[tipo]);
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (activeIndex[tipo] > 0) {
      activeIndex[tipo]--;
      atualizarDestaqueTeclado(cards, activeIndex[tipo]);
    }
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (activeIndex[tipo] >= 0 && activeIndex[tipo] < cards.length) {
      cards[activeIndex[tipo]].click();
    } else if (cards.length > 0) {
      cards[0].click();
    }
    if (tipo === 'origem') {
      origemAguardandoTab = true;
      document.getElementById('cidadeOrigem').focus();
    } else {
      document.getElementById('cidadeDestino').focus();
    }
  }
}

function atualizarDestaqueTeclado(cards, idx) {
  cards.forEach((card, i) => {
    if (i === idx) {
      card.classList.add('keyboard-active');
      card.scrollIntoView({ block: 'nearest' });
    } else {
      card.classList.remove('keyboard-active');
    }
  });
}

function limparCard(tipo) {
  if (tipo === 'origem') {
    document.getElementById('cidadeOrigem').value = '';
    document.getElementById('ufOrigem').value = '';
    cidadeSelecionadaOri = null;
    origemAguardandoTab = false;
    document.getElementById('oriView').textContent = 'Nenhuma cidade';
    filtrar('origem');
    document.getElementById('cidadeOrigem').focus();
  } else {
    document.getElementById('cidadeDestino').value = '';
    document.getElementById('ufDestino').value = '';
    cidadeSelecionadaDes = null;
    document.getElementById('desView').textContent = 'Nenhuma cidade';
    filtrar('destino');
    document.getElementById('cidadeDestino').focus();
  }
  atualizarDiagnosticoFiscal();
}

function limparTudo() {
  document.getElementById('cidadeOrigem').value = '';
  document.getElementById('ufOrigem').value = '';
  document.getElementById('cidadeDestino').value = '';
  document.getElementById('ufDestino').value = '';
  cidadeSelecionadaOri = null;
  cidadeSelecionadaDes = null;
  origemAguardandoTab = false;
  document.getElementById('oriView').textContent = 'Nenhuma cidade';
  document.getElementById('desView').textContent = 'Nenhuma cidade';
  filtrar('origem');
  filtrar('destino');
  atualizarDiagnosticoFiscal();
  document.getElementById('cidadeOrigem').focus();
}

function atualizarDiagnosticoFiscal() {
  const diag = document.getElementById('fiscalDiag');
  const aliqVal = document.getElementById('aliquotaVal');
  const inputNfe = document.getElementById('manualCfopNfe');
  const inputCte = document.getElementById('manualCfopCte');

  if (!cidadeSelecionadaOri || !cidadeSelecionadaDes) {
    diag.className = 'fiscal-diag pendente';
    diag.innerHTML = '⚪ Selecione a Origem e o Destino para avaliar a operação fiscal.';
    aliqVal.textContent = '--';
    return;
  }

  const uOri = cidadeSelecionadaOri.u;
  const uDes = cidadeSelecionadaDes.u;
  const isInterna = (uOri === uDes);
  const prefixo = isInterna ? "5" : "6";

  if (inputNfe && inputNfe.value.length === 4) inputNfe.value = prefixo + inputNfe.value.substring(1);
  if (inputCte && inputCte.value.length === 4) inputCte.value = prefixo + inputCte.value.substring(1);

  atualizarDescricaoCFOP('nfe');
  atualizarDescricaoCFOP('cte');

  if (isInterna) {
    diag.className = 'fiscal-diag interna';
    diag.innerHTML = `🟢 <strong>Operação Interna (${uOri} ➔ ${uDes})</strong> — CFOP Inicia com 1 ou 5 | Sem DIFAL`;
    aliqVal.textContent = `Interna ${uOri}`;
    const c1 = document.getElementById('chipNfeVenda'); if (c1) c1.textContent = '5.102';
    const c2 = document.getElementById('chipNfeST'); if (c2) c2.textContent = '5.405';
    const c3 = document.getElementById('chipNfeTransf'); if (c3) c3.textContent = '5.152';
    const c4 = document.getElementById('chipNfeDevol'); if (c4) c4.textContent = '5.202';
    const c5 = document.getElementById('chipNfeOutras'); if (c5) c5.textContent = '5.949';
    const c6 = document.getElementById('chipCteCom'); if (c6) c6.textContent = '5.353';
    const c7 = document.getElementById('chipCteInd'); if (c7) c7.textContent = '5.352';
    const c8 = document.getElementById('chipCteRed'); if (c8) c8.textContent = '5.354';
    const c9 = document.getElementById('chipCteNC'); if (c9) c9.textContent = '5.357';
  } else {
    diag.className = 'fiscal-diag interestadual';
    diag.innerHTML = `🟠 <strong>Operação Interestadual (${uOri} ➔ ${uDes})</strong> — CFOP Inicia com 2 ou 6 | Sujeito a DIFAL`;
    if (sulSudesteSemES.includes(uOri) && norteNordesteCO_ES.includes(uDes)) {
      aliqVal.innerHTML = `<span style="color:#00e676">7%</span> (Sul/Sudeste ➔ N/NE/CO/ES)`;
    } else {
      aliqVal.innerHTML = `<span style="color:#fbbf24">12%</span> (Padrão Interestadual)`;
    }
    const c1 = document.getElementById('chipNfeVenda'); if (c1) c1.textContent = '6.102';
    const c2 = document.getElementById('chipNfeST'); if (c2) c2.textContent = '6.403';
    const c3 = document.getElementById('chipNfeTransf'); if (c3) c3.textContent = '6.152';
    const c4 = document.getElementById('chipNfeDevol'); if (c4) c4.textContent = '6.202';
    const c5 = document.getElementById('chipNfeOutras'); if (c5) c5.textContent = '6.949';
    const c6 = document.getElementById('chipCteCom'); if (c6) c6.textContent = '6.353';
    const c7 = document.getElementById('chipCteInd'); if (c7) c7.textContent = '6.352';
    const c8 = document.getElementById('chipCteRed'); if (c8) c8.textContent = '6.354';
    const c9 = document.getElementById('chipCteNC'); if (c9) c9.textContent = '6.357';
  }
}

function inverterRota() {
  const cOri = document.getElementById('cidadeOrigem').value;
  const uOri = document.getElementById('ufOrigem').value;
  const cDes = document.getElementById('cidadeDestino').value;
  const uDes = document.getElementById('ufDestino').value;

  document.getElementById('cidadeOrigem').value = cDes;
  document.getElementById('ufOrigem').value = uDes;
  document.getElementById('cidadeDestino').value = cOri;
  document.getElementById('ufDestino').value = uOri;

  const temp = cidadeSelecionadaOri;
  cidadeSelecionadaOri = cidadeSelecionadaDes;
  cidadeSelecionadaDes = temp;

  document.getElementById('oriView').textContent = cidadeSelecionadaOri ? `${cidadeSelecionadaOri.n}/${cidadeSelecionadaOri.u} (${cidadeSelecionadaOri.c})` : 'Nenhuma cidade';
  document.getElementById('desView').textContent = cidadeSelecionadaDes ? `${cidadeSelecionadaDes.n}/${cidadeSelecionadaDes.u} (${cidadeSelecionadaDes.c})` : 'Nenhuma cidade';

  filtrar('origem');
  filtrar('destino');
  atualizarDiagnosticoFiscal();
}

function toggleFavorito(cod) {
  if (favoritos.includes(cod)) { favoritos = favoritos.filter(x => x !== cod); }
  else { favoritos.push(cod); }
  try { localStorage.setItem('ibge_favs', JSON.stringify(favoritos)); } catch(e){}
  renderFavoritos();
  filtrar('origem');
  filtrar('destino');
}

function renderFavoritos() {
  const container = document.getElementById('favChipsContainer');
  if (!listaCidades.length) return;
  let html = '';
  favoritos.forEach(cod => {
    const c = listaCidades.find(x => x.c === cod);
    if (c) {
      html += `
        <div class="fav-chip">
          <span>${c.n}/${c.u}</span>
          <span class="fav-btn-send ori" onclick="selecionarFavoritoDireto('${c.c}', 'origem')">Origem</span>
          <span class="fav-btn-send des" onclick="selecionarFavoritoDireto('${c.c}', 'destino')">Destino</span>
          <span class="fav-chip-del" onclick="toggleFavorito('${c.c}')">×</span>
        </div>
      `;
    }
  });
  if (favoritos.length === 0) html = '<span style="font-size:0.75rem; color:var(--text-muted);">Nenhum favorito salvo. Clique em ★ para fixar.</span>';
  container.innerHTML = html;
}

function selecionarFavoritoDireto(cod, tipo) {
  const cidade = listaCidades.find(x => x.c === cod);
  if (!cidade) return;
  if (tipo === 'origem') {
    document.getElementById('cidadeOrigem').value = cidade.n;
    document.getElementById('ufOrigem').value = cidade.u;
    filtrar('origem');
  } else {
    document.getElementById('cidadeDestino').value = cidade.n;
    document.getElementById('ufDestino').value = cidade.u;
    filtrar('destino');
  }
  selecionarECopiar(cod, tipo, null);
}

function aplicarTema(tema) {
  document.documentElement.setAttribute('data-theme', tema);
  try { localStorage.setItem('ibge_tema', tema); } catch(e){}
  const icon = document.getElementById('themeIcon');
  const label = document.getElementById('themeLabel');
  if (tema === 'light') { if (icon) icon.textContent = '🌙'; if (label) label.textContent = 'Modo Escuro'; }
  else { if (icon) icon.textContent = '☀️'; if (label) label.textContent = 'Modo Claro'; }
}

function alternarTema() {
  const atual = document.documentElement.getAttribute('data-theme') || 'dark';
  aplicarTema(atual === 'dark' ? 'light' : 'dark');
}

async function carregarBaseIBGE(forcar = false) {
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const offlineBanner = document.getElementById('offlineBanner');

  if (!forcar) {
    try {
      const cache = localStorage.getItem('ibge_base_v3');
      if (cache) {
        listaCidades = JSON.parse(cache);
        if (listaCidades.length > 0) {
          statusDot.className = 'status-dot ready';
          statusText.textContent = `✅ ${listaCidades.length.toLocaleString('pt-BR')} municípios ativos`;
          if (offlineBanner) offlineBanner.style.display = 'none';
          renderFavoritos();
          return;
        }
      }
    } catch (e) {}
  }

  if (listaCidades.length === 0) {
    listaCidades = baseOfflinePadrao.map(item => ({
      c: item.c,
      n: item.n,
      u: item.u,
      b: normalizar(item.n + " " + item.c)
    }));
    statusDot.className = 'status-dot ready';
    statusText.textContent = `⚡ Base offline ativa (${listaCidades.length} cidades)`;
    renderFavoritos();
  }

  try {
    const res = await fetch("https://servicodados.ibge.gov.br/api/v1/localidades/municipios");
    if (!res.ok) throw new Error("Erro HTTP");
    const dados = await res.json();
    listaCidades = dados.map(item => {
      const codStr = String(item.id);
      const uf = ufsPrefix[codStr.substring(0, 2)] || "--";
      return { c: codStr, n: item.nome, u: uf, b: normalizar(item.nome + " " + codStr) };
    });
    try { localStorage.setItem('ibge_base_v3', JSON.stringify(listaCidades)); } catch(e){}
    statusDot.className = 'status-dot ready';
    statusText.textContent = `✅ ${listaCidades.length.toLocaleString('pt-BR')} municípios ativos`;
    if (offlineBanner) offlineBanner.style.display = 'none';
    renderFavoritos();
  } catch (err) {
    if (offlineBanner) offlineBanner.style.display = 'flex';
    statusDot.className = 'status-dot ready';
    statusText.textContent = `⚡ Modo Offline (${listaCidades.length} cidades)`;
  }
}

function setFormato(fmt, el) {
  formatoAtual = fmt;
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
}

function formatarTexto(cidade) {
  switch (formatoAtual) {
    case 'cidade_uf': return `${cidade.n} - ${cidade.u}`;
    case 'padrao_fiscal': return `${cidade.c} - ${cidade.n}/${cidade.u}`;
    case 'xml': return `<cMun>${cidade.c}</cMun>`;
    default: return cidade.c;
  }
}

function filtrar(tipo) {
  const cInput = document.getElementById(tipo === 'origem' ? 'cidadeOrigem' : 'cidadeDestino');
  const uInput = document.getElementById(tipo === 'origem' ? 'ufOrigem' : 'ufDestino');
  const container = document.getElementById(tipo === 'origem' ? 'resOrigem' : 'resDestino');
  activeIndex[tipo] = -1;

  const termoC = normalizar(cInput.value);
  const termoU = uInput.value.trim().toUpperCase();

  if (!termoC && !termoU) {
    container.innerHTML = '<div class="empty-state">Digite o nome da cidade ou UF acima.</div>';
    return;
  }

  const palavras = termoC.split(/\s+/).filter(p => p.length > 0);
  const filtrados = listaCidades.filter(item => {
    if (termoU && item.u !== termoU) return false;
    return palavras.every(p => item.b.includes(p));
  });

  if (filtrados.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhum município encontrado.</div>';
    return;
  }

  let html = '';
  filtrados.slice(0, 40).forEach((item, idx) => {
    const isFav = favoritos.includes(item.c);
    html += `
      <div class="item-card" data-index="${idx}" id="card_${tipo}_${item.c}" onclick="selecionarECopiar('${item.c}', '${tipo}', this)">
        <div class="format-line">
          <span class="lbl-ibge">IBGE:</span>
          <span class="val-ibge">${item.c}</span>
          <span class="sep">&gt;</span>
          <span class="val-cidade">${item.n}</span>
          <span class="sep">&gt;</span>
          <span class="val-uf">${item.u}</span>
        </div>
        <div class="card-actions">
          <button class="btn-fav-star ${isFav ? 'active' : ''}" title="Favoritar" onclick="event.stopPropagation(); toggleFavorito('${item.c}')">★</button>
          <span class="feedback-badge">Copiado!</span>
        </div>
      </div>
    `;
  });
  container.innerHTML = html;
}

function selecionarECopiar(codigo, tipo, elemento) {
  const cidade = listaCidades.find(x => x.c === codigo);
  if (!cidade) return;

  if (tipo === 'origem') {
    cidadeSelecionadaOri = cidade;
    document.getElementById('oriView').textContent = `${cidade.n}/${cidade.u} (${cidade.c})`;
    origemAguardandoTab = true;
  } else {
    cidadeSelecionadaDes = cidade;
    document.getElementById('desView').textContent = `${cidade.n}/${cidade.u} (${cidade.c})`;
  }

  atualizarDiagnosticoFiscal();
  const textoCopia = formatarTexto(cidade);
  navigator.clipboard.writeText(textoCopia).then(() => {
    if (elemento) {
      elemento.classList.add('copied');
      setTimeout(() => elemento.classList.remove('copied'), 900);
    }
  });
}

function copiarCaixaRota(tipo, elemento) {
  const cidade = tipo === 'origem' ? cidadeSelecionadaOri : cidadeSelecionadaDes;
  if (!cidade) return;
  const textoCopia = formatarTexto(cidade);
  navigator.clipboard.writeText(textoCopia).then(() => {
    elemento.classList.add('copied');
    setTimeout(() => elemento.classList.remove('copied'), 900);
  });
}

function copiarRotaCompleta(btn) {
  if (!cidadeSelecionadaOri || !cidadeSelecionadaDes) {
    alert("Selecione a Origem e o Destino primeiro.");
    return;
  }
  const rotaTexto = `Origem: ${cidadeSelecionadaOri.c} (${cidadeSelecionadaOri.n}/${cidadeSelecionadaOri.u}) ➔ Destino: ${cidadeSelecionadaDes.c} (${cidadeSelecionadaDes.n}/${cidadeSelecionadaDes.u})`;
  navigator.clipboard.writeText(rotaTexto).then(() => {
    const orig = btn.innerText;
    btn.innerText = "✓ Copiada!";
    setTimeout(() => btn.innerText = orig, 1200);
  });
}

function abrirGoogleMaps() {
  if (!cidadeSelecionadaOri || !cidadeSelecionadaDes) {
    alert("Selecione a Origem e o Destino primeiro para traçar o mapa.");
    return;
  }
  const o = encodeURIComponent(`${cidadeSelecionadaOri.n}, ${cidadeSelecionadaOri.u}`);
  const d = encodeURIComponent(`${cidadeSelecionadaDes.n}, ${cidadeSelecionadaDes.u}`);
  window.open(`https://www.google.com/maps/dir/?api=1&origin=${o}&destination=${d}`, '_blank');
}

function obterPrefixoOperacao() {
  return (cidadeSelecionadaOri && cidadeSelecionadaDes && cidadeSelecionadaOri.u === cidadeSelecionadaDes.u) ? "5" : "6";
}

/* INICIALIZAÇÃO BLINDADA */
try {
  const salvo = localStorage.getItem('ibge_tema') || 'dark';
  aplicarTema(salvo);
} catch(e) {}

try { carregarEstadosModulosSalvos(); } catch(e) {}
try { atualizarDescricaoCFOP('nfe'); atualizarDescricaoCFOP('cte'); } catch(e) {}
try { carregarBaseIBGE(); } catch(e) {}
carregarImpostos();

/* GERADOR DE PROMPT PARA ATRIBUIÇÃO DE PEDIDOS (CSV) */
function importarCsvAtendimento(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('rawCsvInputPrompt').value = e.target.result || "";
    gerarPromptAtribuicao();
  };
  reader.readAsText(file, 'UTF-8');
}

function dividirLinhaCsv(linha, sep) {
  const resultado = [];
  let atual = "";
  let entreAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      entreAspas = !entreAspas;
    } else if (ch === sep && !entreAspas) {
      resultado.push(atual.trim());
      atual = "";
    } else {
      atual += ch;
    }
  }
  resultado.push(atual.trim());
  return resultado;
}

function parsearRegistrosAtendimento(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (linhas.length === 0) return [];

  const primeiraLinha = linhas[0];
  let sep = ";";
  if (primeiraLinha.includes("\t")) sep = "\t";
  else if (!primeiraLinha.includes(";") && primeiraLinha.includes(",")) sep = ",";

  const colunasPrimeira = dividirLinhaCsv(primeiraLinha, sep).map(c => normalizar(c));
  const temCabecalho = colunasPrimeira.some(c =>
    c.includes("pedido") || c.includes("fornecedor") || c.includes("cnpj") || c.includes("doc fiscal")
  );

  let idxTipo = 10, idxPedido = 11, idxDoc = 12, idxCnpj = 13, idxForn = 14, idxFilial = 15;
  let inicioDados = 0;

  if (temCabecalho) {
    inicioDados = 1;
    const findCol = (nomes) => colunasPrimeira.findIndex(c => nomes.some(n => c.includes(n)));
    const cTipo = findCol(["tipo documento", "tipo doc", "modelo"]);
    const cPed = findCol(["pedido sap", "pedido"]);
    const cDoc = findCol(["nr doc fiscal", "numero da nota", "nota", "nf"]);
    const cCnpj = findCol(["cnpj fornecedor", "cnpj"]);
    const cForn = findCol(["fornecedor", "razao"]);
    const cFil = findCol(["filial", "empresa"]);

    if (cTipo >= 0) idxTipo = cTipo;
    if (cPed >= 0) idxPedido = cPed;
    if (cDoc >= 0) idxDoc = cDoc;
    if (cCnpj >= 0) idxCnpj = cCnpj;
    if (cForn >= 0) idxForn = cForn;
    if (cFil >= 0) idxFilial = cFil;
  }

  const registros = [];
  for (let i = inicioDados; i < linhas.length; i++) {
    const cols = dividirLinhaCsv(linhas[i], sep);
    if (cols.length < 4) continue;

    const tipo = (cols[idxTipo] || "").replace(/^"|"$/g, "").trim();
    const pedido = (cols[idxPedido] || "").replace(/^"|"$/g, "").trim();
    const doc = (cols[idxDoc] || "").replace(/^"|"$/g, "").trim();
    const cnpj = (cols[idxCnpj] || "").replace(/^"|"$/g, "").trim();
    const fornecedor = (cols[idxForn] || "").replace(/^"|"$/g, "").trim();
    const filial = (cols[idxFilial] || "").replace(/^"|"$/g, "").trim();

    if (!fornecedor && !doc && !pedido) continue;
    registros.push({ tipo, pedido, doc, cnpj, fornecedor, filial });
  }
  return registros;
}

function resetarRegrasPrompt() {
  const el = document.getElementById('regrasExtrasPrompt');
  if (el) {
    el.value = REGRAS_PADRAO_PROMPT;
    gerarPromptAtribuicao();
  }
}

function montarTextoLote(cabecalho, regrasTxt, linhasLote) {
  const parteRegras = regrasTxt ? `\n${regrasTxt}\n` : "\n";
  return `${cabecalho}${parteRegras}\n${linhasLote.join("\n")}`;
}

function renderizarLoteSelecionado() {
  const selectLote = document.getElementById('lotePromptSelect');
  const outputEl = document.getElementById('promptGeradoOutput');
  const resumoEl = document.getElementById('promptResumoContagem');

  if (!lotesPromptGerados.length) {
    if (outputEl) outputEl.value = "";
    if (resumoEl) resumoEl.textContent = "0 registros formatados | 0/10.000 caracteres";
    return;
  }

  const idx = selectLote
    ? Math.max(0, Math.min(lotesPromptGerados.length - 1, parseInt(selectLote.value || "0", 10)))
    : 0;
  const lote = lotesPromptGerados[idx];
  outputEl.value = lote.texto;

  const qtdChars = lote.texto.length;
  const statusLimite = qtdChars > 10000
    ? " ⚠️ acima de 10.000 (desmarque Filial)"
    : " ✅ <= 10.000 caracteres";

  resumoEl.textContent = `Lote ${idx + 1}/${lotesPromptGerados.length} (${lote.inicio}–${lote.fim} de ${lote.total} registros) | ${qtdChars.toLocaleString('pt-BR')} caracteres${statusLimite}`;
}

function gerarPromptAtribuicao() {
  const rawTexto = document.getElementById('rawCsvInputPrompt').value;
  const outputEl = document.getElementById('promptGeradoOutput');
  const resumoEl = document.getElementById('promptResumoContagem');
  const regrasEl = document.getElementById('regrasExtrasPrompt');
  const selectLote = document.getElementById('lotePromptSelect');

  const filtroTipo = document.getElementById('filtroTipoDocPrompt').value;
  const estilo = document.getElementById('estiloPromptSelect').value;
  const incluirTipo = document.getElementById('chkIncluirTipoPrompt').checked;
  const incluirFilial = document.getElementById('chkIncluirFilialPrompt').checked;
  const somenteComPedido = document.getElementById('chkSomenteComPedidoPrompt').checked;

  let lista = parsearRegistrosAtendimento(rawTexto);

  if (somenteComPedido) {
    lista = lista.filter(r => r.pedido && r.pedido !== "—" && r.pedido !== "-");
  }
  if (filtroTipo !== "todos") {
    lista = lista.filter(r => normalizar(r.tipo) === filtroTipo);
  }

  lotesPromptGerados = [];
  if (lista.length === 0) {
    if (selectLote) selectLote.innerHTML = '<option value="0">Lote: 1 único</option>';
    outputEl.value = "";
    resumoEl.textContent = "0 registros formatados | 0/10.000 caracteres";
    return;
  }

  const linhasFormatadas = lista.map(r => {
    const tipoUpper = (r.tipo || "DOC").toUpperCase();
    const pedLimpo = r.pedido || "SEM_PEDIDO";
    const extraTipo = incluirTipo ? `${tipoUpper} ` : "";
    const extraFilial = (incluirFilial && r.filial && r.filial !== "—") ? ` | ${r.filial}` : "";

    if (estilo === "linha_unica") {
      return `${extraTipo}Nota ${r.doc} | ${r.cnpj} (${r.fornecedor})${extraFilial} = Pedido ${pedLimpo}`;
    }
    if (estilo === "original") {
      const prefixoTipo = incluirTipo ? `(${tipoUpper}) ` : "";
      const sufixoFilial = (incluirFilial && r.filial && r.filial !== "—") ? `, filial ${r.filial}` : "";
      return `Fornecedor ${r.fornecedor}, CNPJ ${r.cnpj}, numero da nota ${r.doc}${prefixoTipo}${sufixoFilial}, atribua o pedido ${pedLimpo}.`;
    }
    return `${extraTipo}Nota ${r.doc} | CNPJ ${r.cnpj}${extraFilial} -> Pedido ${pedLimpo}`;
  });

  const cabecalho = "Localize cada nota/CT-e pelo número, CNPJ e tipo/filial e atribua o Pedido SAP:";
  const regrasTxt = regrasEl && regrasEl.value.trim() ? regrasEl.value.trim() : "";
  const LIMITE_CHARS = 10000;

  let atualLinhas = [];
  let inicioIdx = 0;

  for (let i = 0; i < linhasFormatadas.length; i++) {
    const candidato = [...atualLinhas, linhasFormatadas[i]];
    const textoCandidato = montarTextoLote(cabecalho, regrasTxt, candidato);

    if (textoCandidato.length > LIMITE_CHARS && atualLinhas.length > 0) {
      lotesPromptGerados.push({
        inicio: inicioIdx + 1,
        fim: i,
        total: linhasFormatadas.length,
        texto: montarTextoLote(cabecalho, regrasTxt, atualLinhas)
      });
      atualLinhas = [linhasFormatadas[i]];
      inicioIdx = i;
    } else {
      atualLinhas = candidato;
    }
  }

  if (atualLinhas.length > 0) {
    lotesPromptGerados.push({
      inicio: inicioIdx + 1,
      fim: linhasFormatadas.length,
      total: linhasFormatadas.length,
      texto: montarTextoLote(cabecalho, regrasTxt, atualLinhas)
    });
  }

  if (selectLote) {
    selectLote.innerHTML = lotesPromptGerados
      .map((l, idx) => `<option value="${idx}">Lote ${idx + 1}/${lotesPromptGerados.length} (${l.inicio}–${l.fim})</option>`)
      .join("");
    selectLote.value = "0";
  }

  renderizarLoteSelecionado();
}

function copiarPromptAtribuicao(btn) {
  const out = document.getElementById('promptGeradoOutput');
  if (!out || !out.value.trim()) {
    alert("Importe ou cole os dados do relatório CSV primeiro.");
    return;
  }
  navigator.clipboard.writeText(out.value).then(() => {
    const orig = btn.innerText;
    btn.innerText = "✓ Prompt Copiado!";
    setTimeout(() => { btn.innerText = orig; }, 1100);
  });
}

function baixarPromptTxt() {
  const out = document.getElementById('promptGeradoOutput');
  if (!out || !out.value.trim()) {
    alert("Não há prompt gerado para baixar.");
    return;
  }
  const blob = new Blob([out.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "prompt-atribuicao-pedidos.txt";
  a.click();
  URL.revokeObjectURL(url);
}

function limparPromptAtendimento() {
  document.getElementById('rawCsvInputPrompt').value = "";
  document.getElementById('inputCsvAtendimento').value = "";
  document.getElementById('promptGeradoOutput').value = "";
  const selectLote = document.getElementById('lotePromptSelect');
  if (selectLote) selectLote.innerHTML = '<option value="0">Lote: 1 único</option>';
  lotesPromptGerados = [];
  document.getElementById('promptResumoContagem').textContent = "0 registros formatados";
}

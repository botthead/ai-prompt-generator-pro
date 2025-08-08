/*
 eBook Co-Pilot • SPA (Vanilla JS, ES Modules)
 IA como consultora, não como escritora.
*/

// ==========================
// Constants & Environment
// ==========================

/**
 * URL do proxy CORS para chamadas SerpApi. Mantenha vazio por padrão.
 * Configure com a URL do seu servidor proxy (ex.: https://seu-dominio.com/serpapi)
 */
export const SERPAPI_PROXY_URL = '';

/** LocalStorage keys */
const LS_KEYS = Object.freeze({
  DISCLAIMER_ACCEPTED: 'ebook_copilot_disclaimer_accepted',
  FORM_DATA: 'ebook_copilot_form_data',
  API_KEY: 'ebook_copilot_gemini_api_key',
});

// ==========================
// Configuração Central
// ==========================

/**
 * Objeto imutável com a estrutura do planejador.
 * Define fases, perguntas e ações de IA.
 */
export const plannerConfig = Object.freeze({
  appTitle: 'eBook Co-Pilot',
  phases: [
    {
      id: 'idea_validation',
      title: 'Validação da Ideia',
      icon: 'lightbulb',
      questions: [
        {
          id: 'idea_summary',
          type: 'textarea',
          label: 'Resumo da Ideia',
          placeholder: 'Descreva a ideia central do seu eBook em 3-5 frases',
          required: true,
          aiActions: [
            { id: 'clarifyIdea', label: 'Esclarecer Ideia', promptKey: 'clarifyIdea' },
            { id: 'marketAngle', label: 'Explorar Ângulos de Mercado', promptKey: 'marketAngles' },
          ],
        },
        {
          id: 'target_audience',
          type: 'textarea',
          label: 'Audiência Alvo',
          placeholder: 'Quem são os leitores ideais? Quais dores e objetivos têm?',
          required: true,
          aiActions: [
            { id: 'persona', label: 'Gerar Personas', promptKey: 'audiencePersonas' },
          ],
        },
        {
          id: 'problem_statement',
          type: 'textarea',
          label: 'Problema Principal',
          placeholder: 'Qual problema específico seu eBook resolve? Como os leitores descrevem isso?',
          required: true,
          aiActions: [
            { id: 'rephraseProblem', label: 'Reformular Problema', promptKey: 'rephraseProblem' },
          ],
        },
      ],
    },
    {
      id: 'market_research',
      title: 'Pesquisa de Mercado',
      icon: 'travel_explore',
      questions: [
        {
          id: 'keywords',
          type: 'text',
          label: 'Palavras-chave',
          placeholder: 'Ex.: produtividade no trabalho remoto, organização pessoal',
          required: false,
          aiActions: [
            { id: 'keywordsSuggest', label: 'Sugerir Palavras-chave', promptKey: 'keywordSuggestions' },
          ],
        },
        {
          id: 'trends_insights',
          type: 'textarea',
          label: 'Tendências (Google Trends/Notícias)',
          placeholder: 'Resumo das tendências relacionadas ao tema',
          required: false,
          aiActions: [
            { id: 'fetchTrends', label: 'Buscar Tendências', promptKey: 'trendsSummary' },
          ],
        },
        {
          id: 'competitors',
          type: 'textarea',
          label: 'Concorrentes (Amazon/Blogs/Cursos)',
          placeholder: 'Quem já cobre este tema? Quais lacunas você pode explorar?',
          required: false,
          aiActions: [
            { id: 'competitorScan', label: 'Mapear Concorrentes', promptKey: 'competitorOverview' },
          ],
        },
      ],
    },
    {
      id: 'outline_strategy',
      title: 'Estrutura e Estratégia',
      icon: 'view_list',
      questions: [
        {
          id: 'unique_value',
          type: 'textarea',
          label: 'Proposta de Valor Única (UVP)',
          placeholder: 'Por que seu eBook é diferente e melhor?',
          required: true,
          aiActions: [
            { id: 'refineUVP', label: 'Refinar UVP', promptKey: 'refineUVP' },
          ],
        },
        {
          id: 'book_outline',
          type: 'textarea',
          label: 'Estrutura do eBook (Sumário/Outline)',
          placeholder: 'Liste capítulos e tópicos principais',
          required: true,
          aiActions: [
            { id: 'outlineDraft', label: 'Rascunhar Sumário', promptKey: 'outlineDraft' },
            { id: 'outlineImprove', label: 'Melhorar Sumário', promptKey: 'outlineImprove' },
          ],
        },
        {
          id: 'writing_plan',
          type: 'textarea',
          label: 'Plano de Escrita',
          placeholder: 'Cronograma, metas semanais e recursos necessários',
          required: false,
          aiActions: [
            { id: 'planSchedule', label: 'Sugerir Cronograma', promptKey: 'schedulePlan' },
          ],
        },
      ],
    },
    {
      id: 'launch_plan',
      title: 'Plano de Lançamento',
      icon: 'rocket_launch',
      questions: [
        {
          id: 'pricing_strategy',
          type: 'text',
          label: 'Estratégia de Preço',
          placeholder: 'Preço inicial, descontos de lançamento, etc.',
          required: false,
          aiActions: [
            { id: 'priceAssist', label: 'Ajustar Preço', promptKey: 'pricingAssist' },
          ],
        },
        {
          id: 'distribution_channels',
          type: 'textarea',
          label: 'Canais de Distribuição',
          placeholder: 'Amazon KDP, Gumroad, site próprio, etc.',
          required: false,
          aiActions: [
            { id: 'channelIdeas', label: 'Sugerir Canais', promptKey: 'distributionIdeas' },
          ],
        },
        {
          id: 'marketing_tactics',
          type: 'textarea',
          label: 'Táticas de Marketing',
          placeholder: 'Email marketing, redes sociais, parcerias, eventos',
          required: false,
          aiActions: [
            { id: 'campaignIdeas', label: 'Ideias de Campanha', promptKey: 'campaignIdeas' },
          ],
        },
      ],
    },
  ],
});

// ==========================
// Estado e Persistência
// ==========================

/** Estado principal: respostas do formulário por id */
export let collectedFormData = {};

let autoSaveHandle = null;
let autoSaveDirtySince = 0;

/** Atualiza indicador visual de autosave */
function setAutosaveStatus(state, message) {
  const el = document.getElementById('autosaveStatus');
  if (!el) return;
  el.classList.remove('saving', 'saved', 'error');
  if (state) el.classList.add(state);
  el.textContent = message || `Auto-save: ${state || 'inativo'}`;
}

/** Salva o estado no localStorage */
export function saveState() {
  try {
    localStorage.setItem(LS_KEYS.FORM_DATA, JSON.stringify(collectedFormData));
    setAutosaveStatus('saved', 'Auto-save: salvo');
  } catch (err) {
    console.error('Erro ao salvar estado', err);
    setAutosaveStatus('error', 'Erro ao salvar');
  }
}

/** Carrega o estado do localStorage */
export function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEYS.FORM_DATA);
    if (raw) {
      collectedFormData = JSON.parse(raw) || {};
    }
  } catch (err) {
    console.error('Erro ao carregar estado', err);
  }
}

/** Enfileira auto-save 5s após alterações */
function scheduleAutoSave() {
  setAutosaveStatus('saving', 'Auto-save: aguardando');
  autoSaveDirtySince = Date.now();
  if (autoSaveHandle) clearTimeout(autoSaveHandle);
  autoSaveHandle = setTimeout(() => {
    // Apenas salva se não houver novas alterações nos últimos 5s
    if (Date.now() - autoSaveDirtySince >= 5000) {
      saveState();
    }
  }, 5000);
}

/** Popula campos do formulário com dados carregados */
function populateFormWithData() {
  for (const [fieldId, value] of Object.entries(collectedFormData)) {
    const field = document.getElementById(fieldId);
    if (field) field.value = value;
  }
}

/** Coleta dados de todos os campos renderizados */
function collectStepData() {
  const allInputs = document.querySelectorAll('[data-question-id]');
  allInputs.forEach((input) => {
    collectedFormData[input.id] = input.value;
  });
}

// ==========================
// Renderização Dinâmica
// ==========================

/** Cria elemento com atributos e classes */
function el(tag, opts = {}) {
  const element = document.createElement(tag);
  if (opts.class) element.className = opts.class;
  if (opts.attrs) Object.entries(opts.attrs).forEach(([k, v]) => element.setAttribute(k, v));
  if (opts.html) element.innerHTML = opts.html;
  if (opts.text) element.textContent = opts.text;
  return element;
}

/** Renderiza toda a UI baseada no plannerConfig */
export async function renderPlanner() {
  const tabsUl = document.getElementById('plannerTabs');
  const tabContent = document.getElementById('plannerTabContent');
  tabsUl.innerHTML = '';
  tabContent.innerHTML = '';

  plannerConfig.phases.forEach((phase, idx) => {
    const tabId = `tab_${phase.id}`;
    const paneId = `pane_${phase.id}`;

    const li = el('li', { class: 'nav-item', attrs: { role: 'presentation' } });
    const btn = el('button', {
      class: `nav-link ${idx === 0 ? 'active' : ''}`,
      attrs: {
        id: tabId,
        'data-bs-toggle': 'tab',
        'data-bs-target': `#${paneId}`,
        type: 'button',
        role: 'tab',
        'aria-controls': paneId,
        'aria-selected': idx === 0 ? 'true' : 'false',
      },
      html: `<span class="material-symbols-outlined me-1">${phase.icon}</span>${phase.title}`,
    });
    li.appendChild(btn);
    tabsUl.appendChild(li);

    const pane = el('div', {
      class: `tab-pane fade ${idx === 0 ? 'show active' : ''}`,
      attrs: { id: paneId, role: 'tabpanel', 'aria-labelledby': tabId },
    });

    // Questions form
    phase.questions.forEach((q) => {
      const formGroup = el('div', { class: 'mb-3' });
      const label = el('label', { class: 'form-label fw-semibold', attrs: { for: q.id }, text: q.label });
      formGroup.appendChild(label);

      let field;
      const commonAttrs = { id: q.id, 'data-question-id': q.id, placeholder: q.placeholder || '' };
      if (q.type === 'textarea') {
        field = el('textarea', { class: 'form-control', attrs: { ...commonAttrs, rows: '6', required: q.required ? 'true' : undefined } });
      } else {
        field = el('input', { class: 'form-control', attrs: { ...commonAttrs, type: q.type || 'text', required: q.required ? 'true' : undefined } });
      }
      formGroup.appendChild(field);

      // AI actions toolbar (if any)
      if (Array.isArray(q.aiActions) && q.aiActions.length > 0) {
        const actionsWrap = el('div', { class: 'mt-2 d-flex flex-wrap gap-2' });
        q.aiActions.forEach((action) => {
          const btn = el('button', {
            class: 'btn btn-sm btn-outline-primary d-flex align-items-center gap-1',
            attrs: { type: 'button', 'data-ai-action-id': action.id, 'data-target-field-id': q.id, 'data-prompt-key': action.promptKey },
            html: `<span class="material-symbols-outlined">magic_exchange</span>${action.label}`,
          });
          actionsWrap.appendChild(btn);
        });
        formGroup.appendChild(actionsWrap);
      }

      pane.appendChild(formGroup);
    });

    // Navigation buttons
    const navRow = el('div', { class: 'd-flex justify-content-between align-items-center pt-2' });
    const prevBtn = el('button', { class: 'btn btn-outline-secondary', attrs: { type: 'button', 'data-nav': 'prev', 'data-phase-index': String(idx) }, html: '<span class="material-symbols-outlined align-middle me-1">arrow_back</span>Anterior' });
    const nextBtn = el('button', { class: 'btn btn-primary', attrs: { type: 'button', 'data-nav': 'next', 'data-phase-index': String(idx) }, html: 'Próximo<span class="material-symbols-outlined align-middle ms-1">arrow_forward</span>' });
    if (idx === 0) prevBtn.disabled = true;
    if (idx === plannerConfig.phases.length - 1) nextBtn.textContent = 'Concluir';
    navRow.appendChild(prevBtn);
    navRow.appendChild(nextBtn);
    pane.appendChild(navRow);

    tabContent.appendChild(pane);
  });

  // Wire events for dynamic content
  setupDynamicEventListeners();

  // Populate data if any
  populateFormWithData();
}

function setupDynamicEventListeners() {
  // Form inputs
  document.querySelectorAll('[data-question-id]').forEach((input) => {
    input.addEventListener('input', () => {
      collectedFormData[input.id] = input.value;
      scheduleAutoSave();
    });
  });

  // AI action buttons (use menu)
  document.querySelectorAll('[data-ai-action-id]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      showAiToolkit(ev.currentTarget);
    });
  });

  // Phase navigation
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigatePhase(btn.getAttribute('data-nav'), Number(btn.getAttribute('data-phase-index')));
    });
  });
}

function navigatePhase(direction, currentIdx) {
  const nextIdx = direction === 'next' ? currentIdx + 1 : currentIdx - 1;
  if (nextIdx < 0 || nextIdx >= plannerConfig.phases.length) return;
  const nextPaneId = `pane_${plannerConfig.phases[nextIdx].id}`;
  const nextTabEl = document.querySelector(`[data-bs-target="#pane_${plannerConfig.phases[nextIdx].id}"]`);
  if (nextTabEl) new bootstrap.Tab(nextTabEl).show();
  const nextPane = document.getElementById(nextPaneId);
  if (nextPane) nextPane.scrollIntoView({ behavior: 'smooth' });
}

// ==========================
// AI SDK e Prompts
// ==========================

let geminiModel = null;
let lastAiContext = { promptKey: null, fieldId: null, basePrompt: '', fullContext: null };

/** Inicializa SDKs de IA (Gemini) */
export async function initializeAI() {
  try {
    const apiKey = localStorage.getItem(LS_KEYS.API_KEY) || '';
    if (!apiKey) {
      console.warn('Gemini API key não definida');
      return;
    }
    // Carrega SDK ESM dinamicamente
    const { GoogleGenerativeAI } = await import('https://esm.run/@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    geminiModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  } catch (err) {
    console.error('Falha ao inicializar Gemini SDK', err);
  }
}

/** Constrói um contexto completo para prompts com base no estado atual */
function buildFullContext_Structured() {
  return {
    meta: { app: 'eBook Co-Pilot', timestamp: new Date().toISOString() },
    data: { ...collectedFormData },
  };
}

/** Builders de prompt por ação */
const promptBuilders = {
  clarifyIdea: (ctx) => `Atue como consultor de estratégia editorial. Ajude a esclarecer a ideia de um eBook.
Contexto (JSON):\n${JSON.stringify(ctx, null, 2)}\n\nResuma a ideia em 3 opções de posicionamento distintas. Liste prós e contras de cada.`,
  marketAngles: (ctx) => `Você é analista de mercado. Gere 5 ângulos promissores para o tema do eBook.
Contexto: ${JSON.stringify(ctx)}\n\nTraga evidências qualitativas e hipóteses testáveis.`,
  audiencePersonas: (ctx) => `Defina 2-3 personas de leitor. Para cada, inclua: nome fictício, dores, objetivos, canais preferidos.
Contexto: ${JSON.stringify(ctx)}`,
  rephraseProblem: (ctx) => `Reformule o problema central do eBook em linguagem do leitor, com 3 variações.
Contexto: ${JSON.stringify(ctx)}`,
  keywordSuggestions: (ctx) => `Sugira 15 palavras-chave (curtas e longas) relevantes.
Devolva como lista em Markdown. Contexto: ${JSON.stringify(ctx)}`,
  trendsSummary: (ctx) => `Resuma tendências atuais relacionadas ao tema com base no contexto do plano. Se houver dados de tendências (ctx.serpData.trends), sintetize-os e traga implicações para posicionamento.
Contexto: ${JSON.stringify(ctx)}`,
  competitorOverview: (ctx) => `Mapeie concorrentes e lacunas de mercado para o eBook. Estruture por tipo (livros, blogs, cursos). Se houver dados de concorrentes (ctx.serpData.competitors), considere-os.
Contexto: ${JSON.stringify(ctx)}`,
  refineUVP: (ctx) => `Aprimore a proposta de valor única (UVP) com 3 alternativas curtas e objetivas.
Contexto: ${JSON.stringify(ctx)}`,
  outlineDraft: (ctx) => `Crie um sumário inicial de eBook com 8-12 capítulos, incluindo tópicos por capítulo, sem escrever conteúdo.
Contexto: ${JSON.stringify(ctx)}`,
  outlineImprove: (ctx) => `Melhore o sumário atual: reorganize, identifique lacunas, proponha ajustes.
Contexto: ${JSON.stringify(ctx)}`,
  schedulePlan: (ctx) => `Sugira um cronograma de escrita de 6-8 semanas com metas claras.
Contexto: ${JSON.stringify(ctx)}`,
  pricingAssist: (ctx) => `Sugira uma faixa de preço e estratégia de promoções para lançamento do eBook.
Contexto: ${JSON.stringify(ctx)}`,
  distributionIdeas: (ctx) => `Liste canais de distribuição e prós/contras de cada para este eBook.
Contexto: ${JSON.stringify(ctx)}`,
  campaignIdeas: (ctx) => `Gere ideias de campanhas de marketing (email, social, parcerias) com CTA claros.
Contexto: ${JSON.stringify(ctx)}`,
};

/** Chama o modelo Gemini com um prompt de texto */
async function getAIGeneratedSuggestions(promptText) {
  if (!geminiModel) throw new Error('Modelo Gemini não inicializado. Informe sua API key.');
  const result = await geminiModel.generateContent(promptText);
  const response = result.response;
  return response.text();
}

// ==========================
// SerpApi via Proxy
// ==========================

/** Chamada genérica ao proxy da SerpApi */
export async function callSerpApi(params) {
  if (!SERPAPI_PROXY_URL) {
    throw new Error('SERPAPI_PROXY_URL não configurada. Defina a URL do seu proxy CORS.');
  }
  try {
    const url = new URL(SERPAPI_PROXY_URL);
    Object.entries(params || {}).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { headers: { 'Accept': 'application/json' } });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro SerpApi (${res.status}): ${text}`);
    }
    return await res.json();
  } catch (err) {
    console.error('Erro na chamada SerpApi', err);
    throw err;
  }
}

export async function getGoogleTrendsData(query) {
  return callSerpApi({ engine: 'google_trends', q: query });
}

export async function getAmazonCompetitorData(query) {
  return callSerpApi({ engine: 'amazon', amazon_domain: 'amazon.com', type: 'search', keywords: query });
}

// ==========================
// AI Toolkit UI
// ==========================

let aiToolkitMenuEl;
let aiResultMarkdown = '';

function ensureAiToolkitEl() {
  aiToolkitMenuEl = aiToolkitMenuEl || document.getElementById('aiToolkitMenu');
  return aiToolkitMenuEl;
}

/** Exibe menu de ações de IA ao lado do botão acionador */
export function showAiToolkit(triggerElement) {
  const menu = ensureAiToolkitEl();
  const promptKey = triggerElement.getAttribute('data-prompt-key');
  const actionId = triggerElement.getAttribute('data-ai-action-id');
  const fieldId = triggerElement.getAttribute('data-target-field-id');

  lastAiContext = { promptKey, fieldId, basePrompt: '', fullContext: buildFullContext_Structured() };

  menu.innerHTML = '';
  const list = el('div', { class: 'list-group list-group-flush' });
  const actions = [
    { id: 'run', label: 'Executar Ação', icon: 'play_arrow' },
    { id: 'copyPrompt', label: 'Copiar Prompt', icon: 'content_copy' },
  ];
  actions.forEach((a) => {
    const item = el('button', { class: 'list-group-item list-group-item-action d-flex align-items-center gap-2', attrs: { type: 'button', 'data-menu-action': a.id } });
    item.innerHTML = `<span class="material-symbols-outlined">${a.icon}</span>${a.label}`;
    list.appendChild(item);
  });
  menu.appendChild(list);

  // Position
  const rect = triggerElement.getBoundingClientRect();
  const top = rect.bottom + window.scrollY + 8;
  const left = rect.left + window.scrollX;
  menu.style.top = `${top}px`;
  menu.style.left = `${left}px`;
  menu.style.display = 'block';

  // Outside click to hide
  const hide = (ev) => {
    if (!menu.contains(ev.target) && ev.target !== triggerElement) {
      menu.style.display = 'none';
      document.removeEventListener('click', hide, true);
    }
  };
  setTimeout(() => document.addEventListener('click', hide, true), 0);

  // Menu actions
  menu.querySelectorAll('[data-menu-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (btn.getAttribute('data-menu-action') === 'run') {
        await handleAiAction(actionId, fieldId);
      } else if (btn.getAttribute('data-menu-action') === 'copyPrompt') {
        const prompt = promptBuilders[promptKey] ? promptBuilders[promptKey](lastAiContext.fullContext) : '';
        await navigator.clipboard.writeText(prompt);
        Swal.fire({ icon: 'success', title: 'Prompt copiado', timer: 1200, showConfirmButton: false });
      }
      menu.style.display = 'none';
    });
  });
}

/** Fluxo de execução de ação de IA */
export async function handleAiAction(actionId, targetFieldId) {
  const promptKey = lastAiContext.promptKey;
  if (!promptKey || !promptBuilders[promptKey]) {
    Swal.fire({ icon: 'error', title: 'Ação indisponível', text: 'Prompt não encontrado.' });
    return;
  }

  // Build context and optionally enrich with SerpApi data
  const fullCtx = buildFullContext_Structured();
  fullCtx.serpData = fullCtx.serpData || {};

  try {
    // Optional enrichment depending on promptKey
    if (promptKey === 'trendsSummary') {
      const query = (collectedFormData.keywords || collectedFormData.idea_summary || '').toString().slice(0, 120);
      if (query && SERPAPI_PROXY_URL) {
        try {
          fullCtx.serpData.trends = await getGoogleTrendsData(query);
        } catch (e) {
          console.warn('Falha ao obter tendências via proxy SerpApi:', e);
        }
      }
    } else if (promptKey === 'competitorOverview') {
      const query = (collectedFormData.keywords || collectedFormData.idea_summary || '').toString().slice(0, 120);
      if (query && SERPAPI_PROXY_URL) {
        try {
          fullCtx.serpData.competitors = await getAmazonCompetitorData(query);
        } catch (e) {
          console.warn('Falha ao obter concorrentes via proxy SerpApi:', e);
        }
      }
    }
  } catch {}

  const prompt = promptBuilders[promptKey](fullCtx);
  lastAiContext = { ...lastAiContext, basePrompt: prompt, fullContext: fullCtx };

  try {
    showLoading(true);
    const text = await getAIGeneratedSuggestions(prompt);
    const html = DOMPurify.sanitize(marked.parse(text));
    aiResultMarkdown = text;

    const modalEl = document.getElementById('aiAssistanceModal');
    modalEl.querySelector('#aiResult').innerHTML = html;

    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();

    wireAiModalButtons(targetFieldId);
  } catch (err) {
    console.error(err);
    Swal.fire({ icon: 'error', title: 'Falha na geração', text: String(err.message || err) });
  } finally {
    showLoading(false);
  }
}

function wireAiModalButtons(targetFieldId) {
  const modalEl = document.getElementById('aiAssistanceModal');
  const btnRetry = modalEl.querySelector('#btnAiRetry');
  const btnShorter = modalEl.querySelector('#btnAiShorter');
  const btnLonger = modalEl.querySelector('#btnAiLonger');
  const btnApply = modalEl.querySelector('#btnApplySuggestion');

  const rerun = async (modifier) => {
    const prompt = `${lastAiContext.basePrompt}\n\n${modifier}`;
    try {
      showLoading(true);
      const text = await getAIGeneratedSuggestions(prompt);
      aiResultMarkdown = text;
      const html = DOMPurify.sanitize(marked.parse(text));
      modalEl.querySelector('#aiResult').innerHTML = html;
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha ao refinar', text: String(err.message || err) });
    } finally {
      showLoading(false);
    }
  };

  btnRetry.onclick = () => rerun('Refaça com outra abordagem.');
  btnShorter.onclick = () => rerun('Refaça, mas mais curto e objetivo.');
  btnLonger.onclick = () => rerun('Refaça, porém mais detalhado, com tópicos.');

  btnApply.onclick = () => {
    const field = document.getElementById(targetFieldId);
    if (field) {
      // Inserir como texto sem marcação
      field.value = aiResultMarkdown;
      collectedFormData[targetFieldId] = field.value;
      scheduleAutoSave();
      Swal.fire({ icon: 'success', title: 'Aplicado ao campo', timer: 1200, showConfirmButton: false });
    }
    const modal = bootstrap.Modal.getInstance(modalEl);
    modal?.hide();
  };
}

// ==========================
// UI Wiring / App Lifecycle
// ==========================

function showLoading(visible) {
  const overlay = document.getElementById('loadingOverlay');
  overlay.classList.toggle('d-none', !visible);
}

function showAppContainer(show) {
  document.getElementById('landingPage').style.display = show ? 'none' : '';
  document.getElementById('appContainer').style.display = show ? '' : 'none';
}

function startApplication() {
  showAppContainer(true);
  loadState();
  renderPlanner();
  initializeAI();
}

function handleDisclaimerFlow() {
  const accepted = localStorage.getItem(LS_KEYS.DISCLAIMER_ACCEPTED) === 'true';
  if (accepted) {
    startApplication();
  } else {
    showAppContainer(false);
  }
}

function wireHeaderButtons() {
  const btnImport = document.getElementById('btnImport');
  const importInput = document.getElementById('importFileInput');
  const btnExportJSON = document.getElementById('btnExportJSON');
  const btnExportMarkdown = document.getElementById('btnExportMarkdown');
  const btnManualSave = document.getElementById('btnManualSave');
  const btnClearPlan = document.getElementById('btnClearPlan');
  const btnAcceptDisclaimer = document.getElementById('btnAcceptDisclaimer');
  const btnStartNow = document.getElementById('btnStartNow');
  const geminiApiKeyInput = document.getElementById('geminiApiKeyInput');
  const btnSaveApiKey = document.getElementById('btnSaveApiKey');

  // Import
  btnImport.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    if (!importInput.files || importInput.files.length === 0) return;
    try {
      const file = importInput.files[0];
      const text = await file.text();
      const data = JSON.parse(text);
      if (typeof data !== 'object' || data === null) throw new Error('JSON inválido');
      collectedFormData = data;
      saveState();
      await renderPlanner();
      Swal.fire({ icon: 'success', title: 'Plano importado' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha ao importar', text: String(err.message || err) });
    } finally {
      importInput.value = '';
    }
  });

  // Export JSON
  btnExportJSON.addEventListener('click', () => {
    try {
      collectStepData();
      const blob = new Blob([JSON.stringify(collectedFormData, null, 2)], { type: 'application/json;charset=utf-8' });
      saveAs(blob, 'ebook-copilot-plan.json');
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha ao exportar', text: String(err.message || err) });
    }
  });

  // Export Markdown
  btnExportMarkdown.addEventListener('click', () => {
    try {
      collectStepData();
      const md = buildMarkdownFromPlan(collectedFormData);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      saveAs(blob, 'ebook-copilot-plan.md');
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha ao exportar', text: String(err.message || err) });
    }
  });

  // Manual save
  btnManualSave.addEventListener('click', () => {
    collectStepData();
    saveState();
  });

  // Clear plan
  btnClearPlan.addEventListener('click', async () => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Limpar plano atual?',
      text: 'Esta ação removerá todas as respostas salvas no navegador.',
      showCancelButton: true,
      confirmButtonText: 'Sim, limpar',
      cancelButtonText: 'Cancelar',
    });
    if (res.isConfirmed) {
      collectedFormData = {};
      saveState();
      await renderPlanner();
      Swal.fire({ icon: 'success', title: 'Plano limpo' });
    }
  });

  // Disclaimer & Start
  btnAcceptDisclaimer?.addEventListener('click', () => {
    localStorage.setItem(LS_KEYS.DISCLAIMER_ACCEPTED, 'true');
    const modalEl = document.getElementById('disclaimerModal');
    bootstrap.Modal.getInstance(modalEl)?.hide();
    startApplication();
  });
  btnStartNow?.addEventListener('click', () => {
    const accepted = localStorage.getItem(LS_KEYS.DISCLAIMER_ACCEPTED) === 'true';
    if (accepted) startApplication();
    else new bootstrap.Modal(document.getElementById('disclaimerModal')).show();
  });

  // API key save/load
  try {
    const savedKey = localStorage.getItem(LS_KEYS.API_KEY) || '';
    if (savedKey) geminiApiKeyInput.value = savedKey;
  } catch {}
  btnSaveApiKey.addEventListener('click', async () => {
    try {
      localStorage.setItem(LS_KEYS.API_KEY, geminiApiKeyInput.value || '');
      await initializeAI();
      Swal.fire({ icon: 'success', title: 'API key salva', timer: 1200, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha ao salvar key', text: String(err.message || err) });
    }
  });
}

function buildMarkdownFromPlan(data) {
  const td = new TurndownService();
  // Construir Markdown manualmente com seções por fase
  const parts = [`# Plano Estratégico do eBook`];
  plannerConfig.phases.forEach((phase) => {
    parts.push(`\n## ${phase.title}`);
    phase.questions.forEach((q) => {
      const val = data[q.id] || '';
      parts.push(`\n### ${q.label}`);
      if (val.trim().length === 0) {
        parts.push('\n_(sem conteúdo)_');
      } else {
        // Se for provável markdown, manter; caso contrário, converter de HTML se necessário
        parts.push(`\n${val}`);
      }
    });
  });
  return parts.join('\n');
}

// ==========================
// Bootstrap App
// ==========================

document.addEventListener('DOMContentLoaded', () => {
  wireHeaderButtons();
  handleDisclaimerFlow();
});
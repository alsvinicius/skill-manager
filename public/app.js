const $ = (selector) => document.querySelector(selector);
const prefs = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

let state = null;
let filter = 'all';
let busy = false;

/** Tiny DOM builder. Text is always set as text, never parsed as HTML. */
function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

const plain = (label, onclick, extra = {}) => h('button', { type: 'button', ...extra, onclick }, label);

const key = (label, onclick, extra = {}) =>
  h('button', { type: 'button', ...extra, class: `botao ${extra.class ?? 'pequeno'}`, onclick }, label);

async function request(url, options) {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) throw new Error(body.error);
  return body;
}

const call = (action, data = {}) =>
  request('/api/action', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-skill-manager': '1' },
    body: JSON.stringify({ action, ...data }),
  });

function notify(message, kind = 'good') {
  const status = $('#status');
  status.textContent = message;
  status.className = kind;
  if ($('#dialog').open) $('#dialog-error').textContent = kind === 'bad' ? message : '';
}

const THEME_KEY = 'skill-manager-theme';
function applyTheme(choice) {
  const valid = ['light', 'dark', 'auto'].includes(choice) ? choice : 'auto';
  if (valid === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = valid;
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === valid));
  }
  try { localStorage.setItem(THEME_KEY, valid); } catch { /* armazenamento indisponível: vale só nesta página */ }
}
for (const button of document.querySelectorAll('[data-theme-choice]')) {
  button.addEventListener('click', () => applyTheme(button.dataset.themeChoice));
}
let savedTheme = 'auto';
try { savedTheme = localStorage.getItem(THEME_KEY) ?? 'auto'; } catch { /* ignora */ }
applyTheme(savedTheme);

/** Run one action at a time, then re-read the disk state. */
async function run(action, data, message) {
  if (busy) return null;
  busy = true;
  const focused = document.activeElement?.dataset?.key;
  try {
    const result = await call(action, data);
    await refresh();
    if (message) notify(typeof message === 'function' ? message(result) : message);
    return result;
  } catch (error) {
    await refresh().catch(() => {});
    notify(error.message, 'bad');
    return null;
  } finally {
    busy = false;
    if (focused) document.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus();
  }
}

async function refresh() {
  state = await request('/api/state');
  render();
}

const agentName = (id) => state.agents.find((a) => a.id === id)?.name ?? id;
const linkable = () => state.agents.filter((a) => a.detected && !a.golden && !a.mirrorOf);
const goldenAgent = () => state.agents.find((a) => a.golden);
const dirLabel = (id) => state.agents.find((a) => a.id === id).dir.replace(state.home, '~');
const shortDir = (id) => dirLabel(id).replace(/^~\//, '').replace(/\/skills$/, '');
const readsGolden = (agent) => agent.reads.includes(goldenAgent().id);
const readersOf = (id) => linkable().filter((a) => a.reads.includes(id)).map((a) => a.name);

function visibleAgents() {
  const chosen = prefs.get('visibleAgents', null);
  if (chosen) return linkable().filter((a) => chosen.includes(a.id));
  return linkable().filter((a) => a.id === 'claude' || state.skills.some((s) => s.links[a.id]));
}

const hasIssue = (s) =>
  s.enabled && (s.kind === 'orphan' || s.kind === 'broken' || Object.values(s.links).some((l) => !['linked', 'source'].includes(l.state)));

const STATES = {
  linked: ['●', 'com link'],
  absent: ['○', 'sem link'],
  copy: ['≠', 'cópia'],
  foreign: ['↗', 'link para outro lugar'],
  broken: ['✕', 'link quebrado'],
  local: ['■', 'só aqui'],
  source: ['◆', 'conteúdo real'],
  native: ['◇', 'lê direto'],
};

const describeState = (link) =>
  link.state === 'copy' ? (link.identical ? 'cópia idêntica' : 'cópia diferente') : STATES[link.state][1];

/** Own entry plus what the agent loads from elsewhere, in words. */
function describeView(skill, agent) {
  const current = skill.links[agent.id];
  const view = skill.seen[agent.id];
  if (!view) return { glyph: STATES[current?.state ?? 'absent'][0], text: describeState(current ?? { state: 'absent' }) };
  const via = `lê direto de ${dirLabel(view.from)}${view.differs ? ' (versão diferente da golden)' : ''}`;
  if (!current) return { glyph: STATES.native[0], text: via };
  return { glyph: STATES[current.state][0], text: `${describeState(current)}; também ${via}` };
}

async function toggleLink(skill, agent) {
  const current = skill.links[agent.id] ?? { state: 'absent' };
  const data = { name: skill.name, agent: agent.id };
  if (skill.kind === 'orphan') {
    if (current.state === 'broken') return run('unlink', data, `Link quebrado removido de ${agent.name}.`);
    if (current.state !== 'absent') return run('adopt', data, `${skill.name} agora está na golden source.`);
    return notify('Traga a skill para a golden source antes de criar links.', 'bad');
  }
  if (current.state === 'source') return notify(`O conteúdo real de ${skill.name} está em ${agent.name}.`);
  const view = skill.seen[agent.id];
  if (current.state === 'linked') {
    return run('unlink', data, view ? `Link removido; ${agent.name} continua vendo a skill em ${dirLabel(view.from)}.` : `Link removido de ${agent.name}.`);
  }
  if (current.state === 'absent' && view) {
    return notify(`${agent.name} já vê ${skill.name} em ${dirLabel(view.from)}; não precisa de link. Para escondê-la, desative a skill.`);
  }
  const destructive = current.state === 'foreign' || (current.state === 'copy' && !current.identical);
  if (destructive) {
    const detail = current.state === 'copy'
      ? `A cópia em ${current.path} é diferente da golden. Ela vai para a lixeira e um symlink entra no lugar.`
      : `${current.path} aponta para ${current.target}. O link passa a apontar para a golden source.`;
    return confirmDialog(`Substituir em ${agent.name}?`, detail, 'Substituir', () =>
      run('link', { ...data, replace: true }, `${skill.name} ligada em ${agent.name}.`));
  }
  return run('link', data, `${skill.name} ligada em ${agent.name}.`);
}

function chip(skill, agent) {
  const current = skill.links[agent.id] ?? { state: 'absent' };
  const { glyph, text } = describeView(skill, agent);
  const readers = readersOf(agent.id);
  return plain(`${glyph} ${agent.name}`, () => toggleLink(skill, agent), {
    class: `chip${['copy', 'foreign', 'broken', 'local'].includes(current.state) ? ' warn' : ''}`,
    'aria-pressed': String(current.state === 'linked'),
    'aria-label': `${agent.name}: ${text}`,
    title: readers.length ? `${text}. Lida também por: ${readers.join(', ')}` : text,
    'data-key': `${skill.name}:${agent.id}`,
  });
}

/** One line per directory, naming every agent that has the skill through it. */
function nativeLines(skill) {
  const groups = new Map();
  for (const [id, view] of Object.entries(skill.seen)) {
    if (!groups.has(view.from)) groups.set(view.from, []);
    groups.get(view.from).push(`${agentName(id)}${view.differs ? ' (outra versão)' : ''}`);
  }
  return [...groups].map(([from, names]) =>
    h('p', { class: 'via' }, h('b', {}, `◇ via ${shortDir(from)}`), ' ', names.join(' · ')));
}

/** Keys only where a link matters: the agent has its own entry or would not see the skill without one. */
function linkKeys(skill) {
  const agents = visibleAgents().filter((a) => skill.links[a.id] || !skill.seen[a.id]);
  return agents.length > 0 && h('div', { class: 'chips' },
    h('span', { class: 'suave' }, 'por link'),
    agents.map((agent) => chip(skill, agent)));
}

const markOf = (s) => (hasIssue(s) ? 'curta' : s.enabled ? 'nucleo' : 'arquivo');
const markTitle = (s) => (hasIssue(s) ? 'com pendência' : s.enabled ? 'ativa' : 'desativada');

function row(skill) {
  const id = { name: skill.name, enabled: skill.enabled };
  const toggle = skill.enabled
    ? key('Desativar', () => run('disable', id, `${skill.name} desativada.`), { 'data-key': `${skill.name}:toggle` })
    : key('Ativar', () => run('enable', id, `${skill.name} ativada.`), { class: 'pequeno principal', 'data-key': `${skill.name}:toggle` });
  return h('li', { class: `skill${skill.enabled ? '' : ' off'}` },
    h('span', { class: `marca ${markOf(skill)}`, title: markTitle(skill) }),
    h('div', {},
      h('div', { class: 'badges' },
        h('h3', {}, skill.name),
        !skill.enabled && h('span', { class: 'badge' }, 'desativada'),
        skill.kind === 'external' && h('span', { class: 'badge', title: skill.path }, '↗ repositório local'),
        skill.kind === 'orphan' && h('span', { class: 'badge warn' }, Object.values(skill.links).every((l) => l.state === 'broken') ? 'link quebrado' : 'fora da golden'),
        skill.kind === 'broken' && h('span', { class: 'badge warn' }, 'link quebrado'),
        skill.origin && h('span', { class: 'badge', title: skill.origin }, 'git')),
      h('p', { class: 'desc' }, skill.description || 'Sem descrição.')),
    h('div', { class: 'row-actions' },
      toggle,
      key('Editar', () => run('open', id, (r) => `Abrindo em ${r.editor}: ${r.dir}`), { 'aria-label': `Editar ${skill.name} no editor` }),
      key('Detalhes', () => details(skill), { 'data-key': `${skill.name}:details` }),
      key('Remover', () => confirmDialog(
        `Remover ${skill.name}?`,
        skill.kind === 'external' && !Object.values(skill.links).some((l) => l.state === 'source')
          ? `Os links vão para a lixeira do painel. O conteúdo em ${skill.path} não é tocado.`
          : 'A skill e os links vão para a lixeira do painel, de onde podem ser restaurados.',
        'Remover',
        () => run('remove', id, `${skill.name} movida para a lixeira.`)))),
    skill.enabled && nativeLines(skill),
    skill.enabled && linkKeys(skill));
}

function render() {
  const active = state.skills.filter((s) => s.enabled);
  const golden = state.agents.find((a) => a.golden);
  const links = active.reduce((n, s) => n + Object.values(s.links).filter((l) => l.state === 'linked').length, 0);
  const stat = (value, label) => h('div', { class: 'stat' }, h('b', {}, String(value)), h('span', {}, label));
  const issues = state.skills.filter(hasIssue).length;
  const counts = { all: state.skills.length, on: active.length, off: state.skills.length - active.length, issues };
  for (const button of document.querySelectorAll('[data-filter]')) {
    const flag = button.dataset.filter === 'issues' && issues > 0 ? ' falha' : '';
    button.replaceChildren(button.dataset.label, h('span', { class: `conta${flag}` }, String(counts[button.dataset.filter])));
  }
  $('#readout').replaceChildren(
    stat(links, 'links ativos'),
    h('div', { class: 'caminho' }, h('span', {}, 'golden source'), h('b', {}, golden.dir.replace(state.home, '~'))));

  const query = $('#search').value.trim().toLowerCase();
  const shown = state.skills.filter((s) =>
    (filter === 'all' || (filter === 'on' && s.enabled) || (filter === 'off' && !s.enabled) || (filter === 'issues' && hasIssue(s)))
    && `${s.name} ${s.description}`.toLowerCase().includes(query));
  $('#list').replaceChildren(...(shown.length ? shown.map(row) : [h('li', { class: 'vazio' }, 'Nenhuma skill para este filtro.')]));
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
}

function openDialog(title, ...content) {
  $('#dialog-title').textContent = title;
  $('#dialog-error').textContent = '';
  $('#dialog-body').replaceChildren(...content.flat().filter(Boolean));
  if (!$('#dialog').open) $('#dialog').showModal();
}
const closeDialog = () => $('#dialog').close();

function confirmDialog(title, detail, label, action) {
  openDialog(title,
    h('p', {}, detail),
    h('div', { class: 'inline' },
      key(label, async () => { closeDialog(); await action(); }, { class: 'principal' }),
      key('Cancelar', closeDialog, { autofocus: true })));
}

async function details(skill) {
  const pre = h('pre', { class: 'resumo-pre', tabindex: '0' }, 'carregando…');
  const agents = skill.enabled ? linkable() : [];
  openDialog(skill.name,
    h('p', {}, skill.description),
    h('p', { class: 'path' }, skill.path),
    skill.origin && h('p', { class: 'path' }, `origem: ${skill.origin}`),
    agents.map((agent) => {
      const current = skill.links[agent.id] ?? { state: 'absent' };
      const act = async () => {
        await toggleLink(skill, agent);
        const fresh = state.skills.find((s) => s.name === skill.name && s.enabled);
        // Keep the dialog on the same skill unless a confirmation replaced it.
        if (fresh && $('#dialog-title').textContent === skill.name) details(fresh);
      };
      const view = describeView(skill, agent);
      const label = skill.kind === 'orphan'
        ? (current.state === 'absent' ? null : current.state === 'broken' ? 'Remover link quebrado' : 'Trazer para a golden')
        : { linked: 'Remover link', absent: skill.seen[agent.id] ? null : 'Criar link', copy: 'Trocar por link', foreign: 'Apontar para golden', broken: 'Reparar' }[current.state];
      return h('div', { class: 'row' },
        h('div', {}, h('b', {}, agent.name), h('p', { class: 'path' }, `${view.glyph} ${view.text}${current.target ? ` → ${current.target}` : ''}`)),
        label && key(label, act));
    }),
    h('h3', {}, 'SKILL.md (somente leitura)'),
    pre);
  try {
    const { content } = await request(`/api/skill?name=${encodeURIComponent(skill.name)}&enabled=${skill.enabled}`);
    pre.textContent = content || '(vazio)';
  } catch (error) {
    pre.textContent = error.message;
  }
}

function trashDialog() {
  openDialog('Lixeira',
    h('p', {}, 'Nada é apagado pelo painel. Para liberar espaço, apague as pastas em data/local manualmente.'),
    state.trash.length
      ? state.trash.map((item) => h('div', { class: 'row' },
          h('div', {}, h('b', {}, item.name), h('p', { class: 'path' }, `${new Date(item.removedAt).toLocaleString('pt-BR')} · ${item.kind}`)),
          key('Restaurar', async () => { await run('restore', { id: item.id }, `${item.name} restaurada.`); if (!$('#dialog-error').textContent) trashDialog(); })))
      : h('p', { class: 'vazio' }, 'A lixeira está vazia.'));
}

async function goldenDialog(agent) {
  let plan;
  try {
    plan = await call('goldenPlan', { agent: agent.id });
  } catch (error) {
    return notify(error.message, 'bad');
  }
  const labels = { move: 'mover conteúdo', external: 'recriar link externo', relink: 'inverter o link', dedupe: 'cópia igual: manter a do destino' };
  openDialog(`Golden source: ${agent.name}`,
    h('p', {}, `${plan.actions.length} skill(s) passam a viver em ${agent.dir}. O diretório anterior fica com symlinks, então os agentes continuam enxergando tudo.`),
    plan.conflicts.length > 0 && h('div', { class: 'vazio' },
      h('b', {}, 'Conflitos que bloqueiam a troca:'),
      plan.conflicts.map((c) => h('p', { class: 'path' }, `${c.name}: ${c.reason}`))),
    h('pre', { class: 'resumo-pre', tabindex: '0' }, plan.actions.map((a) => `${a.name}: ${labels[a.type]}`).join('\n') || 'Nada a mover.'),
    h('div', { class: 'inline' },
      key('Aplicar troca', async () => {
        const ok = await run('goldenApply', { agent: agent.id }, `Golden source agora é ${agent.name}.`);
        if (ok) closeDialog();
      }, { class: 'principal', disabled: plan.conflicts.length > 0 }),
      key('Voltar', agentsDialog)));
}

function agentsDialog() {
  const shown = new Set(visibleAgents().map((a) => a.id));
  const agents = state.agents.filter((a) => a.detected);
  const again = async (action, data, message) => { await run(action, data, message); if (!$('#dialog-error').textContent) agentsDialog(); };
  const name = h('input', { class: 'campo', required: true, placeholder: 'Nome do agente', 'aria-label': 'Nome do agente' });
  const dir = h('input', { class: 'campo', required: true, placeholder: '~/.meu-agente/skills', 'aria-label': 'Diretório de skills' });
  openDialog('Agentes e golden source',
    agents.map((agent) => {
      const canLink = !agent.golden && !agent.mirrorOf;
      return h('div', { class: 'cartao' },
        h('div', { class: 'row' },
          h('div', {},
            h('h3', {}, agent.name, agent.golden && ' ★ golden'),
            h('p', { class: 'path' }, `${agent.dir}${agent.exists ? '' : ' (ainda não existe)'}${agent.mirrorOf ? ` (mesmo diretório de ${agentName(agent.mirrorOf)})` : ''}`),
            agent.reads.length > 0 && h('p', { class: 'path' }, `◇ lê direto: ${agent.reads.map(dirLabel).join(', ')}${readsGolden(agent) ? ' — não precisa de links' : ''}`)),
          canLink && h('div', { class: 'inline' },
            !readsGolden(agent) && key('Ligar faltantes', () => again('linkMissing', { agent: agent.id }, (r) => `${r.count} link(s) criados em ${agent.name}.`)),
            key('Tornar golden', () => goldenDialog(agent)),
            agent.custom && key('Retirar', () => again('removeAgent', { agent: agent.id }, 'Agente retirado da lista.')))),
        canLink && h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: shown.has(agent.id), onchange: (event) => {
            if (event.target.checked) shown.add(agent.id); else shown.delete(agent.id);
            prefs.set('visibleAgents', [...shown]);
            render();
          } }),
          'mostrar botão de link na lista'),
        agent.id !== 'agents' && h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: agent.reads.includes('agents'), onchange: (event) =>
            again('setReadsShared', { agent: agent.id, value: event.target.checked }, `Leitura de .agents atualizada para ${agent.name}.`) }),
          'lê a .agents direto'));
    }),
    h('h3', {}, 'Adicionar outro agente'),
    h('form', { class: 'stack', onsubmit: (event) => { event.preventDefault(); again('addAgent', { name: name.value, dir: dir.value }, 'Agente adicionado.'); } },
      name, dir, h('button', { class: 'botao', type: 'submit' }, 'Adicionar agente')),
    h('h3', {}, 'Editor do botão Editar'),
    state.editors.length
      ? h('div', { class: 'inline' }, h('select', { class: 'campo', 'aria-label': 'Editor', onchange: (e) => run('setEditor', { editor: e.target.value }, 'Editor salvo.') },
          state.editors.map((e) => h('option', { value: e, selected: e === state.editor }, e))))
      : h('p', {}, 'Nenhum editor suportado no PATH.'));
}

function addDialog() {
  const url = h('input', { class: 'campo', required: true, placeholder: 'https://github.com/dono/repo ou dono/repo', 'aria-label': 'Repositório Git' });
  const results = h('div', { class: 'stack' });
  const submit = h('button', { class: 'principal', type: 'submit' }, 'Analisar repositório');
  const analyse = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = 'Clonando…';
    results.replaceChildren();
    $('#dialog-error').textContent = '';
    try {
      const found = await call('gitInspect', { url: url.value });
      const picks = new Set();
      const agents = new Set(linkable().filter((a) => a.id === 'claude').map((a) => a.id));
      const check = (label, checked, onchange, disabled) =>
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked, disabled, onchange }), h('span', {}, label));
      const toggle = (set, value) => (e) => (e.target.checked ? set.add(value) : set.delete(value));
      results.replaceChildren(
        h('p', {}, `Commit ${found.commit.slice(0, 10)}. Uma skill é um conjunto de instruções que seus agentes vão seguir: leia antes de instalar código de terceiros.`),
        ...found.candidates.map((c) => h('div', { class: 'cartao' },
          check(`${c.name}${c.blocked ? ` — ${c.blocked}` : ''}`, false, toggle(picks, c.path), Boolean(c.blocked)),
          h('p', { class: 'desc' }, c.description),
          h('p', { class: 'path' }, `${c.path} · ${c.files} arquivo(s)${c.scripts.length ? ` · scripts: ${c.scripts.join(', ')}` : ''}`))),
        h('h3', {}, 'Criar symlink em'),
        h('div', { class: 'inline' }, linkable().filter((a) => !readsGolden(a)).map((a) => check(a.name, agents.has(a.id), toggle(agents, a.id)))),
        readersOf(goldenAgent().id).length > 0 && h('p', {}, `Já veem a skill sem link: ${readersOf(goldenAgent().id).join(', ')}.`),
        key('Instalar selecionadas', async () => {
          const done = await run('gitInstall', { token: found.token, paths: [...picks], agents: [...agents] },
            (r) => `Instaladas: ${r.installed.join(', ')}.${r.warnings.length ? ` Avisos: ${r.warnings.join('; ')}` : ''}`);
          if (done) closeDialog();
        }, { class: 'principal' }));
    } catch (error) {
      $('#dialog-error').textContent = error.message;
    } finally {
      submit.disabled = false;
      submit.textContent = 'Analisar repositório';
    }
  };
  openDialog('Adicionar do Git', h('form', { class: 'stack', onsubmit: analyse }, url, submit), results);
  url.focus();
}

for (const b of document.querySelectorAll('[data-filter]')) b.addEventListener('click', () => { filter = b.dataset.filter; render(); });
$('#search').addEventListener('input', () => state && render());
$('#open-add').addEventListener('click', () => state && addDialog());
$('#open-agents').addEventListener('click', () => state && agentsDialog());
$('#open-trash').addEventListener('click', () => state && trashDialog());
$('#dialog-close').addEventListener('click', closeDialog);
window.addEventListener('focus', () => { if (!busy && !$('#dialog').open) refresh().catch(() => {}); });

refresh().catch((error) => notify(error.message, 'bad'));

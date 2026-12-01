const PREFIXO = 'carol-rascunho:';
const DIA = 86_400_000;
const ESPERA = 400;
const NAO_GUARDAR = ['hidden', 'password', 'file', 'button', 'submit', 'reset', 'image'];

function ler(bruto) {
  if (!bruto) return null;
  try {
    const rascunho = JSON.parse(bruto);
    if (Number.isFinite(rascunho.guardadoEm) && Date.now() - rascunho.guardadoEm < 7 * DIA
      && Array.isArray(rascunho.campos)
      && rascunho.campos.every((campo) => Array.isArray(campo) && campo.length === 3)) return rascunho;
  } catch { /* ignora dados ilegíveis */ }
  return null;
}

export function limparRascunhosVencidos() {
  try {
    const chaves = Object.keys(localStorage).filter((chave) => chave.startsWith(PREFIXO));
    for (const chave of chaves) {
      if (!ler(localStorage.getItem(chave))) localStorage.removeItem(chave);
    }
  } catch { /* o app funciona sem armazenamento local */ }
}

// Quantos rascunhos válidos estão guardados (para avisar antes de sair da conta).
export function contarRascunhos() {
  try {
    return Object.keys(localStorage).filter((chave) => chave.startsWith(PREFIXO) && ler(localStorage.getItem(chave))).length;
  } catch { return 0; }
}

// Ao sair da conta, nenhum rascunho (nomes, telefones) fica no aparelho.
export function apagarTodosRascunhos() {
  try {
    Object.keys(localStorage).filter((chave) => chave.startsWith(PREFIXO)).forEach((chave) => localStorage.removeItem(chave));
  } catch { /* sem armazenamento, nada a apagar */ }
}

function idade(guardadoEm) {
  const minutos = Math.max(0, Math.floor((Date.now() - guardadoEm) / 60_000));
  if (minutos < 1) return 'agora há pouco';
  if (minutos === 1) return '1 minuto atrás';
  if (minutos < 60) return minutos + ' minutos atrás';
  const horas = Math.floor(minutos / 60);
  if (horas === 1) return '1 hora atrás';
  if (horas < 24) return horas + ' horas atrás';
  const dias = Math.floor(horas / 24);
  return dias === 1 ? '1 dia atrás' : dias + ' dias atrás';
}

const elegivel = (campo) => campo.matches('input[name], textarea[name], select[name]')
  && !NAO_GUARDAR.includes(campo.type) && !campo.matches(':disabled') && !campo.closest('[hidden]');
const valor = (campo) => campo.type === 'checkbox' || campo.type === 'radio' ? campo.checked : campo.value;

export function ligarRascunho(form, chave) {
  const id = PREFIXO + chave;
  const campos = [...form.elements].filter(elegivel);
  const iniciais = new Map(campos.map((campo) => [campo, valor(campo)]));
  const mudancas = () => campos.filter((campo) => elegivel(campo) && valor(campo) !== iniciais.get(campo))
    .map((campo) => [campo.name, campo.type === 'radio' ? campo.value : null, valor(campo)]);
  let conhecido;
  let temporizador;
  let pendente = false;
  let limparAoReverter = false;
  let guardadoNestaFolha = false;
  let aviso;
  try {
    conhecido = localStorage.getItem(id);
    if (conhecido && !ler(conhecido)) {
      localStorage.removeItem(id);
      conhecido = null;
    }
  } catch { /* a gravação continua sendo opcional */ }

  function apagar(esperado) {
    try {
      if (localStorage.getItem(id) === esperado) localStorage.removeItem(id);
      if (conhecido === esperado) conhecido = null;
    } catch { /* mantém o formulário utilizável */ }
  }

  function gravar() {
    clearTimeout(temporizador);
    if (!pendente) return;
    const alteracoes = mudancas();
    try {
      if (alteracoes.length) {
        const registrado = JSON.stringify({ guardadoEm: Date.now(), campos: alteracoes });
        localStorage.setItem(id, registrado);
        conhecido = registrado;
        limparAoReverter = true;
      } else if (limparAoReverter) apagar(conhecido);
      guardadoNestaFolha = alteracoes.length > 0;
      pendente = false;
    } catch { /* tenta novamente quando o formulário for fechado */ }
  }

  function atualizar(ev) {
    if (!iniciais.has(ev.target) || !elegivel(ev.target)) return;
    aviso?.remove();
    pendente = true;
    clearTimeout(temporizador);
    temporizador = setTimeout(gravar, ESPERA);
  }
  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);

  const anterior = ler(conhecido);
  if (anterior) {
    aviso = document.createElement('aside');
    aviso.className = 'rascunho-aviso pilha';
    aviso.innerHTML = `<p>Você tinha um rascunho de ${idade(anterior.guardadoEm)}.</p>
      <div class="linha-btns"><button class="btn mini" type="button">Continuar</button>
      <button class="btn mini sec" type="button">Descartar</button></div>`;
    const [continuar, descartar] = aviso.querySelectorAll('button');
    continuar.onclick = () => {
      for (const [nome, opcao, salvo] of anterior.campos) {
        const campo = campos.find((c) => c.name === nome && (c.type !== 'radio' || c.value === opcao));
        if (!campo || !elegivel(campo)) continue;
        if (campo.type === 'checkbox' || campo.type === 'radio') {
          if (typeof salvo === 'boolean') campo.checked = salvo;
        } else if (typeof salvo === 'string' && (!campo.options || [...campo.options].some((o) => o.value === salvo))) {
          campo.value = salvo;
        }
      }
      limparAoReverter = true;
      aviso.remove();
    };
    descartar.onclick = () => { apagar(conhecido); aviso.remove(); };
    form.before(aviso);
  }

  return {
    gravar,
    fechar() {
      gravar();
      return guardadoNestaFolha;
    },
    async enviar(acao) {
      gravar();
      const esperado = conhecido;
      const enviados = JSON.stringify(mudancas());
      const resultado = await acao();
      if (JSON.stringify(mudancas()) === enviados) {
        clearTimeout(temporizador);
        pendente = guardadoNestaFolha = false;
        apagar(esperado);
      }
      return resultado;
    },
  };
}

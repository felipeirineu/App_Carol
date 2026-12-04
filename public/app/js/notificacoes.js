const CHAVE_VALIDADE = 'carol-push-valido-ate';

function validade(valor) {
  try {
    if (valor === undefined) return Number(localStorage.getItem(CHAVE_VALIDADE));
    localStorage.setItem(CHAVE_VALIDADE, String(valor));
  } catch { /* o armazenamento pode estar bloqueado */ }
}

export function ligarNotificacoes(controles, sair, api, toast, sessao) {
  const instalado = matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const suporta = instalado && 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator;
  if (!suporta && !(ios && !instalado)) return;

  let inscricao;
  // Chave pública (VAPID) com que a inscrição do aparelho foi feita, no mesmo formato da que o servidor envia.
  const chaveDa = (sub) => {
    const bruta = sub?.options?.applicationServerKey;
    if (!bruta) return null;
    return btoa(String.fromCharCode(...new Uint8Array(bruta))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const inscricaoAtual = async () => {
    const registro = await navigator.serviceWorker.getRegistration();
    return registro?.pushManager.getSubscription();
  };
  async function remover(atual, sinal) {
    await api('DELETE', 'admin/push', { endpoint: atual.endpoint }, sinal);
    validade(0);
    await atual.unsubscribe().catch(() => {});
  }

  async function preparar() {
    if (suporta) inscricao = await inscricaoAtual();
    if (!controles.isConnected) return;
    const { ativa, chave } = await api('GET', 'admin/push');
    if (!controles.isConnected) return;
    // Se as chaves das notificações foram trocadas, a inscrição antiga não recebe mais nada: descarta para
    // o botão voltar a "Ativar notificações" e a nova inscrição usar a chave atual.
    if (suporta && inscricao && chave && chaveDa(inscricao) && chaveDa(inscricao) !== chave) {
      try { await api('DELETE', 'admin/push', { endpoint: inscricao.endpoint }); } catch { /* segue */ }
      await inscricao.unsubscribe().catch(() => {});
      inscricao = null;
      validade(0);
    }
    if (!suporta) {
      if (ativa) {
        controles.className = 'suave pequeno';
        controles.textContent = 'No iPhone com iOS 16.4 ou posterior, instale o app na tela inicial para receber notificações.';
        controles.hidden = false;
      }
      return;
    }

    // Login novo (a sessão dura 60 dias): se este aparelho continua inscrito e com permissão, renova o
    // cadastro sozinho, sem a Carol precisar tocar em "Ativar notificações" de novo.
    const fimSessao = Number(String(sessao || '').split('.')[0]) || 0;
    if (ativa && inscricao && Notification.permission === 'granted' && fimSessao > (validade() || 0)) {
      try {
        await api('POST', 'admin/push', inscricao.toJSON());
        validade(fimSessao);
      } catch { /* tenta de novo na próxima abertura */ }
    }

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn sec bloco';
    const cadastrada = () => inscricao && (validade() > Date.now() || !ativa);
    function atualizar() {
      botao.textContent = cadastrada() ? 'Desativar notificações' : 'Ativar notificações';
      controles.hidden = !(ativa || cadastrada());
    }
    controles.append(botao);
    atualizar();
    botao.onclick = async () => {
      botao.disabled = sair.disabled = true;
      let nova;
      try {
        if (cadastrada()) {
          await remover(inscricao);
          inscricao = null;
        } else {
          if (await Notification.requestPermission() !== 'granted') {
            toast('Para receber avisos, permita as notificações nos ajustes do aparelho.');
            return;
          }
          const registro = await navigator.serviceWorker.getRegistration();
          if (!registro?.active) throw new Error('Abra o app novamente e tente ativar as notificações.');
          inscricao = await registro.pushManager.getSubscription();
          if (!inscricao) {
            const applicationServerKey = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
            inscricao = nova = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
          }
          await api('POST', 'admin/push', inscricao.toJSON());
          validade(Number(sessao.split('.')[0]));
        }
      } catch (err) {
        if (nova) {
          await nova.unsubscribe().catch(() => {});
          inscricao = null;
        }
        toast(err.message);
      } finally {
        atualizar();
        botao.disabled = sair.disabled = false;
      }
    };
  }
  preparar().catch(() => {});

  if (!suporta) return;
  return async () => {
    const atual = inscricao || await inscricaoAtual().catch(() => null);
    if (atual) {
      await remover(atual, AbortSignal.timeout?.(2000)).catch(async () => {
        validade(0);
        await atual.unsubscribe().catch(() => {});
      });
    }
  };
}

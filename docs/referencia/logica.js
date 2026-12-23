// Regras do sistema, sem nada de tela: leitura do TXT, fila do dia e agendamento.
const Logica = (() => {
  const PROMPT = `Vou enviar o material da minha aula de inglês e a lista das palavras
que me geraram dúvida. Crie um bloco para cada palavra da lista e
ignore as demais. Sou brasileiro.

Responda somente com texto puro, neste formato:

aula: AAAA-MM-DD
tema: tema da aula

palavra: palavra ou expressão em inglês
traducao: tradução em português para o sentido usado na aula
frase: frase em inglês com o trecho estudado entre *asteriscos*
frase_pt: tradução natural da frase
nota: dica curta, falso cognato ou diferença de uso (opcional)

Regras:
- Separe os blocos com uma linha em branco.
- Use uma frase curta, de 6 a 12 palavras, com vocabulário simples.
- A frase deve deixar claro o sentido da palavra.
- Marque exatamente um trecho por frase.
- Se a aula trouxer uma frase com a palavra, use essa frase.
- Se o sentido usado na aula não estiver claro, pergunte antes.

Minhas palavras com dúvida: `;
  const SEM_LISTA = '[escreva aqui]';
  const montarPrompt = lista => PROMPT + (lista.trim() || SEM_LISTA);

  const dia = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deDia = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chave = s => s.toLowerCase().replace(/\s+/g, ' ').trim();

  const CAMPOS = ['aula', 'tema', 'palavra', 'traducao', 'frase', 'frase_pt', 'nota'];
  const OBRIGATORIOS = ['palavra', 'traducao', 'frase', 'frase_pt'];

  function validar(p) {
    const erros = OBRIGATORIOS.filter(c => !p[c]).map(c => `falta o campo ${c}`);
    if (p.frase && !/^[^*]*\*[^*]+\*[^*]*$/.test(p.frase))
      erros.push('a frase precisa de exatamente um trecho entre *asteriscos*');
    return erros;
  }

  function lerTxt(texto) {
    const palavras = [], soltas = [];
    let aula = '', tema = '', atual = null;
    texto.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((bruta, i) => {
      const linha = bruta.trim();
      if (!linha || /^```/.test(linha)) return;
      const m = linha.match(/^[-*\s]*([\p{L}_ ]+?)\**\s*:\s*(.*)$/u);
      const campo = m && semAcento(m[1]).toLowerCase().trim().replace(/\s+/g, '_');
      if (!m || !CAMPOS.includes(campo)) { soltas.push({ n: i + 1, linha }); return; }
      const valor = m[2].replace(/^\*\*\s+/, '').trim();
      if (campo === 'aula') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(valor) && dia(deDia(valor)) === valor) aula = valor;
        else soltas.push({ n: i + 1, linha });
      } else if (campo === 'tema') tema = valor;
      else if (campo === 'palavra') palavras.push(atual = { palavra: valor, traducao: '', frase: '', frase_pt: '', nota: '', aula, tema });
      else if (atual) atual[campo] = campo === 'frase' ? valor.replace(/\*{2,}/g, '*') : valor;
      else soltas.push({ n: i + 1, linha });
    });
    return { palavras: palavras.map(p => ({ ...p, erros: validar(p) })), soltas };
  }

  const partes = frase => { const [a, b = '', c = ''] = frase.split('*'); return [a, b, c]; };

  const simples = s => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}' -]/gu, '').replace(/[-\s]+/g, ' ').trim();
  function distancia(a, b) {
    let ant = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const at = [i];
      for (let j = 1; j <= b.length; j++)
        at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      ant = at;
    }
    return ant[b.length];
  }
  function conferir(resposta, certa) {
    const r = simples(resposta), c = simples(certa);
    if (r === c) return 'certo';
    return c.length > 3 && distancia(r, c) === 1 ? 'quase' : 'errado';
  }

  const agenda = FSRS.fsrs({ request_retention: 0.9, enable_fuzz: true });
  const aprendendo = c => c.state === FSRS.State.Learning || c.state === FSRS.State.Relearning;
  const opcoes = (cartao, agora) => agenda.repeat(cartao || FSRS.createEmptyCard(agora), agora);
  function responder(cartao, nota, agora) {
    const novo = JSON.parse(JSON.stringify(opcoes(cartao, agora)[nota].card));
    return { ...novo, intro: cartao ? cartao.intro : dia(agora), dia: dia(agora) };
  }

  // Ordem: aprendendo e já na hora, revisões, novos e, por fim, aprendendo nos próximos 20 minutos.
  function fila(palavras, limite, agora = new Date()) {
    const hoje = dia(agora), fim = deDia(hoje); fim.setDate(fim.getDate() + 1);
    const jaNovos = palavras.reduce((n, w) => n + ['r', 'p'].filter(k => w[k]?.intro === hoje).length, 0);
    const vagas = Math.max(0, limite - jaNovos);
    const naHora = [], logo = [], revisoes = [], produzir = [], entender = [];
    for (const w of [...palavras].sort((a, b) => a.ord - b.ord)) {
      let ocupada = ['r', 'p'].some(k => w[k]?.dia === hoje); // o outro cartão da palavra fica para outro dia
      for (const k of ['r', 'p']) {
        const c = w[k]; if (!c) continue;
        const item = { id: w.id, k, due: new Date(c.due) };
        if (aprendendo(c)) {
          if (item.due <= agora) naHora.push(item);
          else if (item.due - agora <= 20 * 6e4) logo.push(item);
          ocupada = true;
        } else if (item.due < fim && !ocupada) { revisoes.push(item); ocupada = true; }
      }
      if (!w.r) entender.push({ id: w.id, k: 'r', novo: true });
      else if (!w.p && !ocupada && w.r.intro < hoje) produzir.push({ id: w.id, k: 'p', novo: true });
    }
    const por = (a, b) => a.due - b.due;
    const novos = [...produzir, ...entender].slice(0, vagas);
    return { itens: [...naHora.sort(por), ...revisoes.sort(por), ...novos, ...logo.sort(por)],
      novos: novos.length, revisoes: naHora.length + revisoes.length + logo.length };
  }

  function prazo(ate, agora) {
    const min = Math.max(1, Math.round((ate - agora) / 6e4));
    if (min < 60) return `${min} min`;
    if (min < 1440) return `${Math.round(min / 60)} h`;
    const d = Math.round(min / 1440);
    if (d < 31) return d === 1 ? '1 dia' : `${d} dias`;
    const m = Math.round(d / 30.4);
    if (m < 12) return m === 1 ? '1 mês' : `${m} meses`;
    const a = (d / 365).toFixed(1).replace('.0', '').replace('.', ',');
    return a === '1' ? '1 ano' : `${a} anos`;
  }

  return { montarPrompt, dia, deDia, chave, lerTxt, validar, partes, conferir, opcoes, responder, fila, prazo, semAcento };
})();

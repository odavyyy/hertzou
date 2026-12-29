export const groups = [
  { name: 'Monitor', pages: ['hz-do-monitor', 'ghosting', 'comparar-fps', 'quadros-pulados', 'pixel-morto', 'cores-e-preto'] },
  { name: 'Mouse', pages: ['hz-do-mouse', 'botoes-do-mouse', 'cliques-por-segundo', 'dpi-do-mouse'] },
  { name: 'Teclado', pages: ['teclado', 'hz-do-teclado'] },
  { name: 'Áudio', pages: ['microfone', 'fone'] },
  { name: 'Controle', pages: ['controle'] },
  { name: 'Reflexo', pages: ['reacao', 'mira', 'input-lag'] },
];

const out = (id, label, value = '--') => `<div><dt>${label}</dt><dd id="${id}">${value}</dd></div>`;
const select = (id, label, opts) => `<label for="${id}">${label}<select id="${id}">${opts.map(([v, t, s]) => `<option value="${v}"${s ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const status = (text) => `<p id="status" class="status" aria-live="polite">${text}</p>`;
const laneTools = (speed) => select('speed', 'Velocidade', [[480, '480 px/s'], [960, '960 px/s'], [1440, '1440 px/s'], [1920, '1920 px/s'], [2880, '2880 px/s']].map(([v, t]) => [v, t, v === speed]))
  + select('bg', 'Fundo', [['#808080', 'Cinza', true], ['#000000', 'Preto'], ['#ffffff', 'Branco'], ['#303030', 'Cinza escuro']]);

export const home = {
  desc: 'Teste o hertz do monitor, ghosting, polling rate do mouse, teclado, microfone, fone e controle. Em português, sem cadastro, direto no navegador.',
  body: (groups, pages) => `<section class="hero">
<h1>Seu monitor está rodando a <strong id="hz" class="live">medindo</strong></h1>
<p id="verdict" aria-live="polite">Deixe esta aba na frente por dois segundos.</p>
<canvas id="wave" aria-hidden="true"></canvas>
<div class="actions"><a class="btn" href="ghosting/">Testar ghosting</a><a class="btn alt" href="relatorio/">Ver a nota do meu PC</a></div>
</section>
<section class="index"><h2>Teste seu monitor, mouse, teclado e áudio</h2>
${groups.map((g) => `<div class="row"><h3>${g.name}</h3><ul>${g.pages.map((p) => `<li><a href="${p}/"><span>${pages[p].short}</span><small>${pages[p].tag}</small><output data-result="${p}"></output></a></li>`).join('')}</ul></div>`).join('\n')}
</section>
<section class="band"><h2>Junte tudo em uma imagem</h2><p>O relatório dá uma nota ao seu PC e mostra seus periféricos e os resultados dos testes, pronto para mandar no Discord.</p><a class="btn dark" href="relatorio/">Ver a nota do meu PC</a></section>`,
};
export const notFound = `<div class="intro"><h1>Essa página não existe</h1><p>O endereço pode ter mudado. Todos os testes estão na página inicial.</p><p><a class="btn" href="/hertzou/">Ver os testes</a></p></div>`;

export const pages = {
  'hz-do-monitor': {
    desc: 'Teste de Hz do monitor online: veja a taxa de atualização real da sua tela em quatro segundos e saiba como ativar 144, 165 ou 240 Hz no Windows.',
    title: 'Teste de Hz do monitor', short: 'Hz do monitor', tag: 'Taxa de atualização real',
    h1: 'Quantos Hz seu monitor está usando', lead: 'O teste conta os quadros que o navegador desenha durante quatro segundos.',
    body: `<section class="stage center"><p class="big"><span id="hz">--</span> <small>Hz</small></p>${status('Medindo. Não troque de aba.')}<progress id="bar" max="1" value="0" aria-label="Andamento da medição"></progress></section>
<dl class="facts">${out('ms', 'Tempo por quadro')}${out('frames', 'Quadros contados')}${out('lost', 'Quadros perdidos')}</dl>
<div class="tools">${select('claimed', 'Meu monitor é de', [['', 'Não sei'], ...[60, 75, 100, 120, 144, 165, 180, 240, 280, 360, 480, 540].map((v) => [v, `${v} Hz`])])}<button id="again">Medir de novo</button></div>`,
    help: `<p>O número é a taxa que o Windows e o navegador estão usando agora. Se ele ficou abaixo do que você comprou, confira nesta ordem:</p><ol><li>No Windows, abra Configurações, Sistema, Tela, Exibição avançada e escolha a maior taxa.</li><li>Use DisplayPort ou o cabo HDMI que veio com o monitor.</li><li>No notebook, ligue na tomada e desligue a economia de energia.</li><li>Com dois monitores, deixe o navegador inteiro na tela que você quer medir.</li></ol>`,
  },
  ghosting: {
    desc: 'Teste de ghosting online: veja se o monitor deixa rastro em movimento e aprenda a diferenciar ghosting de overdrive forte demais.',
    title: 'Teste de ghosting do monitor', short: 'Ghosting', tag: 'Rastro em movimento', script: 'ghosting',
    h1: 'Teste o ghosting do seu monitor', lead: 'Siga o alvo com os olhos e repare na borda de trás dele.',
    body: `<section class="stage flush"><canvas id="lanes" class="lanes" role="img" aria-label="Alvos se movendo em três taxas de quadros diferentes"></canvas></section>
<div class="tools">${laneTools(960)}${select('sprite', 'Alvo', [['alvo', 'Alvo', true], ['texto', 'Texto'], ['blocos', 'Blocos']])}<button id="pause">Pausar</button><button id="full">Tela cheia</button></div>
<dl class="facts">${out('real', 'Quadros por segundo')}${out('ppf', 'Salto por quadro')}</dl>`,
    help: `<ul><li><strong>Sombra apagada atrás do alvo:</strong> é ghosting. O pixel demora para trocar de cor.</li><li><strong>Halo claro ou de cor invertida:</strong> é overdrive forte demais. Baixe a opção Overdrive, Response Time ou OD no menu do monitor.</li><li><strong>Imagem borrada por igual:</strong> é o borrão normal do movimento, que diminui com mais Hz.</li></ul><p>Troque o fundo e repita, porque o rastro muda conforme a cor.</p>`,
  },
  'comparar-fps': {
    desc: 'Compare 30, 60, 120 FPS e o máximo da sua tela lado a lado e veja a diferença que mais quadros por segundo fazem.',
    title: 'Teste de FPS: compare 30, 60, 120 e 144', short: 'Comparar FPS', tag: '30, 60, 120 e o máximo', script: 'ghosting',
    h1: 'Compare as taxas de quadros lado a lado', lead: 'Todos os alvos andam na mesma velocidade. Só muda quantas vezes por segundo cada um é desenhado.',
    body: `<section class="stage flush"><canvas id="lanes" class="lanes" role="img" aria-label="Alvos se movendo a 30, 60, 120 quadros por segundo e na taxa máxima da tela"></canvas></section>
<div class="tools">${laneTools(960)}<button id="pause">Pausar</button><button id="full">Tela cheia</button></div>
<dl class="facts">${out('real', 'Máximo da sua tela')}${out('ppf', 'Salto por quadro')}</dl>`,
    help: `<p>Sua tela não mostra mais quadros do que a taxa dela. Quando a taxa da faixa não divide certinho a taxa do monitor, como 60 em 144, os quadros ficam com durações diferentes e aparece uma leve tremida. Em jogos sem G-Sync ou FreeSync acontece o mesmo.</p>`,
  },
  'quadros-pulados': {
    desc: 'Teste de frame skipping: descubra se o monitor pula quadros, principalmente depois de um overclock, com uma foto do celular.',
    title: 'Teste de quadros pulados', short: 'Quadros pulados', tag: 'Confirme overclock de tela',
    h1: 'Descubra se o monitor pula quadros', lead: 'Um bloco avança uma casa por quadro. Uma foto do celular mostra se alguma casa foi pulada.',
    body: `<p class="note">Este teste tem um bloco branco piscando rápido. Evite se você tem fotossensibilidade.</p>
<section class="stage flush neutral"><canvas id="grid" class="lanes" role="img" aria-label="Grade com um bloco branco que avança uma casa por quadro"></canvas></section>
<div class="tools"><button id="toggle" class="btn">Começar</button><button id="full">Tela cheia</button></div>${status('Parado.')}
<dl class="facts">${out('real', 'Taxa medida')}${out('lost', 'Falhas do navegador')}</dl>`,
    help: `<ol><li>Abra a câmera do celular no modo Pro e use velocidade de 1/10 s ou mais lenta.</li><li>Apoie o celular e fotografe a grade.</li><li>Uma fileira contínua de blocos acesos é o certo. Um buraco no meio da fileira é um quadro pulado.</li></ol><p>Se o contador de falhas subir durante a foto, o navegador engasgou e a foto não vale. Feche outros programas e repita.</p>`,
  },
  'pixel-morto': {
    desc: 'Teste de pixel morto online em tela cheia: encontre pixel morto, pixel preso e vazamento de luz no monitor, no notebook ou no celular.',
    title: 'Teste de pixel morto', short: 'Pixel morto', tag: 'Cores sólidas em tela cheia',
    h1: 'Procure pixel morto ou preso', lead: 'A tela inteira fica de uma cor só. Procure pontos que não combinam com ela.',
    body: `<section class="stage center neutral"><p>Limpe a tela antes, porque poeira parece pixel morto.</p><button id="start" class="btn">Abrir em tela cheia</button><p>Clique, espaço ou setas trocam a cor. Esc sai.</p></section>
<div id="fill" class="fill" hidden tabindex="-1" role="application" aria-label="Cor sólida. Esc para sair."><p id="hint">Clique troca a cor. Esc sai.</p><button id="exit">Sair</button></div>`,
    help: `<ul><li><strong>Ponto preto em todas as cores:</strong> pixel morto. Não tem conserto.</li><li><strong>Ponto vermelho, verde ou azul no preto:</strong> pixel preso. Às vezes volta sozinho.</li><li><strong>Manchas claras nos cantos do preto:</strong> vazamento de luz, comum em painel IPS.</li></ul><p>Achou um defeito em monitor novo? Fotografe e veja a política de pixel do fabricante antes do prazo de devolução acabar.</p>`,
  },
  'cores-e-preto': {
    desc: 'Teste de cores do monitor: confira níveis de preto, de branco e o degradê para ajustar brilho e contraste.',
    title: 'Teste de cores do monitor: preto, branco e degradê', short: 'Preto, branco e degradê', tag: 'Detalhe no escuro e no claro',
    h1: 'Confira os tons escuros, claros e o degradê', lead: 'Um monitor bem ajustado separa todos os blocos do fundo e mostra o degradê sem listras.',
    body: `<div class="tools" role="group" aria-label="Escolha o teste"><button data-view="preto" aria-pressed="true">Preto</button><button data-view="branco" aria-pressed="false">Branco</button><button data-view="degrade" aria-pressed="false">Degradê</button><button id="full">Tela cheia</button></div>
<section class="stage flush neutral"><div id="tones" class="tones" role="img" aria-label="Blocos de teste"></div></section>`,
    help: `<ul><li><strong>Preto:</strong> os primeiros blocos quase somem, mas a partir do 5 você deve enxergar todos. Se não enxergar, inimigo no escuro some junto. Ajuste Brilho ou Black Equalizer no monitor.</li><li><strong>Branco:</strong> você deve enxergar pelo menos até o 251. Se não, baixe o Contraste.</li><li><strong>Degradê:</strong> degraus visíveis indicam painel de poucos bits ou a faixa de cor errada no driver da placa de vídeo. Use RGB completo.</li></ul>`,
  },
  'hz-do-mouse': {
    desc: 'Teste de polling rate do mouse online: descubra se seu mouse roda a 125, 500, 1000 Hz ou mais direto no navegador.',
    title: 'Teste de polling rate do mouse', short: 'Hz do mouse', tag: 'Polling rate',
    h1: 'Teste o polling rate do seu mouse', lead: 'Mexa o mouse rápido por alguns segundos, em qualquer lugar da página.',
    body: `<section id="area" class="stage center pad"><p class="big"><span id="hz">--</span> <small>Hz</small></p>${status('Mexa o mouse rápido.')}<canvas id="plot" class="plot" aria-hidden="true"></canvas>
<dl class="facts">${out('typical', 'Resultado')}${out('ms', 'Intervalo')}${out('peak', 'Pico')}${out('stability', 'Estabilidade')}</dl>
<div class="actions"><button id="grab" class="btn">Prender o cursor</button><button id="full">Tela cheia</button><button id="again">Zerar</button></div></section><p id="support" class="note" hidden>Este navegador entrega o movimento no ritmo da tela, então o número pode ficar perto do Hz do monitor. Use Chrome ou Edge no computador.</p>`,
    help: `<p>As taxas comuns são 125, 500 e 1000 Hz. Mouses novos chegam a 4000 e 8000 Hz.</p><ul><li>O teste conta o movimento na página inteira. Com Prender o cursor, ele some e você pode mexer sem limite. Esc solta.</li><li>Mexa rápido. O mouse só manda sinal quando sai do lugar, então movimento lento derruba o número.</li><li>Acima de 1000 Hz, o navegador e o processador podem segurar a leitura. Um valor menor não prova defeito.</li><li>Deu 125 Hz em mouse gamer? Procure Polling Rate ou Taxa de Relatório no programa do fabricante e ligue o mouse direto na placa-mãe.</li></ul>`,
  },
  'botoes-do-mouse': {
    desc: 'Teste de mouse online: confira todos os botões, o scroll e descubra se o mouse está com defeito de clique duplo.',
    title: 'Teste de mouse: botões, scroll e clique duplo', short: 'Botões e scroll', tag: 'Acha clique duplo com defeito',
    h1: 'Teste os botões, o scroll e o clique duplo', lead: 'Clique em todos os botões dentro da área e gire a roda nos dois sentidos.',
    body: `<section id="area" class="stage mousearea" tabindex="0" aria-label="Área de teste do mouse"><svg viewBox="0 0 220 320" class="mouse" aria-hidden="true"><path class="shell" d="M20 110a90 90 0 0 1 180 0v110a90 90 0 0 1-180 0z"/><path data-b="0" d="M20 130v-20a90 90 0 0 1 82-89.600V130z"/><path data-b="2" d="M200 130v-20a90 90 0 0 0-82-89.600V130z"/><rect data-b="1" x="98" y="52" width="24" height="54" rx="12"/><rect data-b="4" x="10" y="146" width="16" height="34" rx="6"/><rect data-b="3" x="10" y="186" width="16" height="34" rx="6"/></svg>
<dl class="counts">${out('b0', 'Esquerdo', 0)}${out('b2', 'Direito', 0)}${out('b1', 'Meio', 0)}${out('b3', 'Lateral: voltar', 0)}${out('b4', 'Lateral: avançar', 0)}${out('up', 'Scroll para cima', 0)}${out('down', 'Scroll para baixo', 0)}</dl></section>
${status('Nenhum clique duplo suspeito.')}<div class="tools"><button id="again">Zerar</button></div>`,
    help: `<p>Clique devagar umas 30 vezes no botão esquerdo. Se o aviso de clique duplo aparecer, o botão registrou dois cliques com menos de 60 ms entre eles, coisa que o dedo quase nunca faz. É o defeito clássico do switch gasto.</p><p>No scroll, gire sempre para um lado. Se o contador do outro lado subir, o sensor da roda está falhando.</p>`,
  },
  'cliques-por-segundo': {
    desc: 'Teste de CPS: conte quantos cliques por segundo você faz em 5, 10 ou 30 segundos e guarde seu recorde.',
    title: 'Teste de cliques por segundo (CPS)', short: 'Cliques por segundo', tag: 'Seu CPS em 5 ou 10 s',
    h1: 'Quantos cliques você dá por segundo', lead: 'O tempo começa no primeiro clique.',
    body: `<div class="tools">${select('secs', 'Duração', [[5, '5 segundos', true], [10, '10 segundos'], [30, '30 segundos']])}</div>
<button id="area" class="stage center clicker"><span class="big"><span id="cps">0,0</span> <small>CPS</small></span><span id="call">Clique aqui para começar</span></button>
<dl class="facts">${out('clicks', 'Cliques', 0)}${out('left', 'Tempo restante')}${out('best', 'Seu recorde')}</dl>${status('')}`,
    help: `<p>Clicando normal, a maioria das pessoas fica entre 5 e 8 CPS. Técnicas como jitter e butterfly passam disso, mas forçam o pulso e alguns servidores punem. Pare se doer.</p>`,
  },
  'dpi-do-mouse': {
    desc: 'Teste de DPI do mouse online: descubra o DPI aproximado do seu mouse usando só uma régua.',
    title: 'Teste de DPI do mouse', short: 'DPI aproximado', tag: 'Com uma régua',
    h1: 'Descubra o DPI aproximado do mouse', lead: 'Você move o mouse uma distância conhecida e o teste conta quantos passos ele mandou.',
    body: `<div class="tools"><label for="cm">Distância em cm<input id="cm" type="number" min="2" max="50" step="0.5" value="10" aria-describedby="cmerr"></label></div><p id="cmerr" class="error" aria-live="polite"></p>
<section class="stage center"><p class="big"><span id="dpi">--</span> <small>DPI</small></p>${status('Marque a distância no mousepad com uma régua.')}<button id="start" class="btn">Começar medição</button></section>
<dl class="facts">${out('counts', 'Passos contados')}${out('avg', 'Média das medições')}</dl><p id="support" class="note" hidden></p>`,
    help: `<ol><li>Encoste o mouse no começo da marca e clique em Começar medição. O cursor some.</li><li>Leve o mouse em linha reta até o fim da marca.</li><li>Clique para terminar. Repita três vezes e use a média.</li></ol><p>A diferença entre o DPI real e o anunciado costuma ficar perto de 5%, e o erro da sua mão soma nisso.</p>`,
  },
  teclado: {
    desc: 'Teste de teclado online ABNT2 e ANSI: veja se todas as teclas funcionam e quantas ele aceita juntas no teste de anti-ghosting.',
    title: 'Teste de teclado ABNT2 e anti-ghosting', short: 'Teclas e anti-ghosting', tag: 'Todas as teclas, ABNT2 ou ANSI',
    h1: 'Teste seu teclado', lead: 'Aperte todas as teclas. Cada tecla que funciona fica marcada. Segure várias juntas para testar o anti-ghosting.',
    body: `<section class="stage kbwrap"><div id="kb" class="kb" role="img" aria-label="Desenho do teclado"></div></section>
<dl class="facts">${out('now', 'Seguradas agora', 0)}${out('max', 'Máximo juntas', 0)}${out('done', 'Testadas')}${out('last', 'Última tecla')}</dl>
<div class="tools">${select('layout', 'Layout', [['abnt2', 'ABNT2 (com Ç)', true], ['ansi', 'ANSI (americano)']])}<button id="again">Zerar</button><button id="lock">Capturar tudo em tela cheia</button></div>${status('')}`,
    help: `<ul><li><strong>Anti-ghosting:</strong> segure as teclas que você usa junto, como W, A, Shift, Espaço e R. Se uma não acender, o teclado não aguenta essa combinação.</li><li><strong>Máximo de 6 mais modificadores:</strong> é o limite 6KRO, comum em teclado USB simples. Mais que isso é NKRO.</li><li><strong>Tecla que fica acesa sozinha:</strong> está presa ou com sujeira.</li></ul><p>Tab também é testado. Para navegar pelos botões com o teclado, use Shift + Tab. A tecla Fn não chega ao navegador. Windows, Print Screen e atalhos do sistema só aparecem em alguns casos.</p>`,
  },
  'hz-do-teclado': {
    desc: 'Teste de polling rate do teclado: estime se o seu teclado roda a 125, 250, 500 ou 1000 Hz pelo navegador.',
    title: 'Teste de Hz do teclado', short: 'Hz do teclado', tag: 'Estimativa do polling rate',
    h1: 'Estime os Hz do seu teclado', lead: 'Role os dedos por várias teclas ao mesmo tempo, o mais rápido que conseguir, por uns 15 segundos.',
    body: `<section class="stage center"><p class="big"><span id="hz">--</span> <small>Hz, estimado</small></p>${status('Esprema várias letras juntas para começar.')}<progress id="bar" max="150" value="0" aria-label="Amostras coletadas"></progress></section>
<dl class="facts">${out('samples', 'Intervalos medidos', 0)}${out('ms', 'Menor intervalo típico')}</dl><div class="tools"><button id="again">Zerar</button></div>`,
    help: `<p>Este número é uma estimativa. O navegador só vê a hora em que cada tecla chega, não o sinal do cabo. O teste procura o menor intervalo que se repete e mostra a taxa padrão mais próxima: 125, 250, 500 ou 1000 Hz.</p><p>Teclados de 4000 ou 8000 Hz não dá para confirmar aqui, porque o relógio do navegador e a varredura das teclas não deixam ver diferenças tão pequenas.</p>`,
  },
  microfone: {
    desc: 'Teste de microfone online: veja o volume e o ruído de fundo, grave e ouça sua voz. O áudio não sai do seu navegador.',
    title: 'Teste de microfone', short: 'Microfone', tag: 'Volume, ruído e gravação',
    h1: 'Teste seu microfone', lead: 'Fale normalmente, veja o volume e grave até 15 segundos para ouvir. O áudio fica só no seu navegador.',
    body: `<section class="stage center"><canvas id="scope" class="plot tall" aria-hidden="true"></canvas><div class="meter" aria-hidden="true"><i id="level"></i></div>${status('Microfone desligado.')}<div class="actions"><button id="start" class="btn">Ligar microfone</button><button id="rec" hidden>Gravar</button></div><audio id="play" controls hidden></audio></section>
<dl class="facts">${out('db', 'Volume agora')}${out('peak', 'Pico')}${out('noise', 'Ruído de fundo')}${out('rate', 'Qualidade')}</dl>
<div class="tools"><label for="device">Microfone<select id="device" disabled><option>Ligue para escolher</option></select></label></div>`,
    help: `<ul><li><strong>Volume falando:</strong> picos entre -18 e -6 dB são um bom ponto. Em 0 dB o som estoura.</li><li><strong>Ruído de fundo:</strong> fique quieto alguns segundos. Abaixo de -55 dB é um ambiente silencioso. Acima de -40 dB, seus amigos ouvem o ventilador.</li></ul><p>O teste pede ao navegador o som sem redução de ruído e sem ganho automático. No Discord, os filtros do próprio Discord mudam o resultado.</p>`,
  },
  fone: {
    desc: 'Teste de fone de ouvido online: confira o lado esquerdo e o direito, o grave e o agudo, de 20 a 20.000 Hz.',
    title: 'Teste de fone e caixa de som', short: 'Fone, grave e agudo', tag: 'Esquerdo, direito e frequências',
    h1: 'Teste os lados, o grave e o agudo do fone', lead: 'Comece com o volume do sistema baixo e aumente aos poucos.',
    body: `<section class="stage"><h2>Lados</h2><div class="sides"><button data-pan="-1">Esquerdo</button><button data-pan="0">Os dois</button><button data-pan="1">Direito</button></div>
<h2>Frequência</h2><p class="big mid"><span id="hz">440</span> <small>Hz</small></p><label class="range" for="freq">Mais grave ou mais agudo<input id="freq" type="range" min="0" max="1000" value="447"></label><label class="range" for="vol">Volume do teste<input id="vol" type="range" min="0" max="100" value="20"></label>
<div class="actions"><button id="tone" class="btn">Tocar som</button><button id="sweep">Varrer do grave ao agudo</button></div>${status('Parado.')}</section>`,
    help: `<ul><li><strong>Lado trocado ou mudo:</strong> confira se o fone não está virado, o conector até o fim e o balanço nas configurações de som.</li><li><strong>Grave:</strong> fones gamer costumam tocar bem a partir de 30 ou 40 Hz. Zumbido ou chiado no grave indica peça solta.</li><li><strong>Agudo:</strong> adultos costumam ouvir até uns 15.000 a 17.000 Hz. Não ouvir acima disso é normal. Não aumente o volume para tentar.</li></ul>`,
  },
  controle: {
    desc: 'Teste de controle online: veja botões, gatilhos, vibração e drift do analógico em controles de Xbox, PlayStation e outros.',
    title: 'Teste de controle e drift do analógico', short: 'Botões, analógicos e drift', tag: 'Xbox, PlayStation e outros',
    h1: 'Teste o controle e descubra se tem drift', lead: 'Conecte por cabo ou Bluetooth e aperte qualquer botão para ele aparecer.',
    body: `<section class="stage"><p id="status" class="status" aria-live="polite">Esperando um controle. Aperte qualquer botão nele.</p><div id="pad" hidden><div class="sticks"><figure><canvas id="s0" width="200" height="200" role="img" aria-label="Analógico esquerdo"></canvas><figcaption>Esquerdo <span id="v0"></span></figcaption></figure><figure><canvas id="s1" width="200" height="200" role="img" aria-label="Analógico direito"></canvas><figcaption>Direito <span id="v1"></span></figcaption></figure></div><ul id="btns" class="btns"></ul></div></section>
<div class="tools"><button id="drift">Medir drift</button><button id="vib">Testar vibração</button></div><p id="verdict" class="status" aria-live="polite"></p>`,
    help: `<p>Para medir o drift, solte o controle na mesa e clique em Medir drift. O teste olha os analógicos parados por três segundos.</p><p>Folga pequena é normal e a zona morta do jogo resolve. Se o ponto anda sozinho, aumente a zona morta no jogo, calibre no Windows ou troque o analógico.</p><p>A vibração funciona melhor no Chrome e no Edge.</p>`,
  },
  reacao: {
    desc: 'Teste de tempo de reação online: meça seu reflexo em milissegundos com a média de cinco tentativas.',
    title: 'Teste de tempo de reação', short: 'Tempo de reação', tag: 'Média de 5 tentativas',
    h1: 'Qual é o seu tempo de reação', lead: 'Quando a área ficar verde, clique o mais rápido que puder. São cinco tentativas.',
    body: `<button id="area" class="stage center clicker react"><span id="msg" class="big mid">Clique para começar</span><span id="sub">Vale mouse, toque ou espaço</span></button>
<dl class="facts">${out('last', 'Última')}${out('avg', 'Média')}${out('best', 'Seu recorde')}</dl><ol id="tries" class="tries" aria-label="Tentativas"></ol>`,
    help: `<p>A média das pessoas neste tipo de teste fica perto de 200 a 270 ms. O número inclui o atraso do mouse e do monitor, então a mesma pessoa vai melhor em uma tela de 240 Hz do que em uma de 60 Hz.</p>`,
  },
  mira: {
    desc: 'Treino de mira online: acerte 30 alvos e veja seu tempo por alvo e sua precisão.',
    title: 'Treino de mira', short: 'Treino de mira', tag: '30 alvos contra o relógio',
    h1: 'Treine sua mira', lead: 'Acerte 30 alvos. Um alvo aparece por vez. O tempo começa no primeiro acerto.',
    body: `<div class="tools">${select('size', 'Tamanho do alvo', [[64, 'Grande'], [44, 'Médio', true], [26, 'Pequeno']])}<button id="again">Recomeçar</button></div>
<section id="area" class="stage aim" aria-label="Área de treino"><button id="target" aria-label="Alvo"></button></section>
<dl class="facts">${out('left', 'Faltam', 30)}${out('avg', 'Tempo por alvo')}${out('acc', 'Precisão')}${out('best', 'Seu recorde')}</dl>${status('')}`,
    help: `<p>Tente manter a precisão acima de 90% antes de buscar velocidade. O recorde é separado para cada tamanho de alvo.</p>`,
  },
  'input-lag': {
    desc: 'Teste de input lag: veja o atraso do navegador e aprenda a medir o atraso completo do setup com a câmera lenta do celular.',
    title: 'Teste de input lag', short: 'Input lag', tag: 'Estimativa e medição com celular',
    h1: 'Meça o input lag do seu setup', lead: 'O navegador só enxerga uma parte do atraso. Para ver o caminho inteiro, use a câmera lenta do celular.',
    body: `<section class="split"><div class="stage"><h2>Parte do navegador</h2><button id="area" class="clicker lagbox">Clique aqui 20 vezes</button><dl class="counts">${out('lag', 'Do clique até o quadro pronto')}${out('n', 'Cliques', '0 de 20')}</dl></div>
<div class="stage"><h2>Caminho inteiro, com celular</h2><ol><li>Filme o mouse e o quadro ao lado em câmera lenta.</li><li>Clique no quadro. Ele fica branco.</li><li>No vídeo, conte os quadros entre o dedo apertar e o branco aparecer.</li></ol><div class="tools"><label for="fps">Câmera em FPS<input id="fps" type="number" min="30" max="2000" value="240"></label><label for="fr">Quadros contados<input id="fr" type="number" min="0" max="2000" value="12"></label></div><p class="big mid" aria-live="polite"><span id="total">50</span> <small>ms no total</small></p></div></section>`,
    help: `<p>A primeira medida é o tempo entre o navegador receber o clique e entregar o quadro com a mudança. Ela não inclui o mouse, o cabo nem o tempo de resposta do painel, então serve só para comparar configurações no mesmo PC.</p><p>A medida com celular pega tudo. Com câmera de 240 FPS, a margem de erro é de uns 4 ms por quadro contado errado.</p>`,
  },
  relatorio: {
    desc: 'Descubra a nota do seu PC de 0 a 10 por processador, placa de vídeo e RAM, e monte uma imagem do setup gamer para compartilhar.',
    title: 'Nota do PC e relatório do setup gamer', short: 'Relatório', tag: '', h1: 'Relatório do seu setup',
    lead: 'O que dá para descobrir já vem preenchido. Complete o resto, corrija o que quiser e salve a imagem.',
    body: `<section class="stage import"><div><h2>Puxar o PC completo no Windows</h2><p>O navegador não vê o modelo do processador nem o do monitor. Um arquivo do próprio Windows mostra os dois:</p><ol><li>Aperte Windows + R, digite <kbd>dxdiag</kbd> e dê Enter.</li><li>Clique em Salvar Todas as Informações e guarde o arquivo.</li><li>Escolha o arquivo aqui.</li></ol><p>Ele é lido aqui mesmo. O nome do seu PC e os números de identificação são ignorados.</p></div><div><label class="btn" for="dx">Escolher arquivo do dxdiag</label><input id="dx" type="file" accept=".txt,text/plain" class="vh">${status('')}</div></section>
<form id="form" class="spec" autocomplete="off"></form>
<section class="grade stage" aria-labelledby="gh"><h2 id="gh">Nota do PC</h2><div class="gradein"><p class="big"><span id="total">--</span> <small>de 10</small></p><div><p id="glabel" class="glabel" aria-live="polite">Calculando.</p><p>Conta placa de vídeo, processador e memória. Monitor, mouse e teclado têm nota própria, pelos Hz.</p></div></div>
<div id="why" class="why"></div>
<details><summary>Como a nota é calculada</summary><p>A placa de vídeo vale 50%, o processador 35% e a memória 15%. As notas da placa e do processador comparam a mediana de testes reais do <a href="https://opendata.blender.org/">Blender Open Data</a>, que mede força bruta em renderização 3D. A da memória olha só a quantidade.</p><p>Use como referência entre PCs, não como previsão de FPS. Em jogos, algumas placas AMD e processadores X3D rendem mais do que a nota mostra. </p><p>As notas de monitor, mouse e teclado olham só os Hz que você mediu aqui. Elas não julgam sensor, switch, imagem ou conforto, e não mudam a nota do PC.</p></details></section>
<section class="results"><h2>Resultados dos testes</h2><dl id="res" class="facts"></dl><p id="none" class="note">Nenhum teste feito ainda. Os resultados entram aqui sozinhos conforme você testa.</p></section>
<section><h2>Sua imagem</h2><canvas id="card" class="card" width="1200" height="1200" role="img" aria-label="Prévia do relatório do setup"></canvas><div class="tools"><button id="png" class="btn">Baixar imagem</button><button id="copy">Copiar texto</button><button id="share" hidden>Compartilhar</button><button id="wipe">Apagar tudo</button></div><p id="done" class="status" aria-live="polite"></p></section>`,
  },
};

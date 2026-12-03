/* =====================================================================
   LEBENSART · DISPONIBILIDADE — configuração
   Tudo que muda com frequência fica aqui. O status de cada unidade vem
   da planilha Google (aba "Disponibilidade"); se ela não responder, o
   site usa os dados abaixo (todas disponíveis).
   ===================================================================== */
window.LB = {

  /* Planilha: https://docs.google.com/spreadsheets/d/<ID>/edit
     Precisa estar compartilhada como "Qualquer pessoa com o link: Leitor". */
  sheetId: '1PQBjM8qP9VJ8CPLlHTFqCqQJOx-v0w7sYXo7z_HQcCc',
  sheetTab: 'Disponibilidade',
  refreshSeconds: 60,

  /* contato (site oficial lebensart.com.br) */
  whatsapp: '5531984169929',

  /* ---------- tipologias (book do corretor, pág. 40/44/46) ---------- */
  types: {
    '01': { tipo: '2 suítes', sub: '+ lavabo', area: 81.62, group: 't2' },
    '02': { tipo: '2 suítes', sub: '+ lavabo', area: 97.55, group: 't2' },
    '03': { tipo: '1 suíte',  sub: '+ lavabo', area: 45.05, group: 't1' },
    '04': { tipo: '1 suíte',  sub: '+ lavabo', area: 47.87, group: 't1' },
    '05': { tipo: '2 suítes', sub: '+ lavabo', area: 80.06, group: 't2' },
    '06': { tipo: 'Duplex',   sub: '1 suíte + lavabo', area: 63.71, group: 'dx' },
    '07': { tipo: 'Duplex',   sub: '1 suíte + lavabo', area: 62.99, group: 'dx' },
    'C01': { tipo: 'Cobertura', sub: 'linear', area: 117.90, group: 'cob' },
    'C02': { tipo: 'Cobertura', sub: 'linear', area: 149.64, group: 'cob' },
    'C03': { tipo: 'Cobertura', sub: 'linear', area: 151.90, group: 'cob' }
  },

  /* ---------- unidades diferentes do tipo ----------
     205: "1un – Área Privativa · 2 suítes + lavabo · 213 m²" (book p. 40); é por isso que o tipo 5 tem 13 unidades.
     Não há planta própria: o painel mostra a planta do tipo 5 com um aviso. */
  special: {
    '205': { area: 213, sub: '+ lavabo · área privativa', extra: ['Área', 'privativa'],
             cap: 'Planta do tipo 5. A área privativa externa não aparece nesta planta.' }
  },

  /* ---------- orientação de cada final ----------
     yaw = ângulo da câmera 360 (graus) que aponta para o lado da unidade.
     Calibrado pelo mapa de implantação do tour (norte ≈ 180°). */
  face: {
    '01': { yaw: -56,  label: 'Sudoeste' },
    '02': { yaw: -102, label: 'Noroeste' },
    '03': { yaw: -141, label: 'Norte' },
    '04': { yaw: 140,  label: 'Norte' },
    '05': { yaw: 91,   label: 'Leste' },
    '06': { yaw: 41,   label: 'Sudeste' },
    '07': { yaw: -16,  label: 'Sul' },
    'C01': { yaw: -60, label: 'Sudoeste' },
    'C02': { yaw: -120, label: 'Noroeste' },
    'C03': { yaw: 100, label: 'Leste' }
  },

  /* ---------- fachadas ----------
     Coordenadas em pixels da imagem ORIGINAL (4K). Cada face tem duas
     arestas verticais a e b: [x, y da laje do 2º andar, altura de 1 andar].
     As linhas de laje entre as arestas são retas. cols = colunas de
     unidades na face (x inicial, x final, final). cob = 16º andar. */
  views: [
    {
      id: 'frente', label: 'Frente · finais 01 a 04', turnTxt: 'Ver a frente (01 a 04)',
      callouts: [{ face: 'R', x: 1790, f: 16, text: 'Coberturas lineares · 16º' },
                 { face: 'L', x: 1050, f: 9, text: 'Varandas em todos os ambientes', left: true }],
      img: 'img/fachada-frente.jpg', W: 3177, H: 3999,
      /* versão panorâmica (tela 3440×1440): x' = a·x + tx, y' = a·y + ty */
      wide: { img: 'img/fachada-frente-wide.jpg?v=20261203j', W: 3440, H: 1440, xf: [0.346621, 1174.14, 148.94] },
      box: [250, 120, 2700, 3620],           // recorte exibido (x, y, w, h)
      faces: { L: { a: [850, 2954, 122.2], b: [1588, 2925, 170] },
               R: { a: [1588, 2925, 170],  b: [1962, 2921, 126.5] } },
      /* face L = Rua Sapucaia (04, 03, 02 até a quina); face R = Rua Braúna (02, 01).
         Divisas nos painéis escuros entre unidades (conferido com a PL11 · Elevações). */
      cols: [['L', 850, 1025, '04'], ['L', 1025, 1260, '03'], ['L', 1260, 1588, '02'],
             ['R', 1588, 1820, '02'], ['R', 1820, 1962, '01']],
      cob:  [['L', 850, 1085, 'C03'], ['L', 1085, 1588, 'C02'],
             ['R', 1588, 1770, 'C02'], ['R', 1770, 1962, 'C01']]
    },
    {
      id: 'leste', label: 'Lateral leste · finais 02 a 05', turnTxt: 'Ver a lateral (05)',
      img: 'img/fachada-leste.jpg', W: 3840, H: 2168,
      /* render 172_1 refeita no estilo da imagem da frente (entorno, luz, acabamentos) mantendo a estrutura; 4K; geometria medida em geometry.js */
      wide: { img: 'img/fachada-leste.jpg?v=20261203j', W: 3840, H: 2168, xf: [1, 0, 0] },
      faces: {}, cols: [], cob: []
    },
    {
      id: 'fundos', label: 'Fundos · finais 01, 06 e 07', turnTxt: 'Ver os fundos (06, 07)',
      callouts: [{ face: 'R', x: 2740, f: 9, text: 'Duplex em dois níveis' }],
      img: 'img/fachada-fundos.jpg', W: 3200, H: 4000,
      /* versão panorâmica: render original + laterais ampliadas no Higgsfield (Seedream) */
      wide: { img: 'img/fachada-fundos-wide.jpg?v=20261203j', W: 3383, H: 1440, xf: [0.36, 1051.54, -0.27] },
      box: [1000, 250, 2200, 3650],
      faces: { L: { a: [1680, 3444, 140.5], b: [2292, 3399, 174.8] },
               R: { a: [2292, 3399, 174.8], b: [3200, 3420, 161.9] } },
      cols: [['L', 1680, 2060, '02'], ['L', 2060, 2292, '01'],
             ['R', 2292, 2635, '01'], ['R', 2635, 2836, '07'], ['R', 2836, 3065, '06'], ['R', 3065, 3303, '05']],
      cob:  [['L', 1680, 2000, 'C02'], ['L', 2000, 2292, 'C01'],
             ['R', 2292, 2700, 'C01'], ['R', 2700, 3303, 'C03']]
    }
  ],

  /* ---------- rooftop (17º pavimento · lazer) ----------
     Itens e imagens: book do corretor (p. 35–39), planta de áreas comuns (Rooftop) e renders finais 4K.
     k = altura do coroamento acima da laje do 17º, em múltiplos da altura de um andar (medido em cada foto). */
  rooftop: {
    yaw: 130, alt: 50,   // 130° = vista para o vale (mata e torres ao fundo)
    k: { frente: { L: 0.65, R: 0.65 } },
    /* contorno do topo traçado na foto (px da imagem), da esquerda para a direita */
    top: { fundos: [[1656, 424], [1882, 130], [2113, 284], [2203, 302], [2241, 311]],
           leste:  [[1477, 304], [1666, 130], [2292, 506]] },
    facts: [['7', 'ambientes'], ['Spa', 'sauna e massagem'], ['Vista', 'para o Vale']],
    items: [
      { nome: 'Varanda para o Vale',       img: 'img/rooftop/varanda.webp' },
      { nome: 'Lounge · charutaria',       img: 'img/rooftop/lounge.webp' },
      { nome: 'Espaço gourmet · bar',      img: 'img/rooftop/gourmet.webp' },
      { nome: 'Jogos · bilhar e poker', img: 'img/rooftop/jogos.webp' },
      { nome: 'Spa',                       img: 'img/rooftop/spa.webp' },
      { nome: 'Sauna',                     img: 'img/rooftop/sauna.webp' },
      { nome: 'Massagem',                  img: 'img/rooftop/massagem.webp' }
    ]
  },

  /* ---------- plantas humanizadas por unidade ----------
     Extraídas de "2026 07 PLANTAS APTO.pdf" sem os números/legenda (só a imagem da planta).
     extra = terceiro dado do painel (varandas, conforme a legenda de cada tipo). */
  unitPlans: {
    '01': { img: 'img/plantas/tipo-01.webp', extra: ['3 varandas', 'privativas'] },
    '02': { img: 'img/plantas/tipo-02.webp', extra: ['3 varandas', 'privativas'] },
    '03': { img: 'img/plantas/tipo-03.webp', extra: ['Varanda', 'privativa'] },
    '04': { img: 'img/plantas/tipo-04.webp', extra: ['Varanda', 'privativa'] },
    '05': { img: 'img/plantas/tipo-05.webp', extra: ['2 varandas', 'privativas'] },
    '06': { img: 'img/plantas/tipo-06.webp', extra: ['Varanda', 'privativa'], cap: 'À esquerda, sala e cozinha · à direita, a suíte' },
    '07': { img: 'img/plantas/tipo-07.webp', extra: ['Varanda', 'privativa'], cap: 'À esquerda, sala e cozinha · à direita, a suíte' }
  },

  /* ---------- coberturas: planta do pavimento e posição do marcador (% da imagem) ---------- */
  plans: {
    impar:     { img: 'img/planta-impar.jpg',     cap: 'Pavimentos 3, 5, 7, 9, 11, 13 e 15' },
    par:       { img: 'img/planta-par.jpg',       cap: 'Pavimentos 2, 4, 6, 8, 10, 12 e 14' },
    cobertura: { img: 'img/planta-cobertura.jpg', cap: 'Cobertura · 16º pavimento' }
  },
  pins: {
    '01': [31.3, 66.3], '02': [24.3, 32.3], '03': [39.0, 24.7], '04': [62.5, 24.7],
    '05': [73.3, 43.2], '06': [59.4, 63.2], '07': [47.3, 63.2],
    'C01': [32.4, 64.4], 'C02': [37.0, 34.3], 'C03': [71.8, 45.3]
  },

  /* mapa-chave (contorno das unidades sobre a implantação, norte para cima) */
  keymap: {
    '02': '893,325 1076,310 1080,420 1118,445 1120,462 1060,466 958,503',
    '03': '1078,310 1210,297 1212,378 1140,385 1140,440 1105,440 1082,420',
    '04': '1212,296 1343,292 1345,410 1278,404 1290,376 1212,378',
    '05': '1348,327 1443,324 1457,535 1350,543 1346,455 1320,450 1320,428 1345,422',
    '06': '1240,495 1297,488 1298,455 1340,458 1350,570 1243,577',
    '07': '1122,488 1155,485 1158,497 1240,495 1242,577 1210,578 1125,612 1108,602 1150,585',
    '01': '960,505 1060,467 1120,462 1122,488 1150,585 1108,602 1105,628 1045,652 1030,650 1020,635',
    core: '1140,385 1290,376 1278,404 1278,425 1320,428 1320,452 1298,455 1297,488 1158,497 1155,485 1122,485 1122,440 1140,440'
  }
};

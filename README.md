# Lebensart · Disponibilidade

Site estático (HTML + CSS + JS, sem build). Fachada interativa com as 87 unidades, giro entre frente e fundos, gaveta "Explorar a torre" e, ao clicar numa unidade, a vista real 360° do andar (panorâmicas de drone do Tour 360), já virada para o lado da unidade.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | estrutura das duas telas (fachada e andar) |
| `style.css` | visual |
| `app.js` | lógica: fachada, filtros, gaveta, leitor 360 (WebGL), leitura da planilha |
| `config.js` | **tudo que se ajusta**: ID da planilha, WhatsApp, tipologias, orientação de cada final, geometria das fachadas, marcadores das plantas |
| `img/fachada-frente-wide.jpg` | tela 3440×1440 (frente, finais 01–04) |
| `img/fachada-fundos-wide.jpg` | render FACHADA_03 ampliada para 21:9; prédio no comprimento real, laterais geradas no Higgsfield |
| `img/planta-*.jpg` | plantas do book do corretor (págs. 44–46) |
| `pano/pano_N.webp` | panorâmicas 360 do 2º ao 16º andar (+ rooftop e aérea) |

## Planilha (status)

[Lebensart · Disponibilidade](https://docs.google.com/spreadsheets/d/1PQBjM8qP9VJ8CPLlHTFqCqQJOx-v0w7sYXo7z_HQcCc/edit), aba **Disponibilidade**.

- Coluna **Status**: `Disponível`, `Reservado` ou `Vendido` (lista suspensa).
- Coluna **Valor (R$)**: opcional; se preenchida, aparece no cartão e no painel.
- Coluna **Observação**: aparece no painel da unidade.
- O site relê a planilha a cada 60 s.
- **Para o site conseguir ler**, a planilha precisa estar em *Compartilhar → Qualquer pessoa com o link → Leitor*. Sem isso, o site mostra "tabela de referência" e usa todas as unidades como disponíveis.

## Rodar localmente

```powershell
python -m http.server 8765 --directory "C:\Users\Usuario\Documents\_CLAUDE\LEBENSART\disponibilidade"
```

Abrir http://localhost:8765. (Abrir o `index.html` direto pelo Explorer não carrega as panorâmicas.)

## Publicar

Qualquer hospedagem estática serve (Railway, Netlify, Vercel, GitHub Pages): suba a pasta inteira.

## Premissas a confirmar

- **Duplex 06/07**: numerados pelo andar da sala (ímpar): 306/307 … 1506/1507, com a suíte no andar de baixo (2º, 4º … 14º).
- **2º pavimento**: o book lista as plantas tipo só a partir do 4º (pares) e 3º (ímpares), e cita uma unidade de "Área privativa 213 m²". Aqui o 2º usa as mesmas áreas do tipo. Ajuste na planilha e em `config.js` se for diferente.
- **Coberturas (16º)**: divisão 1601/1602/1603 na fachada é aproximada.
- **Fundos**: a render original vai até o final 06; o trecho do 05 até a empena foi prolongado a partir da própria render, e céu/árvores das laterais vêm do Higgsfield (Seedream + inpaint Nano Banana).
- **Orientação da vista 360**: calibrada pelo mapa de implantação do tour (norte ≈ 180°). Ajuste `face.yaw` em `config.js` se algum lado estiver girado.

## Ao trocar imagens ou código

Os arquivos são servidos com cache de 10 min. Depois de trocar uma imagem ou o `app.js`/`config.js`/`style.css`, aumente a versão `?v=` no `index.html` e nos caminhos `wide.img` do `config.js` para o navegador buscar a versão nova.

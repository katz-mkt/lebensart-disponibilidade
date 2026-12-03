# Lebensart · Disponibilidade

Site estático (HTML + CSS + JS, sem build). Fachada interativa com as 87 unidades e o rooftop, giro entre frente, lateral leste e fundos e, ao clicar numa unidade, a vista real 360° do andar (panorâmicas de drone do Tour 360), já virada para o lado da unidade, com a planta humanizada no painel. O rooftop abre a vista do topo com o lazer no painel.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | estrutura das duas telas (fachada e andar) |
| `style.css` | visual |
| `app.js` | lógica: fachada, filtros, gaveta, leitor 360 (WebGL), leitura da planilha |
| `config.js` | **tudo que se ajusta**: ID da planilha, WhatsApp, tipologias, orientação de cada final, imagens das fachadas, plantas por tipo, rooftop (itens de lazer, contorno, direção da vista) |
| `geometry.js` | linhas das lajes medidas em cada foto (polígonos das unidades) |
| `img/fachada-frente-wide.jpg` | tela 3440×1440 (frente, finais 01–04) |
| `img/fachada-fundos-wide.jpg` | render FACHADA_03 ampliada para 21:9; prédio no comprimento real, laterais geradas no Higgsfield |
| `img/fachada-leste.jpg` | lateral leste (final 05), render no estilo das outras duas |
| `img/plantas/tipo-0N.webp` | plantas humanizadas por tipo, do PDF "2026 07 PLANTAS APTO" (sem a numeração) |
| `img/planta-cobertura.jpg` | planta do 16º (coberturas), do book do corretor |
| `img/rooftop/*.webp` | renders finais do lazer do rooftop |
| `img/og-lebensart.jpg`, `img/favicon.png` | prévia ao compartilhar o link e ícone da aba |
| `pano/pano_N.webp` | panorâmicas 360 do 2º ao 16º andar (+ rooftop e aérea) |

## Planilha (status)

[Lebensart · Disponibilidade](https://docs.google.com/spreadsheets/d/1PQBjM8qP9VJ8CPLlHTFqCqQJOx-v0w7sYXo7z_HQcCc/edit), aba **Disponibilidade**.

- Coluna **Status**: `Disponível`, `Reservado`, `Vendido` ou `Indisponível` (lista suspensa).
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

Endereço atual: **https://katz-mkt.github.io/lebensart-disponibilidade/** (GitHub Pages, repositório katz-mkt/lebensart-disponibilidade; commit + push na branch main publica em ~1 min).

Quando for para **lebensart.com.br/disponibilidade/** (pasta `public_html/disponibilidade/` na Hostinger, ao lado do WordPress), troque antes `og:url` e `og:image` no `index.html` para o endereço novo e siga:

1. hPanel → Sites → lebensart.com.br → **Gerenciador de arquivos** → `public_html`.
2. Criar a pasta `disponibilidade` (se ainda não existir) e entrar nela.
3. Enviar o `lebensart-disponibilidade-site.zip` e **Extrair** ali mesmo. O `index.html` precisa ficar direto em `public_html/disponibilidade/`.
4. Apagar o .zip do servidor e abrir https://lebensart.com.br/disponibilidade/.

Para atualizar depois: subir só os arquivos alterados (e aumentar o `?v=`). Mudanças de status/valor são só na planilha.

## Premissas (confirmadas pelo cliente em 03/12/2026)

- **Duplex 06/07**: numerados pelo andar da sala (ímpar): 306/307 … 1506/1507, com a suíte no andar de baixo (2º, 4º … 14º).
- **2º pavimento**: o book lista as plantas tipo só a partir do 4º (pares) e 3º (ímpares), e cita uma unidade de "Área privativa 213 m²". Aqui o 2º usa as mesmas áreas do tipo. Ajuste na planilha e em `config.js` se for diferente.
- **Coberturas (16º)**: divisão 1601/1602/1603 na fachada é aproximada.
- **Fundos**: a render original vai até o final 06; o trecho do 05 até a empena foi prolongado a partir da própria render, e céu/árvores das laterais vêm do Higgsfield (Seedream + inpaint Nano Banana).
- **Orientação da vista 360**: calibrada pelo mapa de implantação do tour (norte ≈ 180°). Ajuste `face.yaw` em `config.js` se algum lado estiver girado.

## Ao trocar imagens ou código

Os arquivos são servidos com cache de 10 min. Depois de trocar uma imagem ou o `app.js`/`config.js`/`style.css`, aumente a versão `?v=` no `index.html` e nos caminhos `wide.img` do `config.js` para o navegador buscar a versão nova.

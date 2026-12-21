# Orthogonal ⊥

Aplicação web **100% client-side, anônima e estática** (HTML5, CSS3 e JavaScript ES6 puro, zero build) para mapeamento vetorial de interesses vocacionais, estilo de trabalho e âncoras de carreira em tecnologia.

> O nome **Orthogonal** traduz a proposta científica e visual do instrumento: medir dimensões **independentes entre si** ($\perp$), evitando o erro clássico de forçar áreas distintas a somarem 100%.

---

## Principais recursos (v1.0)

- **Dois modos de profundidade:** Modo Rápido (**36 itens** — 3 por dimensão) e Modo Completo (**60 itens** — 5 por dimensão), com ordem determinística intercalada sem duas perguntas seguidas da mesma dimensão.
- **Modal "Sobre esta pergunta":** toda afirmação conta com contraste objetivo no *mesmo cenário prático* (**Se você concorda**, **Se você discorda** e **Vale lembrar**), tornando o teste acessível para iniciantes e rigoroso para profissionais.
- **Modelo psicométrico de 12 dimensões:**
  - **6 Interesses Independentes (`D01–D06`, escala 0 a 100):** Sistemas & Lógica, Interface & Produto, Dados & IA, Infra & Baixo Nível, Segurança & Qualidade, Pessoas & Negócio.
  - **6 Eixos Ortogonais (`E01–E06`, escala -100 a +100):** Abstração ⊥ Prática, Especialista ⊥ Generalista, Estrutura ⊥ Exploração, Autonomia ⊥ Colaboração, IC ⊥ Gestão, Estabilidade ⊥ Risco.
- **Dashboard de Resultados completo:** Arquétipo Principal, Figura da Computação mais próxima, **Bússola Ortogonal 2D (Prediger)** em SVG, Desvio Distintivo e **Top 5 especialidades compatíveis** com alinhamentos e possíveis fontes de atrito.
- **Catálogo explorável (`#/catalog`):** 25 especialidades técnicas (com códigos O*NET, RIASEC, CC2020 e SFIA 9), 8 arquétipos e 12 figuras históricas/contemporâneas da computação.
- **Comparador de dois perfis por link (`#/compare`):** sobreposição vetorial na Bússola 2D e nos 12 eixos via token Base64url compacto de 18 caracteres.
- **Histórico local (`#/history`):** persistência exclusiva em `localStorage` (máx. 50 registros) com retomada automática de rascunho, edição de rótulo, seleção para comparação e limpeza total.
- **Exportação de Card PNG (`1080×1350`):** gerador nativo em HTML5 `<canvas>` 2D, 100% offline.
- **Arquitetura i18n desacoplada:** parâmetros numéricos invariantes em `data/core/*.json` e textos em `data/i18n/<locale>/*.json`.

---

## Como rodar localmente

Por usar módulos ES6 e `fetch('./data/...')`, sirva a pasta por um servidor HTTP estático (ex.: Node.js ou Python):

```bash
# Opção 1: Python
python -m http.server 8080

# Opção 2: Node.js (npx)
npx serve -l 8080 .
```

Depois acesse `http://localhost:8080/`.

---

## Testes e validação psicométrica

Zero dependências npm — os testes rodam diretamente com Node.js:

```bash
node --test tests/unit-core.mjs
node tests/validate-data.mjs
node tests/validate-psychometrics.mjs
```

Os scripts verificam:
1. Precisão matemática de `scoring.js`, `matching.js`, `compass.js` e `codec.js` (erro máximo de round-trip `<= 0.5` ponto).
2. Integridade 1:1 entre `data/core/*` e `data/i18n/pt-BR/*` e balanceamento obrigatório (`3 quick`, `2 full`, `2 reverse` por dimensão).
3. Separação vetorial (`cos <= 0.96` em todos os 300 pares de carreiras), alcançabilidade determinística (**25/25** carreiras, **8/8** arquétipos e **12/12** figuras) e distribuição Monte Carlo de 10.000 perfis.

---

## Como adicionar um novo idioma (i18n)

1. Duplique a pasta `data/i18n/pt-BR/` para o código desejado (ex.: `data/i18n/en-US/`).
2. Traduza os valores dos arquivos mantendo **todas as chaves** (`D01..E06`, `Q01..Q60`, slugs das 25 carreiras, 8 arquétipos e 12 figuras) intactas.
3. Os vetores matemáticos em `data/core/` permanecem inalterados e compatíveis entre idiomas.

---

## Bases científicas e taxonomias

- RIASEC / O*NET (Holland, 1997)
- Mapa Bidimensional de Prediger (1982)
- Big Five (OCEAN)
- Âncoras de Carreira de Schein (1990)
- ACM/IEEE CC2020 & SFIA 9

> **Privacidade:** o Orthogonal não possui backend, banco de dados, cookies ou rastreadores. Todo o cálculo ocorre localmente no navegador e o link compartilhável contém apenas as 12 pontuações numéricas codificadas em Base64url.

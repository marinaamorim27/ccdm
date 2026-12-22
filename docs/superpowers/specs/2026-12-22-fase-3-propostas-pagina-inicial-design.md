# Fase 3 — Sistema de design e duas propostas da página inicial

Aprovado pela direção a 22/12/2026.

## Intenção
Quem chega ao site percebe logo o que o CCDM faz e o que vem a seguir (jogo, evento, inscrição), com uma
identidade própria e reconhecível, sem aspeto de modelo genérico. A direção escolhe uma de duas direções
visuais antes de se fazerem as restantes páginas públicas.

## Factos confirmados
- Emblema: figura em X preta, coroa de louros, bola e livro e "CCDM" em vermelho (≈ #D82024 / #202020).
- Equipamento oficial **vermelho e preto**. O branco e cinzento às riscas é o segundo equipamento.
- Três fotografias autorizadas para publicação: ténis de mesa (vertical), futebol com o n.º 22 (horizontal),
  lance de futebol com a bola no ar (vertical). Não há mais fotografias por agora.

## Objetivos
- Tokens partilhados (cor, tipografia, espaçamento, filetes) e componentes de base.
- Duas propostas completas da página inicial, em computador e telemóvel:
  - **A — "Cartaz"**: fundo preto, vermelho forte, títulos grandes e estreitos, datas como num cartaz de
    jogo, a fotografia horizontal do futebol a ocupar o topo.
  - **B — "Jornal da terra"**: fundo claro quente, títulos com serifa, colunas e filetes finos, vermelho só
    como acento, fotografias enquadradas como num jornal.
- Secções, por esta ordem: destaque (próximo evento ou última notícia), atividades com estado visível,
  agenda, notícias, convite a ser sócio, contactos. Inclui o cabeçalho com menu móvel e o rodapé.
- Capturas de ecrã das duas propostas (computador e telemóvel) para a direção escolher.

## Fora do âmbito
- Restantes páginas públicas (só depois da escolha).
- Ligação à base de dados para os conteúdos (Fase 6). As propostas usam dados de exemplo passados por props.

## Anti-objetivos
- Conteúdos inventados apresentados como reais: os exemplos ficam numa rota de pré-visualização
  (`/propostas/a`, `/propostas/b`), com `noindex`, aviso visível "Exemplo" e sem ligação a partir do site,
  apagada depois da escolha.
- Atividades planeadas mostradas como se já estivessem a funcionar.
- Novo logótipo ou alteração do emblema.
- Aspeto de modelo genérico: cartões com sombra, cantos muito redondos, botões em cápsula, gradientes.
- Fontes ou imagens de servidores externos.

## Restrições
- Next.js 16 (Cache Components), Tailwind 4, pt-PT, WCAG AA (contraste ≥ 4,5:1 no texto normal), foco visível,
  `prefers-reduced-motion`.
- Fotografias com pessoas identificáveis fora do repositório público até ele ficar privado (D9). Para as
  propostas, as imagens são servidas a partir de uma pasta ignorada pelo git, sem metadados EXIF.
- Os componentes recebem os conteúdos por props, para a Fase 6 só trocar a origem dos dados.

## Abordagens consideradas
1. **Páginas reais em Next.js com o sistema de design partilhado** (escolhida): a proposta escolhida torna-se
   diretamente a página inicial, sem trabalho repetido.
2. Maquetas estáticas (imagens ou outra ferramenta): mais rápidas de variar, mas obrigam a refazer tudo e não
   provam o comportamento em telemóvel.
3. Uma única proposta: menos trabalho, mas contraria o plano aprovado de escolher entre duas.

## Decisões deixadas a quem constrói
Escolha concreta das fontes (licença aberta, alojadas localmente), escala tipográfica, grelha e pormenores de
composição de cada proposta.

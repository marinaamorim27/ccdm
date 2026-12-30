# Painel: páginas de edição mais claras e rápidas

Desenho aprovado a 29 de dezembro de 2026, a partir de maquetas.

## Porquê

Editar era confuso e lento: todos os campos com o mesmo peso numa só coluna, a barra de gravar por
cima do que se escreve, a página de uma atividade com cinco assuntos seguidos e um menu de 15
entradas sem grupos.

## O que muda

1. **Gravar sempre no mesmo sítio:** barra em cima no computador, em baixo no telemóvel.
2. **Duas colunas no computador:** o que se escreve à esquerda; fotografia, atividade e destaque à direita.
3. **«Mais opções»** (fechado): resumo, endereço, agendar, retirar do site e eliminar. Abre sozinho
   quando há lá um erro.
4. **Eventos:** data e hora à vista; fim, vários dias e dia inteiro atrás de um botão (aberto se já
   houver valores). Um só campo de local, com «Outro local» para escrever.
5. **Atividades** por separadores: Informação, Equipa e jogadores, Horários, Responsáveis, Página no site.
6. **Galerias:** fotografias primeiro, dados ao lado.
7. **Menu por grupos:** Publicar, Clube, Site, Gestão.

Não muda: o site público, as cores, a base de dados, as permissões e as Server Actions.

## Abordagens

- Só reordenar a coluna atual: rápido, mas a página continuava comprida.
- Assistente passo a passo: bom para criar, lento para corrigir uma coisa.
- **Escolhida:** moldura comum com barra e duas colunas, usada por todos os formulários.

## Etapas (cada uma testada e mostrada antes de publicar)

1. Menu, moldura comum (`editor-frame.tsx`), eventos e notícias.
2. Atividades e galerias.
3. Páginas, resultados, pessoas, locais e fotografias.

## Casos a não perder

- Um evento com local da lista **e** local escrito mantém os dois.
- Um evento com fim ou dia inteiro abre com esses campos à vista; nada se apaga por estar escondido.
- Um erro num campo de «Mais opções» tem de se ver.
- Um título muito comprido não empurra os botões para fora do ecrã (360 px).
- «Eliminar» só aparece a quem pode, e o servidor continua a verificar.

# Fase 5, parte 4 — Páginas, contactos, mensagens e histórico (desenho)

Aprovado pela utilizadora a 22/12/2026 ("parece bem"), com a opção "só as cinco páginas".

## Intenção

A Direção passa a gerir no painel o que ainda só se mudava na base de dados:
- os textos institucionais do site (história, missão, instalações, privacidade, apresentação);
- os contactos do clube;
- as mensagens que chegam pelo formulário de contacto;
- e passa a ver o histórico de quem alterou o quê e quando.

A informação ainda não confirmada (morada, telefones, emails oficiais, história) continua "pendente" no site
até a Direção a escrever. O painel não traz nenhum texto institucional escrito por nós.

## Objetivos

1. **Páginas:** editar e publicar as cinco páginas fixas que o site já usa.
2. **Contactos:** criar, editar, ordenar, esconder e eliminar as linhas de contacto.
3. **Mensagens:** ler, marcar o estado, responder por email e eliminar. As mensagens com mais de 12 meses
   são eliminadas automaticamente (decisão D8).
4. **Histórico:** consultar o registo de alterações em português claro, sem termos técnicos.

## Não-objetivos

- Criar páginas novas, novos endereços ou mudar o menu do site.
- Aviso por email quando chega uma mensagem (Fase 6, precisa do Resend).
- Responder a mensagens de dentro do painel (o botão abre o programa de email da Direção).
- Pré-visualização de rascunhos e SEO avançado (Fase 6).
- Apagar ou editar o histórico. Prazo de conservação do histórico.
- Utilizadores e convites (parte 5).

## Anti-objetivos (falhou, mesmo que funcione)

- Um editor que consiga ler mensagens, ver o histórico ou alterar páginas e contactos, mesmo com pedidos
  forjados.
- Dados pessoais das mensagens (nome, email, telefone, texto) no histórico ou em qualquer página pública.
- Nomes de colunas, identificadores ou JSON à vista no histórico.
- Uma mensagem marcada como lida só porque o browser fez um pedido antecipado (*prefetch*) da página.
- Uma ligação de contacto que não funcione (por exemplo, `tel:` com letras ou um URL sem `https://`).

## Restrições

- As do projeto (AGENTS.md): pt-PT, três camadas de autorização, nada de conteúdo institucional nos
  componentes, sem o cliente admin.
- **Permissões (matriz 2.6 e RLS já existente):** as quatro secções são só da Direção. O menu mostra-as só à
  Direção; cada página chama `requireStaff("direcao")`; cada ação chama `actionGuard("direcao")`; o RLS já
  recusa o resto.
- **Base de dados:** as tabelas `pages`, `contact_information`, `contact_messages` e `audit_logs` já
  existem, com RLS e com o histórico automático. A única migração nova é a eliminação automática das
  mensagens.
- **Cache:** gravar uma página invalida `pages` e `page:<chave>`; gravar contactos invalida `contacts`.
  As mensagens e o histórico não aparecem no site.
- Larguras de 360 px sem deslocação horizontal.

## Abordagens consideradas

**Páginas — escolha: só as cinco fixas.** A alternativa (páginas novas com endereço próprio) obrigava a
rotas públicas novas e a decidir o menu, e mexia na estrutura do site sem necessidade.

**Eliminação das mensagens — escolha: tarefa diária na base de dados (`pg_cron`).** Alternativas:
- deixar para a Fase 6 (tarefa agendada do alojamento): o prazo D8 ficaria sem cumprir até lá;
- botão manual "Eliminar antigas": depende de alguém se lembrar.

A tarefa na base de dados corre mesmo que o site esteja parado e testa-se com pgTAP chamando a função.

**Histórico — escolha: dicionário de nomes em português.** Cada tabela e cada campo têm um nome legível;
os valores técnicos (identificadores) aparecem como "alterado". A alternativa de mostrar o JSON tal como está
viola um anti-objetivo.

## Desenho

### Menu

Depois de "Direção", só para a Direção: **Páginas**, **Contactos**, **Mensagens**, **Histórico**.
No início do painel, a Direção vê "N mensagens novas" com ligação para a caixa de entrada (só se N > 0).

### 1. Páginas (`/admin/paginas`)

As cinco chaves e onde aparecem (textos de interface, não institucionais):

| Chave | Nome no painel | Onde aparece no site |
|---|---|---|
| `historia` | História | Sobre o CCDM |
| `missao` | Missão | Sobre o CCDM |
| `instalacoes` | Instalações | Sobre o CCDM |
| `privacidade` | Política de privacidade | Página "Privacidade" |
| `apresentacao` | Apresentação | Página inicial, quando não há eventos nem notícias |

- **Lista:** as cinco, sempre por esta ordem, com o estado: "Publicada", "Rascunho", "Agendada" ou
  "Ainda não escrita" (quando não há linha na base de dados).
- **Página de edição (`/admin/paginas/<chave>`):** uma chave fora da lista dá 404.
  - campos: título, resumo (até 300), texto (o editor de texto rico das notícias), fotografia
    (`PhotoPicker`) e, em "Mais opções", título e descrição para pesquisa (70/160);
  - os botões de publicação das notícias (`PublishControls`): Guardar, Publicar, Agendar, Retirar do site;
  - a primeira gravação de uma página "ainda não escrita" cria a linha com essa chave;
  - não há eliminar: "Retirar do site" volta ao estado "pendente" no site;
  - ao gravar: `syncMediaVisibility` da fotografia antiga e nova, e invalidação de `pages` e `page:<chave>`.

### 2. Contactos (`/admin/contactos`)

- **Lista** pela ordem do site, com Subir e Descer, cada linha com "Editar" no próprio sítio
  (`InlineEditor`), "Escondido do site" quando não é público, e "Eliminar" com confirmação.
- **Formulário (novo e editar):**
  - Tipo: Email, Telefone, Morada, Rede social, Horário, Outro;
  - Nome (até 80), por exemplo "Secretaria";
  - Valor (até 300);
  - Ligação (até 500), só para Rede social (obrigatória) e Outro (opcional), sempre `https://`;
  - "Mostrar no site" (ligado por omissão).
- **Ligação gerada no servidor:**
  - Email: o valor tem de ser um email válido; ligação `mailto:<valor>`;
  - Telefone: só algarismos, espaços e um `+` inicial; ligação `tel:` sem espaços;
  - Morada e Horário: sem ligação;
  - Rede social e Outro: a ligação escrita, validada como `https://`.
- Mensagens de erro junto ao campo. Gravar invalida `contacts`.

### 3. Mensagens (`/admin/mensagens`)

- **Caixa de entrada:** as mais recentes primeiro, 30 por página, filtros por estado (Novas, Lidas,
  Respondidas, Arquivadas, Todas exceto arquivadas — por omissão) e por assunto (os de `SUBJECTS`).
  Cada linha: nome, assunto, início da mensagem (uma linha), data e estado; as novas a negrito.
- **Mensagem (`/admin/mensagens/<id>`):**
  - nome, email (ligação `mailto:`), telefone (ligação `tel:`), assunto, data, consentimento e o texto
    completo (texto simples, sem HTML);
  - abrir uma mensagem "Nova" marca-a como "Lida": um componente de cliente chama a ação `markMessageRead`
    uma vez depois de a página aparecer (nunca durante a renderização no servidor, por causa do
    *prefetch*);
  - "Responder por email" abre `mailto:` com o assunto "Re: <assunto>";
  - botões "Marcar como respondida", "Arquivar" e "Marcar como nova"; cada mudança grava quem tratou e
    quando (`handled_by`, `handled_at`) a partir de "Respondida"; voltar a "Nova" ou "Lida" limpa esses
    dois campos (decisão de quem desenhou);
  - "Eliminar" com confirmação.
- Uma nota fixa na página: "As mensagens são eliminadas automaticamente 12 meses depois de chegarem."
- **Eliminação automática:** migração com `pg_cron`, que corre todos os dias às 03:15 (hora UTC), e uma
  função `private.purge_old_contact_messages()` que apaga as mensagens com `created_at` anterior a
  12 meses e devolve quantas apagou. A função não é executável por `anon` nem `authenticated`.

### 4. Histórico (`/admin/historico`)

- Só leitura, os mais recentes primeiro, 50 por página.
- Filtros: pessoa (perfis da equipa e "Sistema" para alterações automáticas) e tipo de conteúdo.
- Cada linha: data e hora (Lisboa), pessoa (nome ou "Sistema"), ação e conteúdo, por exemplo
  "Maria Silva publicou a notícia «Festa de Natal»".
  - Ações: criou, alterou, eliminou, publicou, retirou do site, mudou a função de.
  - Tipos: notícia, evento, galeria, fotografia da galeria, fotografia, atividade, equipa, horário,
    responsável, resultado, pessoa, membro da direção, local, programa, página, contacto, mensagem, perfil.
- "Ver o que mudou" abre a lista de campos alterados com nomes em português:
  - valores simples (texto curto, datas, números, sim/não, estados) mostram "antes → depois", formatados;
  - texto rico, identificadores e campos não traduzidos mostram só "alterado";
  - nas mensagens nunca há valores pessoais (a base de dados já os esconde).
- Quando o conteúdo ainda existe e tem página no painel, o nome é uma ligação para ela.
- O dicionário de nomes vive num módulo próprio; um teste unitário garante que todas as tabelas com
  histórico têm nome e que os campos mais comuns têm tradução.

## Testes (resumo)

- **Unitários:** esquemas dos contactos (ligações geradas e recusadas), das páginas e das mensagens;
  dicionário e formatação do histórico; lista das cinco páginas.
- **pgTAP:** a função de eliminação apaga só as mensagens com mais de 12 meses; um editor não lê mensagens
  nem histórico e não altera páginas nem contactos; `anon` não executa a função.
- **Integração:** eliminação automática com dados reais; o histórico de uma alteração de mensagem não tem
  dados pessoais.
- **e2e (desktop, com limpeza só dos próprios dados):**
  - Direção escreve e publica a Missão e ela aparece em "Sobre";
  - Direção cria um contacto de telefone, ordena-o, esconde-o e ele desaparece de "Contactos";
  - uma mensagem enviada pelo formulário aparece como nova, fica lida ao abrir e pode ser arquivada;
  - o histórico mostra a publicação da página em português;
  - um editor não vê as quatro secções e os envios forçados (gravar página, gravar contacto, ler/alterar
    mensagem) são recusados, com a Direção como controlo;
  - 360 px sem deslocação horizontal em todas as listas.

## O que fica para quem constrói

- O desenho exato das listas, seguindo o padrão das partes anteriores.
- A forma do resumo de uma linha da mensagem (corte por caracteres).
- Os nomes em português dos campos menos comuns do histórico (com "alterado" como recurso).

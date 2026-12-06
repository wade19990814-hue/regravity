<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Ícone do Regravity">
  <h1>Regravity</h1>
  <p><em>O Antigravity decola; o Regravity traz tudo de volta para o seu idioma e controle.</em></p>
  <p>O utilitário portátil Regravity aprimora o <strong>Google Antigravity</strong> no Windows com 18 pacotes de tradução, métricas da sessão e cotas, controle de esforço de raciocínio, barra de status flutuante, gestão de uso e arquivo de sessões locais, troca de contas Google e modelos do ChatGPT ou compatíveis com OpenAI. A janela de configurações suporta 19 idiomas.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Baixar a versão mais recente do Regravity para Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Versões no GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.38.0_tested-18181B?style=flat" alt="Testado com Antigravity App 2.38.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Licença MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <strong>Português (Brasil)</strong> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Janela de configurações do Regravity mostrando o Antigravity v2.37.0, a barra lateral de navegação e o chinês simplificado selecionado">
  </a>
  <br>
  <sub>Janela de configuração do Regravity com o Antigravity 2.37.0.</sub>
</p>

## O que está incluído

- **18 pacotes de tradução, sem tocar nos seus chats** — Traduz configurações, controles do chat, menus de modelos, menus nativos e avisos de encerramento (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`) sem alterar suas mensagens ou entradas.
- **Métricas de sessão e cotas de modelos** *(opcional)* — Adiciona uma pílula adaptável ao lado do seletor de modelos (mostra cotas ativas e velocidade de streaming em telas largas, ou apenas o anel pelo botão do painel) com uso de contexto, velocidade de streaming e total, acertos de cache, tempo até o primeiro token e horários de redefinição.
- **Controle de esforço de raciocínio** *(opcional)* — Integra um controle deslizante em cápsula no seletor de modelos para modelos compatíveis.
- **Barra de status flutuante** *(opcional)* — Exibe uma barra compacta sempre no topo enquanto o Antigravity está em segundo plano para conversas em execução, aguardando aprovação, concluídas e com erro. Clique em qualquer linha para voltar direto à conversa, recolha-a em uma minipílula ou ajuste opacidade, fixação, visibilidade em primeiro plano e alerta sonoro no próprio painel.
- **Recuperação de contexto após compactação** *(opcional)* — Registra um hook nativo `PreInvocation` do Antigravity para restaurar objetivos principais e arquivos ativos após compactação de conversas longas (efeito imediato sem modificar o cliente).
- **Uso de sessões e arquivo de sessões locais** *(integrado, somente leitura)* — Confira totais de tokens, taxas de acertos do cache, mapa de calor de atividade e tendências diárias em **Uso de sessões**, ou pesquise, agrupe por projeto, leia (com blocos de raciocínio recolhíveis e ocultação de ferramentas em um clique), adicione favoritos com notas, exporte em Markdown e limpe conversas antigas para a Lixeira em **Sessões**.
- **Provedores e modelos** *(opcional)* — Troca de contas Google com histórico local compartilhado e visualização do nível de assinatura (`FREE` / `PRO` / `ULTRA`) e cotas restantes de cada conta direto no Regravity; use modelos de assinatura do ChatGPT (com modo rápido) ou conecte serviços personalizados compatíveis com OpenAI no chat e como executores do Orchestrator.
- **Teste de rede** *(integrado, sob demanda)* — Detecta proxies do sistema/ambiente e adaptadores TUN, verifica saídas IPv4/IPv6 e conflitos de região, testa serviços de IA (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub e serviços personalizados) ou teste completo com streaming, além de teste de velocidade e relatório oculto.
- **Modular e reversível byte a byte** — Cada recurso funciona separadamente e também com a interface original em inglês. Restaure a versão oficial a partir de um backup íntegro da mesma versão do Antigravity quando quiser.

## Início rápido

> [!TIP]
> Os rótulos em chinês entre parênteses correspondem à captura de tela.

Escolha o idioma da ferramenta na parte inferior esquerda da barra lateral; o botão **Ocultar dados das contas** (`隐私打码`) logo acima oculta informações sensíveis em todas as telas para capturas de tela, e em **Configurações** (`设置`) você pode alternar **Aparência** (`外观主题`) entre **Sistema**, **Claro** e **Escuro**.

### Aplicar configurações

1. Abra `regravity.exe`. Se a pasta detectada estiver incorreta, clique em **Alterar local** (`更改位置`) e selecione a pasta com `Antigravity.exe`.
2. Escolha um idioma em **Idioma** (`界面语言`) ou mantenha **English** se quiser apenas os recursos opcionais.
3. Abra **Recursos** (`功能增强`) na barra lateral esquerda para ativar **Métricas da sessão** (`会话指标`), **Controle de esforço de raciocínio** (`思考强度滑块`), **Barra de status flutuante** (`悬浮状态条`) ou **Recuperação de contexto após compactação** (`上下文压缩后自动恢复`).
4. Salve seu trabalho, feche o Antigravity e clique em **Aplicar alterações** (`应用更改`) no canto inferior direito. O Antigravity reabrirá com as novas configurações (ou clique em **Abrir Antigravity** / `打开 Antigravity`), e você pode fechar a ferramenta.

> [!WARNING]
> Se aparecer o aviso de que o Antigravity ainda está aberto, salve seu trabalho e feche-o normalmente. **Forçar encerramento e tentar novamente** (`强制退出并重试`) interrompe sessões ativas e pode descartar edições não salvas.

### Reaplicar ou restaurar

- **Reaplicar** — Se uma atualização do Regravity alterar as traduções ou os recursos adicionais, clique em **Reaplicar** (`重新应用`) para usar as mudanças.
- **Restaurar original** — Feche o Antigravity, abra **Configurações** (`设置`) na barra lateral esquerda, clique em **Restaurar original** (`还原官方版本`) e confirme. A restauração remove a tradução e os recursos opcionais dessa instalação.

> [!IMPORTANT]
> Na primeira aplicação, a ferramenta salva um backup limpo em `resources/app.asar.clean-backup` na pasta de instalação do Antigravity. Mantenha esse arquivo para poder restaurar depois.

## Recursos opcionais

### Métricas da sessão e cotas de modelos

- **Antes da primeira mensagem** — Passe o ponteiro sobre o anel ou o indicador expandido para ver as cotas restantes do Google por grupo de modelos e por período. Passe sobre uma porcentagem para ver o horário local de redefinição.
- **Após uma chamada ao modelo** — O indicador mostra o uso estimado do contexto. O painel também exibe a **Velocidade de transmissão**, a **Velocidade total** (incluindo tokens de raciocínio), a taxa de acertos do cache e o tempo até o primeiro token. Clique no indicador para fixar ou fechar o painel. O botão no cabeçalho alterna entre **Automático** e **Só anel**.
- **Precisão por painel** — Tela dividida, chats laterais e subagentes leem a chamada mais recente com dados da própria sessão local. Um `—` indica valor indisponível.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="Painel de métricas da sessão e cota restante por modelo acima do anel ao lado do seletor de modelo">
  </a>
  <br>
  <sub>As cotas aparecem imediatamente; as métricas da sessão são preenchidas após a primeira chamada ao modelo.</sub>
</p>

### Controle de esforço de raciocínio

Ative **Controle de esforço de raciocínio** (`思考强度滑块`) e aplique as alterações. No seletor de modelos do Antigravity, modelos compatíveis exibem um controle deslizante acima da opção de uso: arraste para pré-visualizar e solte para aplicar.

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="Seletor de modelos com esforço de raciocínio alto">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="Seletor de modelos com esforço de raciocínio máximo">
  </a>
  <br>
  <sub>Nível padrão (Alto) e nível máximo em destaque diretamente no menu de modelos.</sub>
</p>

### Barra de status flutuante

Ative **Barra de status flutuante** (`悬浮状态条`) em **Recursos** (`功能增强`) e aplique as alterações:

- **Atividade em segundo plano num piscar de olhos** — Enquanto o Antigravity não está em foco, uma janela flutuante compacta lista as conversas em execução, aguardando aprovação, concluídas e com erro em linhas duplas com ícones de status, cronômetros decorridos e etiquetas de espaço de trabalho. Clique em uma linha para restaurar o Antigravity e ir direto àquela conversa.
- **Minipílula, limpeza e ocultação inteligente** — Recolha a barra em uma minipílula fina com contadores por estado, arraste para reposicioná-la (o redimensionamento permanece ancorado à borda mais próxima da tela) e dispense linhas concluídas uma a uma ou limpe todas de uma vez. Ao fechar a barra, ela permanece oculta até que outra conversa precise de aprovação, seja concluída ou falhe.
- **Painel de configurações integrado** — Clique no ícone de engrenagem na barra para ajustar **Opacidade** (55%–100%, voltando a 100% ao passar o mouse quando o painel está fechado), **Sempre no topo**, **Mostrar com o Antigravity ativo** e **Alerta sonoro**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Barra de status flutuante no modo claro com minipílula recolhida e no modo escuro com o painel de configurações integrado">
  </a>
  <br>
  <sub>Barra de status flutuante no modo claro (cartão expandido e minipílula) e no modo escuro com o painel de configurações integrado aberto.</sub>
</p>

### Recuperação de contexto após compactação

Ative ou desative **Recuperação de contexto após compactação** (`上下文压缩后自动恢复`) no Regravity com efeito imediato — sem precisar clicar em **Aplicar alterações** nem reiniciar o Antigravity:

- **Hook não invasivo e runtime automático** — Escolhe automaticamente um runtime local na ordem `Node.js → Python 3 → PowerShell`, grava o script auxiliar e mescla a entrada `regravity-compact-rehydrate` (`PreInvocation`) em `~/.gemini/config/hooks.json` preservando outros hooks personalizados. Desligar o interruptor remove a entrada e o script (**Restaurar original** restaura apenas o cliente e não altera `hooks.json`).
- **Injeta uma vez por nova compactação** — Turnos comuns retornam `{}` imediatamente com sobrecarga mínima. Somente quando surge uma nova compactação no histórico da conversa é injetado um resumo enxuto uma única vez (pedido inicial e pedidos recentes, arquivos modificados e consultados recentemente e ações recentes), ignorando compactações antigas anteriores à ativação.
- **Sigilo e uso opcional** — Credenciais comuns (como tokens Bearer, chaves de API e chaves privadas) são mascaradas antes da injeção e o tamanho total é limitado (16 KB padrão). Deixe desativado se a compactação nativa já atender bem; ative se conversas longas costumarem perder restrições iniciais ou procurar novamente arquivos recém-editados.

### Provedores e modelos

> [!IMPORTANT]
> A troca de contas Google e a integração de modelos externos exigem uma versão verificada do Antigravity (atualmente **2.38.0** no Windows x64). Após uma nova atualização do Antigravity, esses dois recursos podem ficar temporariamente indisponíveis até que uma versão compatível do Regravity seja lançada (as traduções e os demais aprimoramentos normalmente não são afetados). Se você depende deles, adie a atualização do Antigravity até que o Regravity ofereça suporte à nova versão.

Abra **Contas Google** (`Google 账号`) ou **Provedores e modelos** (`供应商和模型`) na barra lateral esquerda para habilitar o recurso no Antigravity 2.38.0 para Windows x64:

- **Contas Google e assinatura ChatGPT** — Entre no Google pelo Antigravity e clique em **Salvar conta atual** no Regravity. Para adicionar outra conta do Google, clique em **Adicionar conta do Google** para fazer backup da conta atual e reiniciar o Antigravity na tela de login, e entre nessa tela. O Regravity salva a nova conta automaticamente. As contas salvas exibem selos de plano (`FREE`, `PRO`, `ULTRA`) e as cotas restantes por grupo de modelos com horários de redefinição para você conferir a disponibilidade antes de clicar em **Trocar e reiniciar**. Para o ChatGPT, faça login pelo navegador padrão ou copie o link para outro navegador no mesmo PC; todas as contas Google compartilham projetos e histórico locais. Em **Modelos**, selecione os modelos ChatGPT desejados e aplique uma vez para alternar no chat. Para planejar com Neon e executar com GPT, habilite a opção de executor Orchestrator antes de aplicar (requer acesso ao Orchestrator na conta Google).
- **Serviços personalizados compatíveis com OpenAI** — Em **Provedores → Serviços personalizados**, informe nome e URL base da API, além de uma chave API se o serviço exigir autenticação (deixe em branco para serviços sem autenticação), escolhendo **Chat Completions** (padrão) ou **Responses** (gateways locais como Magpie aceitam URLs loopback como `http://127.0.0.1:3425/v1`). Em **Modelos**, busque a lista ou adicione um ID exato, selecione chips entre serviços, clique em **Testar selecionados** para testar chat e chamadas de ferramentas em lote e aplique uma vez; em **Configurações do modelo**, edite nomes exibidos, teste um modelo individual ou defina a janela de contexto (vazio usa o valor do provedor; padrão de 8.192 tokens). Para usar também modelos de serviços personalizados como executores do Orchestrator, habilite **Permitir que o Orchestrator use modelos de serviços personalizados como executores** antes de aplicar e confirme a janela de contexto em **Configurações do modelo** (requer acesso ao Orchestrator na conta Google).
- **Interruptores independentes, modo rápido e privacidade** — ChatGPT e cada serviço personalizado têm interruptores próprios; novos serviços começam desativados e ficam pendentes ao selecionar o primeiro modelo: clique em **Aplicar e reiniciar** para ativar ou em **Descartar alterações** para descartar. Desativar oculta os modelos mantendo contas, chaves, seleções e os ajustes de executor do Orchestrator. Em modelos ChatGPT compatíveis, clique no raio ao lado do nome para alternar o **modo rápido** (contorno = desligado, sólido = ligado; consome mais cota da assinatura; salvo por conta e modelo, independente do esforço de raciocínio). Use **Ocultar dados das contas** (`隐私打码`) na parte inferior da barra lateral esquerda para ocultar caminhos de instalação, contas, URLs de serviços, uso de sessões, sessões e logs em todo o aplicativo.
- **Envio de dados, troca de conta e limpeza** — Usar modelos de assinatura ou serviços personalizados envia histórico, código relevante e resultados de ferramentas à OpenAI ou ao endpoint escolhido com a respectiva conta/chave. Trocar de conta ChatGPT pede confirmação e entra em vigor sem reiniciar (chamadas em andamento retornam à conta solicitante), enquanto trocar de conta Google usa **Trocar e reiniciar**. Desativar ou restaurar mantém as entradas locais: remova o ChatGPT no Regravity para desconectar. Remover uma conta Google salva exclui apenas a cópia local do Regravity. Saia no Antigravity para encerrar a sessão Google atual.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Contas Google salvas com selos ULTRA, PRO e FREE e barras de cota agrupadas por modelo"></a>
  <br>
  <sub>Contas Google salvas com selos de plano de assinatura e visão geral de cotas por grupo de modelos (ocultação de privacidade ativada).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Controles dos provedores com os dados das contas ocultos"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Seleção de vários modelos para o chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Seletor de modelos do chat e controle do esforço de raciocínio"></a><br>
        <sub>Seletor de modelos do chat e controle do esforço de raciocínio</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="A dica do modo rápido do GPT-6.2 Sol indica o dobro da velocidade e maior consumo"></a><br>
        <sub>A dica do modo rápido do GPT-6.2 Sol indica o dobro da velocidade e maior consumo</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator: Gemini 4 Neon planeja e GPT-6.2 Sol executa"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planeja e GPT-6.2 Sol executa</sub>
      </p>
    </td>
  </tr>
</table>

### Uso de sessões e arquivo de sessões locais

Ambas as visualizações ficam integradas diretamente no Regravity e leem os dados locais do Antigravity em modo somente leitura — sem necessidade de modificar o cliente ou reiniciar:

- **Uso de sessões** (`会话用量`) — Examina os bancos de dados locais de conversas para resumir o total de tokens, taxa de acertos do cache, mapa de calor de atividade, tendências diárias e detalhamentos por modelo e espaço de trabalho.
- **Sessões** (`会话管理`) — Busca de texto completo em títulos, mensagens e código; filtragem por espaço de trabalho e ordenação (mais recentes, mais antigas, agrupadas por projeto, tamanho, número de mensagens); leitor de conversas com blocos de raciocínio recolhíveis, etapas consecutivas de ferramentas recolhidas e um botão **Mostrar ferramentas** (também respeitado ao copiar ou exportar `.md`); favoritos por mensagem ou por sessão inteira com notas pesquisáveis; e limpeza individual ou em lote para a Lixeira do Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Painel de uso de sessões com resumo de tokens, mapa de calor de atividade e tendência diária"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arquivo de sessões locais no modo escuro com favoritos, bloco de raciocínio e botão de chamadas de ferramentas"></a>
  <br>
  <sub>Painel de uso de sessões (modo claro) e leitor do arquivo de sessões locais (modo escuro).</sub>
</p>

## Atualizações e CLI

### Atualizações

- **Após atualizar o Antigravity** — Se a tradução ou os controles desaparecerem, confira a versão compatível no topo desta página e aplique novamente as configurações. Observe que a troca de contas Google e os modelos externos podem continuar indisponíveis em uma nova versão do Antigravity até o lançamento de uma atualização compatível do Regravity — adie a atualização do Antigravity se depender deles.
- **Atualizações automáticas** — Ao abrir, usa o resultado da verificação anterior para decidir se consulta o GitHub e aguarda ao menos 6 horas após um sucesso. Um ponto azul em **Configurações** (`设置`) na barra lateral esquerda indica uma nova versão; abra para ver as notas e atualizar no local. A verificação automática pode ser alternada em **Configurações** (`设置`), com **Verificar atualizações** (`检查更新`) sempre disponível manualmente.

Se a atualização pelo aplicativo estiver indisponível, baixe [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), feche o Regravity e substitua o executável antigo. Suas configurações serão mantidas.

### CLI do PowerShell

Abra o PowerShell na pasta que contém `regravity.exe`:

Os comandos para ativar ou desativar provedores também mudam a interface do Antigravity para inglês. Para manter o português do Brasil, substitua `en` por `pt-BR`.

| Ação | Comando |
| --- | --- |
| Listar códigos de idioma | `.\regravity.exe locales` |
| Aplicar português do Brasil | `.\regravity.exe apply --locale pt-BR` |
| Inglês oficial + métricas | `.\regravity.exe apply --locale en --session-metrics` |
| Inglês oficial + controle de raciocínio | `.\regravity.exe apply --locale en --effort-slider` |
| Inglês oficial + barra de status flutuante | `.\regravity.exe apply --locale en --floating-hud` |
| Ativar provedores e modelos | `.\regravity.exe apply --locale en --account-models` |
| Desativar provedores e modelos | `.\regravity.exe apply --locale en --account-models=false` |
| Ativar recuperação de contexto após compactação | `.\regravity.exe rehydrate --enable` |
| Desativar recuperação de contexto após compactação | `.\regravity.exe rehydrate --disable` |
| Exibir diagnóstico anonimizado (JSON) | `.\regravity.exe doctor` |
| Ver configurações atuais | `.\regravity.exe status` |
| Restaurar versão oficial | `.\regravity.exe restore` |
| Ver todas as opções | `.\regravity.exe --help` |

### Compilar a partir do código-fonte

Requer Windows, PowerShell 7, Go 1.26.3+ e a CLI do Wails v2:

```powershell
.\build.ps1 -Target gui
```

Gera `build/bin/regravity.exe`.

## Solução de problemas

- **Aviso de WebView2 ausente ao iniciar** — Instale o [Runtime do Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e abra `regravity.exe` novamente.

---

## Isenção de responsabilidade

1. Este é um projeto não oficial mantido pela comunidade e não é afiliado, endossado ou autorizado pelo Google ou pela Antigravity.
2. Google Antigravity e marcas registradas relacionadas pertencem aos seus respectivos proprietários.
3. Esta ferramenta é fornecida para uso pessoal e educacional. Garanta a conformidade com os termos de serviço do software relevantes.

[Licença MIT](../../LICENSE)

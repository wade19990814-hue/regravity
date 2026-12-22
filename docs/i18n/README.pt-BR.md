<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Alterne entre modelos no Google Antigravity, retome tarefas de outras ferramentas e leve as decisões importantes para uma nova conversa.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Baixar a versão mais recente do Regravity para Windows x64"></a>
    <a href="#plugin-do-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versões no GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Testado com Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licença MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <strong>Português (Brasil)</strong> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Início rápido](#início-rápido) · [Controles do chat](#controles-do-chat) · [Modelos](#contas-e-modelos) · [Sessões](#sessões-e-rede) · [Plugin](#plugin-do-antigravity) · [Restaurar](#atualização-e-restauração)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#contas-e-modelos">Escolha Gemini, ChatGPT ou Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Seletor de modelos do chat e controle de esforço de raciocínio"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-do-antigravity">Copie o resumo do Codex para uma nova conversa</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Copie o resumo do Codex para uma nova conversa"></a><br>
      <strong><a href="#controles-do-chat">Comece uma conversa só com os itens fixados</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Painel de pins de mensagens no chat com injeção Sempre/Próximo 1x, pin personalizado e Novo chat com pins"></a>
    </td>
  </tr>
</table>

## Início rápido

O Regravity está disponível em dois formatos que funcionam de forma independente ou juntos:
- **[Plugin do Antigravity](#plugin-do-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — roda nativamente dentro do Antigravity sem modificar o cliente, mantendo tudo funcionando após atualizações.
- **`regravity.exe` (Windows x64)** — janela portátil de configuração para traduções da interface, controles no chat, troca de contas Google, modelos externos e ferramentas de sessão/rede. Feche após aplicar suas configurações.

[Baixe regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) e execute diretamente (19 idiomas disponíveis no menu no canto inferior esquerdo):

1. **Confirme a pasta de instalação.** Use **Alterar local** se o Antigravity estiver em um diretório personalizado.
2. **Escolha o idioma e os recursos.** Selecione um idioma em **Idioma** (ou mantenha o inglês) e ative as opções desejadas em **Recursos**. A tradução cobre apenas o texto da interface e nunca toca nos seus prompts nem no histórico de conversas.
3. **Feche o Antigravity e aplique.** Salve seu trabalho, encerre o Antigravity por completo e clique em **Aplicar alterações**. Assim que o Antigravity reabrir, você pode fechar o Regravity.

> [!WARNING]
> Se o Antigravity minimizar para a bandeja do sistema ao fechar, encerre-o primeiro por lá. **Forçar o encerramento e tentar novamente** pode interromper sessões ativas e perder edições não salvas.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Janela de configurações do Regravity mostrando o Antigravity v2.42.0, a barra lateral de navegação e o chinês simplificado selecionado"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Painel de métricas da sessão e cota restante por modelo acima do anel ao lado do seletor de modelo"></a>
</p>

<p align="center"><sub>Configuração no Antigravity 2.42.0 · Métricas de sessão e cotas de modelos</sub></p>

## Controles do chat

| Recurso | O que faz |
| --- | --- |
| **Métricas da sessão** | Passe o mouse sobre o anel ao lado do seletor de modelos para ver cotas de 5 horas e semanais, horários de redefinição, uso de contexto, velocidade e acertos de cache. |
| **Controle de esforço de raciocínio** | Ajuste os níveis de raciocínio compatíveis diretamente no seletor de modelos. |
| **Barra de status flutuante** | Acompanhe tarefas em segundo plano e aprovações pendentes em uma barra compacta sempre visível; clique em qualquer linha para voltar direto à conversa. |
| **Pins de mensagens no chat** | Fixe mensagens, trechos selecionados ou pins personalizados na barra lateral com salto exato ao parágrafo; no painel, clique uma vez no botão de injeção para o próximo turno e novamente para todos os turnos, ou abra um novo chat levando apenas seus pins. |
| **Auxílio de memória pós-compactação** | Após a compactação de uma conversa longa, restaura automaticamente objetivos recentes, etapas ativas, regras fixadas e o contexto do espaço de trabalho na próxima rodada. |
| **Travas de segurança** | Pede confirmação antes de executar comandos destrutivos no terminal ou acessar arquivos sensíveis como `.env` e chaves privadas. |

Os quatro primeiros recursos entram em vigor juntos ao clicar em **Aplicar alterações**. **Auxílio de memória pós-compactação** e **Travas de segurança** valem imediatamente sem reiniciar e evitam execuções duplicadas automaticamente se você também usar o plugin do Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de status flutuante no modo claro com minipílula recolhida e no modo escuro com o painel de configurações integrado"></a>

## Contas e modelos

> [!IMPORTANT]
> Recursos que modificam o cliente (traduções, controles no chat, troca de contas e modelos externos) exigem uma versão verificada para Windows — atualmente **Antigravity 2.42.0**. Se você depende deles, aguarde uma versão compatível do Regravity antes de atualizar o Antigravity. As visualizações somente leitura e o plugin continuam funcionando entre atualizações do cliente.

- **Contas Google**: Entre no Antigravity e clique em **Salvar conta atual** em **Contas Google**. Adicione outras contas para comparar cotas lado a lado e alterne com **Trocar e reiniciar**, mantendo projetos e histórico locais intactos.
- **ChatGPT e serviços personalizados**: Em **Provedores e modelos**, entre no ChatGPT, procure gateways locais ou adicione endpoints compatíveis com OpenAI e Anthropic. Selecione modelos diretamente na lista, teste conexões, ative o **Fast mode** nos modelos ChatGPT compatíveis e, se desejar, libere a execução no Orchestrator.
- **Roteamento de modelos**: Em **Roteamento**, configure a **Alternância automática do chat principal** para mudar para modelos de reserva quando houver limite de taxa ou erros, e o **Roteamento econômico de subtarefas** para enviar pesquisas somente leitura ou títulos e resumos em segundo plano para modelos mais leves sem interferir na conversa principal.
- **Interruptores e privacidade**: Qualquer provedor pode ser desativado sem perder suas chaves ou modelos escolhidos. **Ocultar dados das contas** mascara caminhos, contas, endereços e logs antes de fazer capturas de tela.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Contas do Google salvas com selos ULTRA, PRO e FREE e anéis de cota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Controles de provedores e seleção de modelos integrada com dados da conta ocultos"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Painel de roteamento de modelos com fallback automático, subtarefas e atividade ao vivo"></a>
</p>

<p align="center"><sub>Roteamento de modelos: fallback automático e subtarefas (sem reiniciar)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Dica do modo rápido para GPT-6.2 Sol: velocidade 2× e maior consumo"></a><br>
        <sub>Dica do modo rápido para GPT-6.2 Sol: velocidade 2× e maior consumo</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Configurações do Orchestrator: Gemini 4 Neon planeja e GPT-6.2 Sol executa"></a><br>
        <sub>Configurações do Orchestrator: Gemini 4 Neon planeja e GPT-6.2 Sol executa</sub>
      </p>
    </td>
  </tr>
</table>

## Sessões e rede

Essas ferramentas são somente leitura e funcionam dentro do `regravity.exe` sem modificar o Antigravity — ou no próprio Antigravity por meio do plugin abaixo.

- **Uso de sessões**: Veja totais de tokens, taxa de acerto de cache, custo estimado de API, atividade diária, detalhamento por modelo ou espaço de trabalho e alertas de saúde do cache.
- **Sessões e Notas locais**: Pesquise conversas locais, navegue entre resultados, alterne blocos de raciocínio e ferramentas, exporte Markdown ou recicle sessões antigas. A subpágina **Notas** permite criar, pesquisar, copiar (com data, ID/título da sessão e projeto) e converter pins em notas com um clique, acessíveis pelo Antigravity via Skill e MCP do Regravity.
- **Teste de rede**: Verifique o roteamento de proxy/TUN e regiões de saída IPv4/IPv6, teste a disponibilidade de serviços de IA, faça um teste de velocidade sob demanda e copie um relatório anonimizado.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arquivo de sessões locais no modo escuro com favoritos, bloco de raciocínio e botão de chamadas de ferramentas"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Página local de Notas em modo escuro com busca, tags de projeto/sessão, Markdown e ações de copiar/abrir"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Painel de uso de sessões com resumo de tokens, mapa de calor de atividade e tendência diária"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Verificação de rede com proxy e regiões de saída IPv4/IPv6 mascarados, teste de velocidade e disponibilidade de serviços de IA"></a>
</p>

## Plugin do Antigravity

Para **Windows, macOS e Linux** (**Antigravity 2.39+** e **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) leva **Sessões e notas**, **Sessões externas** (Codex, Claude Code, Cursor, OpenCode), **Uso**, **Teste de rede**, **Recursos** e ferramentas acessíveis no chat (incluindo ler e salvar itens fixados e notas) direto para a barra lateral e o painel auxiliar do Antigravity sem modificar o cliente.

- **No Windows com `regravity.exe`**: Você pode ativar **Plugin complementar e Skill** diretamente em **Recursos** (opcional; suas edições locais são sempre preservadas, e a atualização automática de arquivos não modificados é opcional).
- **Independente / macOS / Linux**: Baixe `regravity-plugin-v<version>.zip` em [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) e extraia na pasta de plugins do Antigravity, ou cole o prompt abaixo em qualquer chat do Antigravity para instalar ou atualizar automaticamente:

```text
Instale (ou atualize) o plugin Regravity para mim: verifique se o Node.js 22.5+ está instalado, baixe apenas o diretório plugins/regravity de https://github.com/wadewu-ml/regravity para minha pasta global de plugins do Antigravity (~/.gemini/config/plugins/regravity no macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity no Windows), limpe arquivos temporários e não edite manualmente ~/.gemini/config/config.json. Confirme que o plugin e o servidor regravity_studio estão prontos e me envie o link [Regravity](customization://regravity).
```

Veja o **[Guia do Plugin Regravity](../../plugins/regravity/README.md)** para instalação manual e uma comparação com o `regravity.exe`.

## Atualização e restauração

- **Atualizar**: Confira **Configurações** quando aparecer o ponto azul, ou substitua o `regravity.exe`. Após uma atualização do Antigravity, reabra o Regravity para restaurar em um clique o idioma e os recursos configurados antes.
- **Restaurar**: Salve seu trabalho, feche o Antigravity e escolha **Configurações → Restaurar original**. Mantenha `resources/app.asar.clean-backup` no lugar. Os hooks instantâneos e o plugin complementar podem ser desativados separadamente em **Recursos**.

<details>
<summary>Comandos PowerShell, compilação a partir do código-fonte e solução de problemas</summary>

Substitua `en` por qualquer código de idioma listado em `.\regravity.exe locales`.

| Tarefa | Comando |
| --- | --- |
| Listar idiomas | `.\regravity.exe locales` |
| Aplicar português do Brasil | `.\regravity.exe apply --locale pt-BR` |
| Aplicar controles no chat | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Ativar / desativar modelos | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook de auxílio de memória | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin complementar | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Status / diagnóstico / restaurar | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilar a partir do código-fonte** (Windows, PowerShell 7, Go 1.26.3+, CLI do Wails v2): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **WebView2 ausente ao iniciar**: Instale o [Runtime do Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e abra `regravity.exe` novamente.

</details>

---

## Isenção de responsabilidade

1. Este é um projeto não oficial mantido pela comunidade e não é afiliado, endossado ou autorizado pelo Google ou pela Antigravity.
2. Google Antigravity e marcas registradas relacionadas pertencem aos seus respectivos proprietários.
3. Esta ferramenta é fornecida para uso pessoal e educacional. Garanta a conformidade com os termos de serviço dos softwares correspondentes.

[Licença MIT](../../LICENSE) · [Créditos e licenças das traduções](../../assets/patches/TRANSLATION-NOTICES.txt)

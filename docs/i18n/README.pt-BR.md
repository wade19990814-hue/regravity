<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>O Antigravity decola; o Regravity traz tudo de volta para o seu idioma e controle.</em></p>
  <p><strong>Alterne entre modelos no Google Antigravity, continue trabalhos do Codex / Claude Code / Cursor / OpenCode e mantenha decisões importantes entre conversas.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Baixar a versão mais recente do Regravity para Windows x64"></a>
    <a href="#plugin-do-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin multiplataforma sem modificação para o Antigravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versões no GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Testado com Antigravity App 2.43.0">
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
      <strong><a href="#plugin-do-antigravity">Continue uma sessão do Codex no Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Continue uma sessão do Codex no Antigravity com um resumo de transição"></a><br>
      <strong><a href="#controles-do-chat">Leve apenas seus itens fixados para um novo chat</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Painel de pins de mensagens no chat com injeção Sempre/Próximo 1x, pin personalizado e Novo chat com pins"></a>
    </td>
  </tr>
</table>

## Início rápido

Escolha a opção ideal para a sua plataforma — ambas compartilham os mesmos pins e notas locais e funcionam juntas sem conflito no Windows:

| Formato | Plataforma | Melhor para |
| --- | --- | --- |
| **[Plugin sem modificação](#plugin-do-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Continuar sessões do Codex / Claude Code / Cursor / OpenCode, consultar sessões e notas locais, analisar uso, testar a rede, usar auxílio de memória, travas de segurança e ferramentas no chat — continua funcionando após atualizações sem modificar o cliente. |
| **[App para Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 traduções da interface, anel de cota, controle de esforço de raciocínio, pins de mensagens no chat, barra de status flutuante, troca entre contas Google, ChatGPT/provedores personalizados e roteamento de modelos em tempo real. |
| **App + Plugin complementar** *(Recomendado no Windows)* | Windows x64 | Todos os controles do app para Windows mais acesso direto via Skill + MCP aos seus pins e notas dentro do chat, sem duplicação de hooks. |

**No Windows (`regravity.exe`)**: [Baixe regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) e execute diretamente:

1. **Confirme a pasta de instalação.** Se o Antigravity estiver em um caminho personalizado, clique em **Alterar local**.
2. Abra **Recursos**. O botão **Ativar tudo** afeta apenas **Modelos e sessões**. Em **Preferências da interface**, escolha um ponteiro ou mantenha o padrão do sistema. Selecione um idioma em **Tradução aprimorada**. Nos 15 idiomas integrados, o Regravity completa a tradução de menus, bandeja do sistema, caixas de diálogo e textos pendentes e melhora a redação enquanto o idioma for o mesmo do Antigravity. Para `ar`, `bg`, `hu`, mantenha o Antigravity em **English**. Os controles sobrepostos seguem o idioma atual mesmo com a tradução desativada. Suas mensagens e o histórico permanecem intactos.
3. Feche o Antigravity por completo, inclusive na bandeja do sistema, e clique em **Aplicar e reiniciar**. Quando ele reabrir, você poderá fechar o Regravity. Os ajustes de **Efeito imediato** dispensam reinicialização.

**Continue trabalhos de outra ferramenta de código (todas as plataformas)**: Instale o [plugin sem modificação](#plugin-do-antigravity), ative **Sessões externas** em **Recursos** e abra **Externas** para consultar em modo somente leitura suas sessões locais do Codex, Claude Code, Cursor ou OpenCode. Clique em **Anexar ao chat** (ou abra **`•••`** para **Copiar para continuar** / **Novo chat** / **Exportar**; clientes sem anexo exibem **Copiar para continuar** diretamente) para levar um resumo limpo de continuação para o Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Recursos agrupados conforme a necessidade de reiniciar, tradução aprimorada e ponteiro"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Painel de métricas da sessão e cota restante por modelo acima do anel ao lado do seletor de modelo"></a>
</p>

<p align="center"><sub>Configuração no Antigravity 2.43.0 · Métricas de sessão e anel de cota dos modelos</sub></p>

## Controles do chat

Mantenha cotas, esforço de raciocínio, decisões críticas e tarefas em segundo plano sempre ao alcance durante a conversa. Ative estes recursos em **Recursos** no `regravity.exe`:

| Recurso | Como usar |
| --- | --- |
| **Métricas da sessão** | Passe o mouse sobre o anel ao lado do seletor de modelos para conferir cotas de 5 horas e semanais, horários de redefinição, uso de contexto, velocidade e acertos de cache. |
| **Controle de esforço de raciocínio** | Abra o seletor de modelos e arraste o controle deslizante para alternar diretamente entre os níveis de raciocínio compatíveis. |
| **Pins de mensagens no chat** | Clique no ícone de pin em qualquer mensagem (ou selecione um trecho) para fixá-lo na barra lateral de salto; abra o painel de pins para ir direto ao parágrafo exato, clique em `+` para criar um pin personalizado, clique em **Injetar** uma vez para **Próximo 1×** ou de novo para **Sempre**, ou clique em **Novo chat com pins** para levar apenas seus pins adiante. |
| **Barra de status flutuante** | Mantenha uma barra compacta sempre visível no topo enquanto trabalha em outras janelas; clique em qualquer tarefa ou aprovação pendente para voltar direto à conversa. |
| **Auxílio de memória pós-compactação** | Funciona imediatamente sem reiniciar: após a compactação de uma conversa longa, restaura automaticamente objetivos recentes, etapas ativas e regras fixadas no turno seguinte. |
| **Travas de segurança** | Funciona imediatamente sem reiniciar: pede confirmação antes de executar comandos destrutivos no terminal ou acessar arquivos `.env` e chaves privadas. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de status flutuante no modo claro com minipílula recolhida e no modo escuro com o painel de configurações integrado"></a>

## Contas e modelos

Gerencie várias contas Google, conecte assinaturas do ChatGPT ou APIs compatíveis com OpenAI/Anthropic e configure contingência automática ou roteamento econômico em um único lugar.

> [!IMPORTANT]
> Recursos que modificam o cliente (traduções, controles no chat, troca de contas e modelos externos) exigem uma versão verificada para Windows — atualmente **Antigravity 2.43.0**. As visualizações somente leitura e o plugin continuam funcionando entre atualizações do cliente.

- **Contas Google**: Entre no Antigravity e clique em **Salvar conta atual** em **Contas Google**. Salve várias contas para comparar cotas ao vivo lado a lado e alterne com **Trocar e reiniciar**, sem perder projetos ou histórico locais.
- **ChatGPT e serviços personalizados**: Em **Provedores e modelos**, entre no ChatGPT, procure gateways locais ou adicione endpoints compatíveis com OpenAI e Anthropic. Selecione modelos diretamente na lista, teste conexões, ative o **Fast mode** e, se desejar, habilite a execução no Orchestrator.
- **Roteamento de modelos**: Em **Roteamento de modelos**, ative a **Alternância automática do chat principal** para mudar para modelos de reserva quando houver limite de taxa ou erros, e o **Roteamento econômico de subtarefas** para enviar pesquisas somente leitura ou títulos e resumos para modelos mais leves. As alterações entram em vigor imediatamente sem reiniciar o Antigravity.
- **Máscara de privacidade**: Ative **Ocultar dados das contas** no canto inferior esquerdo antes de fazer capturas de tela para mascarar caminhos, contas, endereços de serviço e logs.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Contas do Google salvas com selos ULTRA, PRO e FREE e anéis de cota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Controles de provedores e seleção de modelos integrada com dados da conta ocultos"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Painel de roteamento de modelos com fallback automático, subtarefas e atividade ao vivo"></a>
</p>

<p align="center"><sub>Roteamento de modelos: fallback automático no chat principal e roteamento econômico de subtarefas (sem reiniciar)</sub></p>

<details>
<summary>Capturas do Fast mode e seletor de modelos do Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Dica do modo rápido para GPT-6.2 Sol: velocidade 2× e maior consumo"></a><br>
        <sub>Dica do modo rápido para GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Configurações do Orchestrator: Gemini 4 Neon planeja e GPT-6.2 Sol executa"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planeja, GPT-6.2 Sol executa</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sessões e rede

Essas ferramentas funcionam sem modificar o Antigravity — dentro do `regravity.exe` ou diretamente no Antigravity por meio do plugin abaixo.

- **Sessões**: Faça busca em texto completo nas conversas locais, alterne blocos de raciocínio e chamadas de ferramentas, copie resumos de continuação, exporte Markdown ou envie sessões antigas com segurança para a Lixeira do sistema.
- **Notas locais**: Acesse a subpágina **Notas** para criar, pesquisar, editar e copiar notas reutilizáveis em Markdown (com data e hora, sessão de origem e projeto), converter qualquer item fixado em nota com um clique (**Salvar como nota**) e permitir que o Antigravity leia ou salve notas no chat via Skill do Regravity.
- **Uso de sessões**: Veja totais de tokens, taxa de acerto de cache, custo estimado de API, mapa de calor diário de atividade, detalhamento por modelo ou espaço de trabalho e alertas de saúde do cache.
- **Teste de rede**: Verifique o roteamento de proxy/TUN, os dados de saída **IPv4 / IPv6** (região, provedor, ASN) e o acesso ao Antigravity e aos serviços de IA. Compare as saídas do ChatGPT, Claude e Cloudflare, verifique sob demanda se há vazamentos em **UDP/STUN e DNS/ECS do resolvedor upstream**, meça a velocidade e copie um relatório com os dados sensíveis ocultos. Ao especificar um proxy, os testes de DNS do sistema e UDP são ignorados. O teste opcional de STUN via IPv4 pode revelar seu IP público e não verifica o WebRTC do navegador. Sem resposta, o resultado é inconclusivo.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arquivo de sessões locais no modo escuro com favoritos, aba Notas, bloco de raciocínio e botão de chamadas de ferramentas"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Página local de Notas em modo escuro com busca, tags de projeto/sessão, Markdown e ações de copiar/abrir"></a>
</p>

<p align="center"><sub>Arquivo de sessões e Notas locais dedicadas (conversão de pin em nota com um clique e acesso via Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Resumo de tokens, tendência diária e uso por modelo"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Verificação de rede com proxy e regiões de saída IPv4/IPv6 mascarados, teste de velocidade e disponibilidade de serviços de IA"></a>
</p>

<p align="center"><sub>Análise de uso de sessões · Teste de rede e velocidade</sub></p>

## Plugin do Antigravity

- **No Windows com `regravity.exe`**: Esta é a **ponte Skill + MCP** que permite ao Antigravity pesquisar, ler e atualizar seus **pins de conversa** (incluindo os não injetados) e **notas locais** diretamente no chat. Ative **Plugin complementar do Regravity (Skill + MCP)** em **Recursos** (ou clique em **Instalar Skill e MCP** em **Sessões → Notas**). Arquivos não modificados do plugin são sincronizados automaticamente quando o Regravity é atualizado, enquanto qualquer edição local é preservada até que você decida sobrescrevê-la (com backup enviado para a Lixeira).
- **No macOS / Linux / instalações sem modificação** (**Antigravity 2.39+** e **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) funciona de forma independente como a edição completa sem modificação do cliente (barra lateral com 5 abas + hooks em segundo plano + Skill/MCP). Baixe `regravity-plugin-v<version>.zip` em [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) e extraia na pasta de plugins do Antigravity, ou cole o prompt abaixo em qualquer chat do Antigravity para instalar ou atualizar automaticamente:

```text
Instale (ou atualize) o plugin Regravity para mim: verifique se o Node.js 22.5+ está instalado, baixe apenas o diretório plugins/regravity de https://github.com/wadewu-ml/regravity para minha pasta global de plugins do Antigravity (~/.gemini/config/plugins/regravity no macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity no Windows), limpe arquivos temporários e não edite manualmente ~/.gemini/config/config.json. Confirme que o plugin e o servidor MCP regravity_studio estão prontos e me envie o link [Regravity](customization://regravity).
```

Depois de ativado, você pode pedir diretamente no chat do Antigravity: *"Pesquise minhas notas locais sobre o design de autenticação"*, *"Salve esta decisão como uma nota local"*, *"Fixe esta regra na sessão atual"* ou *"Verifique minha conectividade com serviços de IA"*. Veja o **[Guia do Plugin Regravity](../../plugins/regravity/README.md)** para instalação manual e uma comparação de recursos.

## Atualização e restauração

- **Atualizar**: Confira **Configurações** quando aparecer o ponto azul, ou substitua o `regravity.exe`. Após uma atualização do Antigravity, reabra o Regravity para restaurar seu idioma e recursos em um clique.
- **Restaurar**: Feche o Antigravity e escolha **Configurações → Restaurar original** (mantenha `resources/app.asar.clean-backup` no lugar). Os hooks instantâneos e o plugin complementar podem ser desativados de forma independente em **Recursos**.

<details>
<summary>Comandos CLI, compilação a partir do código-fonte e solução de problemas</summary>

Omita `--locale` para manter a tradução atual. Use `--locale en` para seguir o idioma do Antigravity ou escolha um pacote listado por `.\regravity.exe locales`.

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

<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>O Antigravity decola; o Regravity traz tudo de volta para o seu idioma e controle.</em></p>
  <p>Suíte de melhorias para o <strong>Google Antigravity</strong>: ferramenta desktop para Windows com 18 traduções de interface, cotas no chat, controle de esforço de raciocínio, barra flutuante, troca de contas e modelos externos/roteamento — além de um plugin multiplataforma sem patches para sessões, uso, teste de rede e travas de segurança.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Baixar a versão mais recente do Regravity para Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versões no GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Testado com Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licença MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <strong>Português (Brasil)</strong> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Início rápido](#início-rápido) · [Controles do chat](#controles-do-chat) · [Modelos](#contas-e-modelos) · [Sessões](#sessões-e-rede) · [Plugin](#plugin-do-antigravity) · [Restaurar](#atualização-e-restauração) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Seletor de modelos do chat e controle de esforço de raciocínio"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Painel de métricas da sessão e cota restante por modelo acima do anel ao lado do seletor de modelo"></a>
</p>

<p align="center"><sub>Seletor de modelos do chat e controle de esforço de raciocínio · Métricas de sessão e cotas de modelos</sub></p>

## Início rápido

> [!TIP]
> **Duas formas de usar o Regravity (isoladas ou juntas, sem conflito):**
> - **Ferramenta desktop `regravity.exe` (Windows x64, abaixo)** — aplica uma vez as melhorias no cliente (18 traduções da interface, anel de cota no chat, controle de raciocínio, barra flutuante, troca de contas Google e modelos externos com roteamento), além de painéis próprios de sessões e rede. Você pode fechar o `regravity.exe` após aplicar.
> - **[Plugin Regravity](#plugin-do-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — plugin sem patch integrado à barra lateral e ao painel auxiliar do Antigravity (Sessões, Uso e saúde do cache, Teste de rede e velocidade, ferramentas do Agente, auxílio de memória pós-compactação e travas de segurança); permanece ativo após atualizações do cliente.

[Baixe regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) para **Windows x64** e execute diretamente, sem instalação. A janela de configuração suporta 19 idiomas.

1. **Confira a pasta.** Se necessário, clique em **Alterar local** e selecione a pasta que contém `Antigravity.exe`.
2. **Escolha sua configuração.** Em **Idioma**, selecione uma das 18 traduções ou mantenha o inglês. Em **Recursos**, ative apenas os controles desejados. A tradução não altera seus prompts nem o histórico de conversas.
3. **Salve seu trabalho** e feche o Antigravity. Clique em **Aplicar alterações**. Quando o Antigravity reabrir, você já pode fechar o Regravity.

> [!WARNING]
> Se o Antigravity continuar na bandeja do sistema, encerre-o por lá. **Forçar o encerramento e tentar novamente** interrompe sessões ativas e pode descartar edições não salvas.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Janela de configurações do Regravity mostrando o Antigravity v2.40.0, a barra lateral de navegação e o chinês simplificado selecionado"></a>
</p>

<p align="center"><sub>Configuração no Antigravity 2.40.0</sub></p>

## Controles do chat

| Ativar em Recursos | Onde usar |
| --- | --- |
| **Métricas da sessão** | Passe o mouse sobre o anel ao lado do seletor de modelos para ver as cotas de 5 horas e semanais e os horários de redefinição. Após uma chamada, veja uso de contexto, velocidade, acertos de cache e tempo até o primeiro token. |
| **Controle de esforço de raciocínio** | Abra o seletor de modelos, arraste até um nível compatível e solte para aplicar. |
| **Barra de status flutuante** | Acompanhe conversas em segundo plano, veja pedidos de aprovação e clique em uma linha para voltar. Recolha a barra ou ajuste opacidade e alerta sonoro no painel integrado. |
| **Auxílio de memória pós-compactação** | Após a compactação de uma conversa longa, a chamada seguinte recebe um resumo único com pedidos, etapas ativas, erros recentes, arquivos e status do Git disponível. |

Os três primeiros controles aplicam patch no `app.asar` ao clicar em **Aplicar alterações**. O **auxílio de memória pós-compactação** entra em vigor imediatamente sem reiniciar: registra um hook `PreInvocation` em `~/.gemini/config/hooks.json` (usando Node.js, Python 3 ou PowerShell), filtra credenciais comuns e limita o resumo a 16 KiB (deixe-o desativado se preferir não enviar detalhes do espaço de trabalho). Se você também instalar o [Plugin Regravity](#plugin-do-antigravity), ambos compartilham estado e evitam duplicidade automaticamente.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de status flutuante no modo claro com minipílula recolhida e no modo escuro com o painel de configurações integrado"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Seletor de modelos com esforço de raciocínio definido como Alto"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Seletor de modelos com esforço de raciocínio definido como Máximo"></a>
</p>

<p align="center"><sub>Comparar esforço de raciocínio Alto e Máximo</sub></p>

## Contas e modelos

> [!IMPORTANT]
> Recursos que aplicam patch no cliente (tradução, controles no chat, troca de contas Google e modelos externos) exigem uma compilação verificada do Antigravity (atualmente **2.41.1** no Windows x64). Aguarde uma versão compatível do Regravity antes de atualizar caso dependa de modelos externos ou troca de contas; ferramentas sem patch (Sessões, Uso, Rede, Auxílio de memória e o [Plugin Regravity](#plugin-do-antigravity)) continuam funcionando após atualizações.

- **Contas Google**: Entre no Antigravity e clique em **Salvar conta atual** em **Contas Google**. Use **Adicionar conta do Google** para adicionar mais contas compartilhando projetos e histórico locais, conferir planos `FREE`/`PRO`/`ULTRA` e cotas, e alternar com **Trocar e reiniciar**.
- **ChatGPT e serviços personalizados**: Em **Provedores e modelos**, entre no ChatGPT, use **Escanear local** (`扫描本机`) para detectar servidores locais ou adicione serviços personalizados (**Chat Completions**, **Responses** ou **Anthropic Messages**). Escolha os modelos, teste em lote com **Testar selecionados**, alterne o **Fast mode** (modo rápido) nos modelos ChatGPT compatíveis e habilite opcionalmente a execução no Orchestrator.
- **Roteamento de modelos**: Em **Roteamento de modelos** (`模型调度`), a **alternância automática do chat principal** (em 429/cota/5xx, com rotação opcional de contas ChatGPT, cadeias por modelo e pausa) e o **roteamento econômico de subtarefas** (subagentes de pesquisa somente leitura e títulos/resumos em segundo plano, com esforço de raciocínio próprio e retorno automático ao modelo original) funcionam de forma independente.
- **Privacidade e limpeza**: Cada provedor tem um interruptor independente; desativar preserva chaves e seleções salvas. **Ocultar dados das contas** mascara caminhos, contas, URLs, endereços IP e logs em todo o aplicativo.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Contas do Google salvas com selos ULTRA, PRO e FREE e anéis de cota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Controles de provedores e seleção de modelos integrada com dados da conta ocultos"></a>
</p>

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

Essas ferramentas somente leitura funcionam direto na janela do `regravity.exe` sem modificar o Antigravity — ou nativamente dentro do Antigravity por meio do [Plugin Regravity](#plugin-do-antigravity).

- **Uso de sessões** mostra totais de tokens, acertos de cache, atividade por dia e uso por modelo. Filtre conversas recentes por espaço de trabalho ou palavra-chave.
- **Sessões** pesquisa o histórico local. Leia em Markdown, recolha blocos de raciocínio e chamadas de ferramentas, adicione favoritos com notas, exporte em Markdown ou mova sessões antigas para a Lixeira.
- **Teste de rede** compara configurações de proxy e regiões IPv4/IPv6. Verifique serviços de IA ou inclua sites de streaming, meça velocidade e jitter e copie um relatório anonimizado.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Painel de uso de sessões com resumo de tokens, mapa de calor de atividade e tendência diária"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arquivo de sessões locais no modo escuro com favoritos, bloco de raciocínio e botão de chamadas de ferramentas"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Verificação de rede com proxy e regiões de saída IPv4/IPv6 mascarados, teste de velocidade e disponibilidade de serviços de IA"></a>
</p>

## Plugin do Antigravity

No **Windows, macOS e Linux** (**Antigravity 2.39+** com **Node.js 22.5+**), o plugin sem patch em [`plugins/regravity`](../../plugins/regravity/README.md) roda direto na barra lateral esquerda ou no painel lateral (`+`) do Antigravity sem tocar no `app.asar`:

- **Painel de 4 abas e ferramentas do Agente**: Pesquise **Sessões** locais (notas em favoritos, anexar pílula de resumo ao chat, exportar `.md` para `~/Downloads`), veja **Uso e saúde do cache**, execute **Teste de rede e velocidade Cloudflare** ou peça direto ao Agente no chat (`~115 tokens` em repouso).
- **Hooks instantâneos**: Alterne **Auxílio de memória pós-compactação** (ativo por padrão), **Lembrete de conclusão de tarefas longas** e **Confirmação de comandos destrutivos / arquivos sensíveis** sem reiniciar (`0 ms` de custo quando desativados).

**Instalação ou atualização em um clique pelo Agente (cole este prompt no chat do Antigravity):**

```text
Instale (ou atualize) o plugin Regravity para mim: verifique se o Node.js 22.5+ está instalado, baixe apenas o diretório plugins/regravity de https://github.com/wadewu-ml/regravity para minha pasta global de plugins do Antigravity (~/.gemini/config/plugins/regravity no macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity no Windows), limpe arquivos temporários e não edite manualmente ~/.gemini/config/config.json. Confirme que o plugin e o servidor regravity_studio estão prontos e me envie o link [Regravity](customization://regravity).
```

Veja o **[Guia do Plugin Regravity](../../plugins/regravity/README.md)** para instalação manual e comparação com o `regravity.exe`.

## Atualização e restauração

- **Atualizar**: Abra **Configurações** quando aparecer o ponto azul ou substitua o executável. Após atualizar o cliente ou a ferramenta, reabra o Regravity e clique em **Reaplicar**. Abrir a janela de configuração também atualiza o auxílio de memória ativado.
- **Restaurar**: Salve seu trabalho, feche o Antigravity e selecione **Configurações → Restaurar original**. Mantenha o arquivo `resources/app.asar.clean-backup` na pasta de instalação. Para remover o auxílio de memória, desative-o separadamente em **Recursos**.

## PowerShell

Substitua `en` por qualquer código de idioma listado em `.\regravity.exe locales`.

| Tarefa | Comando |
| --- | --- |
| Listar códigos de idioma | `.\regravity.exe locales` |
| Aplicar português do Brasil | `.\regravity.exe apply --locale pt-BR` |
| Aplicar métricas / controle / barra | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Ativar / desativar provedores | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Auxílio de memória pós-compactação | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Status / diagnóstico / restaurar | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilar a partir do código-fonte** (Windows, PowerShell 7, Go 1.26.3+, CLI do Wails v2): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Solução de problemas

- **WebView2 ausente ao iniciar** — Instale o [Runtime do Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e abra `regravity.exe` novamente.

---

## Isenção de responsabilidade

1. Este é um projeto não oficial mantido pela comunidade e não é afiliado, endossado ou autorizado pelo Google ou pela Antigravity.
2. Google Antigravity e marcas registradas relacionadas pertencem aos seus respectivos proprietários.
3. Esta ferramenta é fornecida para uso pessoal e educacional. Garanta a conformidade com os termos de serviço dos softwares correspondentes.

[Licença MIT](../../LICENSE) · [Créditos e licenças das traduções](../../assets/patches/TRANSLATION-NOTICES.txt)

package app

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"

	"regravity/internal/core"
)

const usage = `regravity - localize and enhance the Antigravity desktop interface

Usage:
  regravity [command] [options]

Commands:
  apply      Apply client features and optional enhanced translation
  restore    Restore the unmodified Antigravity client
  rehydrate  Enable, disable, or inspect the post-compact context recovery hook
  plugin     Inspect, install, update, or remove the optional Antigravity companion plugin
  doctor     Print shareable diagnostics as JSON
  status     Report the current localization state
  locales    List the installed language packs
` + guiHelp + `
Shorthands:
  zh, cn, chinese      Same as: apply --locale zh-CN
  en, english, official  Same as: restore

Options:
  --app-dir <path>   Antigravity installation directory
  --locale <code>    Keep the current translation unless specified. Use en to follow Antigravity.
  --session-metrics[=false] Enable or disable the session metrics indicator on apply
  --effort-slider[=false] Enable or disable the thinking effort slider on apply
  --floating-hud[=false] Enable or disable the floating status bar on apply
  --message-pins[=false] Enable or disable in-chat message pins & bookmarks on apply
  --orbit-cursor[=false] Enable or disable the animated Orbit cursor on apply
  --account-models[=false] Enable or disable providers and models on apply
  --enable           Enable the post-compact recovery hook (with rehydrate)
  --disable          Disable the post-compact recovery hook (with rehydrate)
  --install          Install the optional companion plugin (with plugin)
  --update           Update unmodified companion plugin files (with plugin)
  --overwrite        Overwrite locally modified plugin files after Recycle Bin backup (with plugin)
  --remove           Move the companion plugin to the Recycle Bin (with plugin)
  --auto-update[=false] Enable or disable automatic updates for unmodified plugin files (with plugin)
  --no-restart       Do not relaunch Antigravity afterwards
  --force            Force the selected Antigravity installation to close
  --timeout <ms>     Milliseconds to wait for it to exit before aborting (default: 30000)
  --yes              Assume yes for the shutdown confirmation
  -h, --help         Show this help
  -v, --version      Show the tool version
`

// commandAliases fold the language-named shorthands the Node CLI shipped onto
// the two generic verbs, so documented one-liners like "regravity zh"
// keep working after the rewrite. applyAliases name a locale of their own;
// restoreAliases all mean the same thing and need no locale.
var applyAliases = map[string]string{
	"zh":      "zh-CN",
	"cn":      "zh-CN",
	"chinese": "zh-CN",
}

var restoreAliases = map[string]bool{
	"en":       true,
	"english":  true,
	"official": true,
}

// localeFlagValue returns the value of --locale or --locale=... in args.
func localeFlagValue(args []string) (string, bool) {
	for i := 0; i < len(args); i++ {
		switch {
		case args[i] == "--locale" && i+1 < len(args):
			return args[i+1], true
		case strings.HasPrefix(args[i], "--locale="):
			return strings.TrimPrefix(args[i], "--locale="), true
		}
	}
	return "", false
}

// sameLocale compares locale spellings the way the store resolves them, so
// "zh", "ZH" and "zh-CN" are not treated as a conflict. It delegates to the
// core so the parser and the loader cannot drift apart.
func sameLocale(a, b string) bool {
	return core.CanonicalLocale(a) == core.CanonicalLocale(b)
}

// parsedArgs is one command line after parsing.
type parsedArgs struct {
	cmd              string
	opts             core.Options
	rehydrate        *bool
	pluginAction     string
	pluginAutoUpdate *bool
	confirm          bool
}

// parseArgs turns raw arguments into a command and its options.
//
// It is separate from RunCLI so the shorthand and conflict rules can be tested
// without starting Antigravity, closing a running instance, or touching a real
// installation.
func parseArgs(args []string) (*parsedArgs, error) {
	cmd := strings.ToLower(args[0])
	rest := args[1:]

	// -v and -h are recognized before any command name so that
	// "regravity -v" works without a subcommand; otherwise the flag is
	// mistaken for a command and reported as unknown.
	switch cmd {
	case "-v", "--version":
		return &parsedArgs{cmd: "version"}, nil
	case "-h", "--help":
		return &parsedArgs{cmd: "help"}, nil
	}

	out := &parsedArgs{opts: core.Options{Restart: true}}

	// A shorthand names its own locale. Combining one with a conflicting
	// --locale would leave the user guessing which of the two wins, so it is
	// refused rather than silently resolved.
	aliasLocale, isApplyAlias := applyAliases[cmd]
	if isApplyAlias {
		if requested, ok := localeFlagValue(rest); ok && !sameLocale(requested, aliasLocale) {
			return nil, fmt.Errorf("command %q already means --locale %s; drop one of them", cmd, aliasLocale)
		}
		out.opts.Locale = aliasLocale
		cmd = "apply"
	} else if restoreAliases[cmd] {
		if requested, ok := localeFlagValue(rest); ok && !sameLocale(requested, core.EnglishLocale) {
			return nil, fmt.Errorf("command %q already means restore; drop --locale or use apply", cmd)
		}
		cmd = "restore"
	}

	for i := 0; i < len(rest); i++ {
		arg := rest[i]
		key, val, hasEq := strings.Cut(arg, "=")
		nextVal := func(missing string) (string, error) {
			if hasEq {
				return val, nil
			}
			if i+1 >= len(rest) {
				return "", errors.New(missing)
			}
			i++
			return rest[i], nil
		}
		parseBool := func() (*bool, error) {
			if !hasEq {
				return new(true), nil
			}
			enabled, err := strconv.ParseBool(val)
			if err != nil {
				return nil, fmt.Errorf("%s expects true or false", key)
			}
			return &enabled, nil
		}
		switch key {
		case "-h", "--help":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			return &parsedArgs{cmd: "help"}, nil
		case "-v", "--version":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			return &parsedArgs{cmd: "version"}, nil
		case "--app-dir":
			v, err := nextVal("--app-dir needs a path")
			if err != nil {
				return nil, err
			}
			out.opts.AppDir = v
		case "--locale":
			v, err := nextVal("--locale needs a language code")
			if err != nil {
				return nil, err
			}
			out.opts.Locale = v
		case "--timeout":
			v, err := nextVal("--timeout needs a number of milliseconds")
			if err != nil {
				return nil, err
			}
			ms, err := strconv.Atoi(v)
			if err != nil || ms <= 0 {
				return nil, errors.New("--timeout needs a positive integer number of milliseconds within the supported integer range")
			}
			out.opts.TimeoutMs = ms
		case "--account-models":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.opts.AccountModels = b
		case "--session-metrics":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.opts.SessionMetrics = b
		case "--effort-slider":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.opts.EffortSlider = b
		case "--floating-hud":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.opts.FloatingHud = b
		case "--message-pins":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.opts.MessagePins = b
		case "--orbit-cursor":
			b, err := parseBool()
			if err != nil {
				return nil, err
			}
			style := ""
			if *b {
				style = "orbit"
			}
			out.opts.CursorStyle = &style
		case "--no-restart":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			out.opts.Restart = false
		case "--enable":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			out.rehydrate = new(true)
		case "--disable":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			out.rehydrate = new(false)
		case "--install", "--update", "--overwrite", "--remove":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			action := strings.TrimPrefix(key, "--")
			if out.pluginAction != "" && out.pluginAction != action {
				return nil, fmt.Errorf("--%s and --%s cannot be combined", out.pluginAction, action)
			}
			out.pluginAction = action
		case "--auto-update":
			flag, err := parseBool()
			if err != nil {
				return nil, err
			}
			out.pluginAutoUpdate = flag
		case "--force":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			out.opts.Force = true
		case "--yes", "-y":
			if hasEq {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			out.confirm = true
		default:
			if strings.HasPrefix(arg, "-") {
				return nil, fmt.Errorf("unknown option %q", arg)
			}
			return nil, fmt.Errorf("unexpected argument %q", arg)
		}
	}

	switch cmd {
	case "gui":
		if guiHelp == "" {
			return nil, errors.New("this CLI build has no GUI; use the Windows GUI build")
		}
	case "apply", "restore", "rehydrate", "plugin", "status", "locales", "doctor":
	default:
		return nil, fmt.Errorf("unknown command %q", cmd)
	}
	if out.rehydrate != nil && cmd != "rehydrate" {
		return nil, errors.New("--enable and --disable require the rehydrate command")
	}
	if out.pluginAction != "" && cmd != "plugin" {
		return nil, fmt.Errorf("--%s requires the plugin command", out.pluginAction)
	}
	if out.pluginAutoUpdate != nil && cmd != "plugin" {
		return nil, errors.New("--auto-update requires the plugin command")
	}
	if out.pluginAutoUpdate != nil && out.pluginAction != "" {
		return nil, fmt.Errorf("--auto-update and --%s cannot be combined", out.pluginAction)
	}
	if out.opts.SessionMetrics != nil && cmd != "apply" {
		return nil, errors.New("--session-metrics requires the apply command")
	}
	if out.opts.EffortSlider != nil && cmd != "apply" {
		return nil, errors.New("--effort-slider requires the apply command")
	}
	if out.opts.FloatingHud != nil && cmd != "apply" {
		return nil, errors.New("--floating-hud requires the apply command")
	}
	if out.opts.MessagePins != nil && cmd != "apply" {
		return nil, errors.New("--message-pins requires the apply command")
	}
	if out.opts.CursorStyle != nil && cmd != "apply" {
		return nil, errors.New("--orbit-cursor requires the apply command")
	}
	if out.opts.AccountModels != nil && cmd != "apply" {
		return nil, errors.New("--account-models requires apply")
	}
	out.opts.PreserveLanguage = cmd == "apply" && out.opts.Locale == ""
	out.cmd = cmd
	return out, nil
}

// RunCLI returns the process exit code.
func RunCLI(svc *core.Service, args []string) int {
	parsed, err := parseArgs(args)
	if err != nil {
		return fail(err.Error() + "\n\n" + usage)
	}
	cmd, opts, confirm := parsed.cmd, parsed.opts, parsed.confirm

	switch cmd {
	case "version":
		fmt.Println("regravity " + core.Version)
		return 0
	case "help":
		fmt.Print(usage)
		return 0
	}

	// One progress sink drives both the console and the window: the CLI prints
	// stages, the GUI emits them as events. Wiring it into the service rather
	// than Options is what makes the GUI advance instead of sitting on a
	// hardcoded sentence while a 4 MB archive is rewritten.
	svc.Progress = func(stage, detail string) {
		if detail != "" {
			fmt.Printf("  %s: %s\n", stage, detail)
			return
		}
		fmt.Printf("  %s\n", stage)
	}

	switch cmd {
	case "apply":
		return cliApply(svc, opts, confirm)
	case "restore":
		return cliRestore(svc, opts, confirm)
	case "rehydrate":
		return cliRehydrate(svc, parsed.rehydrate)
	case "plugin":
		return cliPlugin(svc, parsed.pluginAction, parsed.pluginAutoUpdate)
	case "doctor":
		fmt.Println(diagnostics(context.Background(), svc, opts.AppDir))
		return 0
	case "status":
		return cliStatus(svc, opts)
	case "locales":
		return cliLocales(svc)
	case "gui":
		RunGUI(svc)
		return 0
	}
	return 0
}

func cliApply(svc *core.Service, opts core.Options, confirmed bool) int {
	if !confirmed {
		if !confirmShutdown("Apply changes to the selected installation?", opts.Force) {
			return 1
		}
	}
	result, err := svc.ApplyLocale(opts)
	for _, note := range svc.Notes() {
		fmt.Println("  note:", note)
	}
	if err != nil {
		return fail(err.Error())
	}
	if result.AlreadyEnglish {
		fmt.Println("Antigravity is already using the official archive.")
		return 0
	}
	if result.Locale == core.EnglishLocale {
		fmt.Println("Changes applied. Display language follows Antigravity.")
	} else {
		fmt.Printf("Enhanced translation: %s (%s). Set Antigravity’s display language to English.\n", result.LocaleName, result.Locale)
	}
	if result.BackupPath != "" {
		fmt.Printf("  Backup saved at: %s\n", result.BackupPath)
	}
	if opts.Restart {
		if result.Relaunched {
			fmt.Println("  Antigravity has been relaunched.")
		} else {
			fmt.Println("  Could not relaunch Antigravity. Open it manually.")
		}
	}
	return 0
}

func cliRestore(svc *core.Service, opts core.Options, confirmed bool) int {
	if !confirmed {
		if !confirmShutdown("Restore the original client in the selected installation?", opts.Force) {
			return 1
		}
	}
	result, err := svc.RestoreOfficial(opts)
	for _, note := range svc.Notes() {
		fmt.Println("  note:", note)
	}
	if err != nil {
		return fail(err.Error())
	}
	if result.AlreadyEnglish {
		fmt.Println("Antigravity is already using the official archive.")
		return 0
	}
	fmt.Println("Successfully switched back to the official version.")
	if result.BackupPath != "" {
		fmt.Printf("  A copy of the localized build was saved at: %s\n", result.BackupPath)
	}
	if opts.Restart {
		if result.Relaunched {
			fmt.Println("  Antigravity has been relaunched.")
		} else {
			fmt.Println("  Could not relaunch Antigravity. Open it manually.")
		}
	}
	return 0
}

func cliStatus(svc *core.Service, opts core.Options) int {
	status, err := svc.GetStatus(opts.AppDir)
	if err != nil {
		return fail(err.Error())
	}
	fmt.Printf("App directory : %s\n", status.AppDir)
	fmt.Printf("Archive       : %s\n", status.AsarPath)
	if status.CurrentLanguage == core.EnglishLocale {
		fmt.Println("Language      : Follow Antigravity (en)")
	} else {
		fmt.Printf("Language      : %s (%s)\n", status.CurrentLanguage, status.LocaleName)
	}
	fmt.Printf("Session metrics: %s\n", enabledLabel(status.SessionMetrics))
	fmt.Printf("Accounts/models: %t\n", status.AccountModels)
	fmt.Printf("Effort slider  : %s\n", enabledLabel(status.EffortSlider))
	fmt.Printf("Floating HUD   : %s\n", enabledLabel(status.FloatingHud))
	fmt.Printf("Message pins   : %s\n", enabledLabel(status.MessagePins))
	fmt.Printf("Orbit cursor   : %s\n", enabledLabel(status.CursorStyle == "orbit"))
	fmt.Printf("Cursor style   : %s\n", status.CursorStyle)
	if status.CompactRehydrate && status.CompactRehydrateRuntime != "" {
		fmt.Printf("Context hook   : enabled (%s)\n", status.CompactRehydrateRuntime)
	} else {
		fmt.Printf("Context hook   : %s\n", enabledLabel(status.CompactRehydrate))
	}
	fmt.Printf("Clean backup  : %s (%s)\n", status.CleanBackupStatus, status.CleanBackupPath)
	if status.LastPatchedAt != nil {
		fmt.Printf("Last patched  : %s\n", *status.LastPatchedAt)
	}
	if status.StateIsStale {
		fmt.Println("Note          : the recorded state marker is stale; the archive itself was read directly.")
	}
	for _, locale := range displayLocales(svc) {
		marker := "  "
		if locale.Code == status.CurrentLanguage {
			marker = "->"
		}
		fmt.Printf("  %s %-8s %-24s %d translations, %d%% coverage\n",
			marker, locale.Code, locale.Name, locale.Translations, locale.Coverage)
	}
	return 0
}

func cliRehydrate(svc *core.Service, toggle *bool) int {
	var (
		st  *core.RehydrateStatus
		err error
	)
	if toggle == nil {
		st, err = svc.GetRehydrateStatus()
	} else {
		st, err = svc.SetRehydrateEnabled(*toggle)
	}
	if err != nil {
		return fail(err.Error())
	}
	if st.Enabled {
		fmt.Printf("Context recovery hook: enabled (%s)\n", st.Runtime)
		fmt.Printf("  Config: %s\n", st.HooksPath)
		fmt.Printf("  Script: %s\n", st.ScriptPath)
	} else {
		fmt.Println("Context recovery hook: disabled")
		if st.HooksPath != "" {
			fmt.Printf("  Config: %s\n", st.HooksPath)
		}
	}
	return 0
}

func cliPlugin(svc *core.Service, action string, autoUpdate *bool) int {
	var (
		st  *core.CompanionPluginStatus
		err error
	)
	if autoUpdate != nil {
		st, err = svc.SetCompanionPluginAutoUpdate(*autoUpdate)
	} else {
		switch action {
		case "":
			st, err = svc.GetCompanionPluginStatus()
		case "install":
			st, err = svc.InstallCompanionPlugin()
		case "update":
			st, err = svc.UpdateCompanionPlugin(false)
		case "overwrite":
			st, err = svc.UpdateCompanionPlugin(true)
		case "remove":
			st, err = svc.RemoveCompanionPlugin()
		default:
			return fail("unknown plugin action: " + action)
		}
	}
	if err != nil {
		return fail(err.Error())
	}
	if !st.Available {
		fmt.Println("Companion plugin: unavailable in this build")
		return 0
	}
	if !st.Installed {
		fmt.Println("Companion plugin: not installed")
		fmt.Printf("  Target: %s\n", st.InstallDir)
		return 0
	}
	state := "up to date"
	if st.HasLocalEdits && st.UpdateAvailable {
		state = "update available (local edits preserved)"
	} else if st.HasLocalEdits {
		state = "local edits detected"
	} else if st.UpdateAvailable {
		state = "update available"
	}
	fmt.Printf("Companion plugin: installed (%s)\n", state)
	fmt.Printf("  Directory: %s\n", st.InstallDir)
	autoLabel := "off"
	if st.AutoUpdate {
		autoLabel = "on (unmodified files only)"
	}
	fmt.Printf("  Auto update: %s\n", autoLabel)
	if len(st.OutdatedFiles) > 0 {
		fmt.Printf("  Outdated : %s\n", strings.Join(st.OutdatedFiles, ", "))
	}
	if len(st.ModifiedFiles) > 0 {
		fmt.Printf("  Modified : %s\n", strings.Join(st.ModifiedFiles, ", "))
	}
	return 0
}

func cliLocales(svc *core.Service) int {
	for _, locale := range displayLocales(svc) {
		fmt.Printf("%-8s %-24s %-24s %5d translations  %3d%% coverage\n",
			locale.Code, locale.Name, locale.EnglishName, locale.Translations, locale.Coverage)
	}
	return 0
}

func enabledLabel(on bool) string {
	if on {
		return "enabled"
	}
	return "disabled"
}

func displayLocales(svc *core.Service) []core.LocaleInfo {
	locales, err := svc.DescribeLocales()
	if err != nil {
		return nil
	}
	for i := range locales {
		if locales[i].Code == core.EnglishLocale {
			locales[i].Name = "Follow Antigravity"
			locales[i].EnglishName = ""
		}
	}
	return locales
}

func fail(msg string) int {
	fmt.Fprintln(os.Stderr, "error:", msg)
	return 1
}

// confirmShutdown asks before the tool closes a running application. Patching
// app.asar requires the app to be closed, and doing that without asking would
// discard unsaved work.
func confirmShutdown(what string, force bool) bool {
	fmt.Println(what)
	if force {
		fmt.Println("If Antigravity is running, it will be force-closed. Unsaved work may be lost.")
	} else {
		fmt.Println("If Antigravity is running, it will be asked to close. The operation stops if it stays open.")
	}
	fmt.Print("Continue? [y/N] ")
	reader := bufio.NewReader(os.Stdin)
	line, err := reader.ReadString('\n')
	if err != nil && line == "" {
		return false
	}
	answer := strings.ToLower(strings.TrimSpace(line))
	return answer == "y" || answer == "yes"
}

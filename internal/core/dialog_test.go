package core

import (
	"strings"
	"testing"

	"github.com/dop251/goja"
)

func TestPatchMainInitializesElectronBeforeDialogs(t *testing.T) {
	store := newTestService(t).store
	loc, err := store.LoadLocale(DefaultLocale)
	if err != nil {
		t.Fatal(err)
	}
	fragment, err := store.buildDialogFragment(loc)
	if err != nil {
		t.Fatal(err)
	}
	const source = `function showMessageBox() {}
function require() { return {dialog: {showMessageBox}, ipcMain: {on() {}}}; }
const electron_1 = require("electron");
if (electron_1.dialog.showMessageBox === showMessageBox) throw Error("dialogs missing");
`
	for name, input := range map[string]string{
		"fresh":     source,
		"misplaced": injectFragment(source, fragment, nil, "const electron_1 ="),
	} {
		t.Run(name, func(t *testing.T) {
			main, err := patchMain(input, loc, fragment)
			if err != nil {
				t.Fatal(err)
			}
			if _, err := goja.New().RunString(main); err != nil {
				t.Fatal(err)
			}
			again, err := patchMain(main, loc, fragment)
			if err != nil || again != main || strings.Count(main, "installLocaleDialogs") != 1 {
				t.Fatalf("reapplying dialogs must preserve a single stable block: %v", err)
			}
		})
	}
}

func TestNativeDialogTranslationPreservesOptions(t *testing.T) {
	store := newTestService(t).store
	loc, err := store.LoadLocale(DefaultLocale)
	if err != nil {
		t.Fatal(err)
	}
	fragment, err := store.buildDialogFragment(loc)
	if err != nil {
		t.Fatal(err)
	}
	js := goja.New()
	_, err = js.RunString(`
const dialog = {
    showMessageBox(...args) { return args; },
    showMessageBoxSync(...args) { return args; },
    showErrorBox(title, content) { return [title, content]; },
    showOpenDialog(...args) { return args; },
    showOpenDialogSync(...args) { return args; },
};
const electron_1 = {dialog};
const win = {};
` + fragment + `
const quit = dialog.showMessageBox(win, {
    title: 'Confirm Quit', message: 'Are you sure you want to quit?', buttons: ['Cancel', 'Quit'], cancelId: 0,
});
const update = dialog.showMessageBoxSync({
    title: 'Check for Updates', message: 'No updates available', buttons: ['OK'], defaultId: 0,
});
const wsl = dialog.showMessageBox({
    type: 'warning', title: 'WSL distro not found', message: 'The WSL distro "My Distro $& {1}" is no longer installed.',
    detail: 'Antigravity opened on Windows instead.',
});
const conn = dialog.showMessageBox(win, {
    type: 'info', title: 'Connection info', message: 'https://example.com',
    detail: 'Connection is secure\nIssued to: example.com\nError: ERR_CERT',
    buttons: ['OK'],
});
const clip = dialog.showMessageBox(win, {
    title: 'Clipboard access', message: 'https://app.example wants to read your clipboard.',
    detail: 'Only allow clipboard access if you expect this site to paste text or data.',
    buttons: ['Allow', 'Block'],
});
const dev = dialog.showMessageBox(win, {
    title: 'Connect a device', message: 'https://app.example wants to connect to a USB device',
    detail: 'Select a device:', buttons: ['My Device', 'Cancel'],
});
const passkey = dialog.showMessageBox(win, {
    title: 'Choose a Passkey', message: 'Sign in to this site',
    detail: 'Select a passkey account to continue:', buttons: ['alice@example.com', 'Cancel'],
});
const winfs = dialog.showMessageBox({
    type: 'warning', message: 'Folder is on the Windows filesystem', detail: '/mnt/c/proj',
});
const sshCfg = dialog.showMessageBox(win, {
    title: 'Choose another SSH config file', message: 'bad.conf can\'t be the SSH config file',
    buttons: ['Choose Another File…', 'Cancel'],
});
const sshStop = dialog.showMessageBox(win, {
    title: 'Stop SSH server', message: 'Stop the Antigravity server on devbox?',
    detail: 'Agents running on this host will stop and its window will close. The server starts again the next time you connect.',
    buttons: ['Stop Server', 'Cancel'],
});
const sshPrompt = dialog.showMessageBox(win, {
    title: 'SSH: devbox', message: 'Trust host?', detail: 'SHA256:abc', buttons: ['Yes', 'No'],
});
const errBox = dialog.showErrorBox('Cannot open folder', 'raw error detail');
const errOther = dialog.showErrorBox('Custom Error', 'raw');
const openSingle = dialog.showOpenDialog({ title: 'Open workspace' });
const openWin = dialog.showOpenDialogSync(win, { title: 'Choose an SSH config file' });
const unrelated = {title: 'Check for Updates', message: 'Network error', buttons: ['OK']};
`)
	if err != nil {
		t.Fatal(err)
	}
	for expr, want := range map[string]string{
		"quit[0] === win":                "true",
		"quit[1].buttons.join('/')":      "取消/退出",
		"quit[1].cancelId":               "0",
		"update[0].title":                "检查更新",
		"update[0].message":              "暂无可用更新",
		"update[0].buttons[0]":           "确定",
		"update[0].defaultId":            "0",
		"wsl[0].type":                    "warning",
		"wsl[0].title":                   "找不到 WSL 发行版",
		"wsl[0].message":                 "WSL 发行版“My Distro $& {1}”已卸载。",
		"wsl[0].detail":                  "Antigravity 已改在 Windows 中打开。",
		"conn[1].title":                  "连接信息",
		"conn[1].message":                "https://example.com",
		"conn[1].detail":                 "连接安全\n颁发给：example.com\n错误：ERR_CERT",
		"conn[1].buttons[0]":             "确定",
		"clip[1].title":                  "剪贴板访问",
		"clip[1].message":                "https://app.example 想要读取您的剪贴板。",
		"clip[1].buttons.join('/')":      "允许/阻止",
		"dev[1].title":                   "连接设备",
		"dev[1].message":                 "https://app.example 想要连接到 USB 设备",
		"dev[1].detail":                  "选择设备：",
		"dev[1].buttons.join('/')":       "My Device/取消",
		"passkey[1].title":               "选择通行密钥",
		"passkey[1].message":             "登录此网站",
		"passkey[1].buttons.join('/')":   "alice@example.com/取消",
		"winfs[0].message":               "文件夹位于 Windows 文件系统上",
		"winfs[0].detail":                "/mnt/c/proj",
		"sshCfg[1].title":                "选择其他 SSH 配置文件",
		"sshCfg[1].message":              "bad.conf 不能用作 SSH 配置文件",
		"sshCfg[1].buttons.join('/')":    "选择其他文件…/取消",
		"sshStop[1].title":               "停止 SSH 服务器",
		"sshStop[1].message":             "停止 devbox 上的 Antigravity 服务器？",
		"sshStop[1].buttons.join('/')":   "停止服务器/取消",
		"sshPrompt[1].title":             "SSH: devbox",
		"sshPrompt[1].message":           "Trust host?",
		"sshPrompt[1].buttons.join('/')": "是/否",
		"errBox.join('|')":               "无法打开文件夹|raw error detail",
		"errOther.join('|')":             "Custom Error|raw",
		"openSingle[0].title":            "打开工作区",
		"openWin[0] === win":             "true",
		"openWin[1].title":               "选择 SSH 配置文件",
		"dialog.showMessageBox(unrelated)[0] === unrelated": "true",
	} {
		got, err := js.RunString(expr)
		if err != nil || got.String() != want {
			t.Errorf("%s: got %v, %v, want %q", expr, got, err, want)
		}
	}
}

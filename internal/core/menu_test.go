package core

import (
	"os"
	"testing"

	"github.com/dop251/goja"
)

// The WSL menu is populated after the initial menu has already been localized.
// Exercise the resulting JavaScript so a translated File label cannot prevent
// insertion and a later setApplicationMenu cannot expose untranslated items.
func TestPatchedMenuTranslatesAsynchronousWslItems(t *testing.T) {
	assets := os.DirFS("../..")
	store, err := NewLocaleStore(assets, assets, "assets/locales", "assets/patches")
	if err != nil {
		t.Fatal(err)
	}
	loc, err := store.LoadLocale(DefaultLocale)
	if err != nil {
		t.Fatal(err)
	}
	fragment, err := store.buildMenuFragment(loc)
	if err != nil {
		t.Fatal(err)
	}
	source := `
const installs = [];
const menu = {items: [{label: 'File', submenu: {items: [], insert(index, item) { this.items.splice(index, 0, item); }}}]};
const electron_1 = {Menu: {setApplicationMenu(value) { installs.push(JSON.parse(JSON.stringify(value))); }}};
function setupApplicationMenu() {
    // Re-apply the menu so the change takes effect.
    electron_1.Menu.setApplicationMenu(menu);
    void addWslConnectMenu(menu);
}
async function addWslConnectMenu(menu) {
    await Promise.resolve();
    addItemToSubmenu(menu, 'File', 0, {label: 'Connect to WSL', submenu: {items: [{label: 'Ubuntu'}]}});
    addItemToSubmenu(menu, 'File', 1, {label: 'Reopen Locally'});
    electron_1.Menu.setApplicationMenu(menu);
}
function addItemToSubmenu(appMenu, submenuLabel, position, item) {
    const submenuItem = appMenu.items.find((item) => item.label === submenuLabel);
    if (!submenuItem?.submenu) return;
    submenuItem.submenu.insert(position, item);
}
`
	patched, err := patchMenu(source, fragment)
	if err != nil {
		t.Fatal(err)
	}
	again, err := patchMenu(patched, fragment)
	if err != nil || again != patched {
		t.Fatalf("menu patch is not idempotent: %v", err)
	}
	runtime := goja.New()
	if _, err := runtime.RunString(patched + "\nsetupApplicationMenu();"); err != nil {
		t.Fatal(err)
	}
	checks := map[string]string{
		"String(installs.length)":                                      "2",
		"installs[0].items[0].label":                                   loc.Menu["File"],
		"installs[1].items[0].submenu.items[0].label":                  loc.Menu["Connect to WSL"],
		"installs[1].items[0].submenu.items[1].label":                  loc.Menu["Reopen Locally"],
		"installs[1].items[0].submenu.items[0].submenu.items[0].label": "Ubuntu",
	}
	for expr, want := range checks {
		got, err := runtime.RunString(expr)
		if err != nil {
			t.Fatalf("%s: %v", expr, err)
		}
		if got.String() != want {
			t.Errorf("%s = %q, want %q", expr, got.String(), want)
		}
	}
}

func TestPatchTrayUpdaterAndPopupSecurity(t *testing.T) {
	assets := os.DirFS("../..")
	store, err := NewLocaleStore(assets, assets, "assets/locales", "assets/patches")
	if err != nil {
		t.Fatal(err)
	}
	loc, err := store.LoadLocale(DefaultLocale)
	if err != nil {
		t.Fatal(err)
	}
	fragment, err := store.buildMenuFragment(loc)
	if err != nil {
		t.Fatal(err)
	}

	traySrc := `
const applied = [];
const tray = { setContextMenu(m) { applied.push(JSON.parse(JSON.stringify(m))); } };
function testTray() {
    const contextMenu = { items: [
        { label: 'No agents running' },
        { label: '1 agent running' },
        { label: '3 agents running' },
        { label: 'Open Antigravity' },
        { label: 'Quit' },
        { label: 'Stop all desktop agents' },
        { label: 'Review in Hub' },
        { label: 'Deny && Stop' },
        { label: 'Agent — Chrome · Needs confirmation' },
        { label: 'Helper — Safari · Working' },
        { label: 'Ubuntu' },
    ]};
    tray.setContextMenu(contextMenu);
    const nextMenu = { items: [{ label: 'Stop' }, { label: "My App · You're in control" }] };
    tray.setContextMenu(nextMenu);
}
`
	patchedTray, err := patchTray(traySrc, fragment)
	if err != nil {
		t.Fatal(err)
	}
	if again, err := patchTray(patchedTray, fragment); err != nil || again != patchedTray {
		t.Fatalf("tray patch is not idempotent: %v", err)
	}
	rt := goja.New()
	if _, err := rt.RunString(patchedTray + "\ntestTray();"); err != nil {
		t.Fatal(err)
	}
	for expr, want := range map[string]string{
		"applied[0].items[0].label":  loc.Menu["No agents running"],
		"applied[0].items[1].label":  "1 个智能体正在运行",
		"applied[0].items[2].label":  "3 个智能体正在运行",
		"applied[0].items[3].label":  loc.Menu["Open Antigravity"],
		"applied[0].items[4].label":  loc.Menu["Quit"],
		"applied[0].items[5].label":  loc.Menu["Stop all desktop agents"],
		"applied[0].items[6].label":  loc.Menu["Review in Hub"],
		"applied[0].items[7].label":  loc.Menu["Deny && Stop"],
		"applied[0].items[8].label":  "Agent — Chrome · " + loc.Menu["Needs confirmation"],
		"applied[0].items[9].label":  "Helper — Safari · " + loc.Menu["Working"],
		"applied[0].items[10].label": "Ubuntu",
		"applied[1].items[0].label":  loc.Menu["Stop"],
		"applied[1].items[1].label":  "My App · " + loc.Menu["You're in control"],
	} {
		got, err := rt.RunString(expr)
		if err != nil || got.String() != want {
			t.Errorf("tray %s = %v, %v; want %q", expr, got, err, want)
		}
	}

	updaterSrc := `
const item = { label: '' };
const electron_1 = { Menu: { getApplicationMenu() { return { getMenuItemById() { return item; } }; } } };
const exports = { updateActions: { 'Checking for Updates...': undefined } };
function updateMenuState(step) {
    const menu = electron_1.Menu.getApplicationMenu();
    if (menu) {
        const item = menu.getMenuItemById('check-for-updates');
        if (item) {
            item.label = step;
            item.enabled = exports.updateActions[step] !== undefined;
        }
    }
}
`
	patchedUpdater, err := patchUpdater(updaterSrc, fragment)
	if err != nil {
		t.Fatal(err)
	}
	if again, err := patchUpdater(patchedUpdater, fragment); err != nil || again != patchedUpdater {
		t.Fatalf("updater patch is not idempotent: %v", err)
	}
	rtUpd := goja.New()
	if _, err := rtUpd.RunString(patchedUpdater + "\nupdateMenuState('Checking for Updates...');"); err != nil {
		t.Fatal(err)
	}
	if got, err := rtUpd.RunString("item.label"); err != nil || got.String() != loc.Menu["Checking for Updates..."] {
		t.Errorf("updater label = %v, %v; want %q", got, err, loc.Menu["Checking for Updates..."])
	}

	popupSrc := `
let built;
const electron_1 = { Menu: { buildFromTemplate(items) { built = items; return { popup() {} }; } } };
function show() {
    electron_1.Menu.buildFromTemplate([
        {
            label: 'Connection info…',
        },
    ]).popup({});
}
`
	patchedPopup, err := patchWebviewPopupSecurity(popupSrc, fragment)
	if err != nil {
		t.Fatal(err)
	}
	if again, err := patchWebviewPopupSecurity(patchedPopup, fragment); err != nil || again != patchedPopup {
		t.Fatalf("popup patch is not idempotent: %v", err)
	}
	rtPopup := goja.New()
	if _, err := rtPopup.RunString(patchedPopup + "\nshow();"); err != nil {
		t.Fatal(err)
	}
	if got, err := rtPopup.RunString("built[0].label"); err != nil || got.String() != loc.Menu["Connection info…"] {
		t.Errorf("popup label = %v, %v; want %q", got, err, loc.Menu["Connection info…"])
	}
}

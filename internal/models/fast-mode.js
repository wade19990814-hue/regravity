// The local chat composer owns the selected model. Read its committed picker
// context in the page world, keeping Electron IPC in the isolated preload.
(() => {
  if (window.top !== window || !/^https:\/\/127\.0\.0\.1:\d+$/.test(location.origin)) return;
  const { ipcRenderer, contextBridge } = require('electron');
  const selector = 'button[data-testid="model-selector-trigger"]';
  const locale = __REGRAVITY_LOCALE__;
  const text = locale === 'zh-CN' ? ['快速模式', ' 倍速度', '用量更多', '切换失败，点击重试']
    : locale === 'zh-Hant' ? ['快速模式', ' 倍速度', '用量更多', '切換失敗，點選重試']
    : ['Fast mode', '× speed', 'More usage', 'Could not switch. Click to retry.'];
  let serial = 0;
  let options = {}, revision = 0;
  const controls = new Map();
  function selectedIds(selector) {
    return Array.from(document.querySelectorAll(selector), trigger => {
      const key = Object.keys(trigger).find(k => k.startsWith('__reactFiber$'));
      const path = [];
      let root = trigger[key];
      while (root?.return) { path.push(root); root = root.return; }
      let node = root?.stateNode?.current;
      let id;
      for (let i = path.length - 1; node && i >= 0; i--) {
        let child = node.child;
        while (child && child !== path[i] && child !== path[i].alternate) child = child.sibling;
        node = child;
        const value = node?.memoizedProps?.value;
        if (value?.effortIndex instanceof Map) id = value.selectedModel?.modelId;
      }
      return node && typeof id === 'string' ? id : '';
    });
  }
  function sync() {
    const triggers = [...document.querySelectorAll(selector)];
    let ids = [];
    if (triggers.length && Object.keys(options).length) {
      try { ids = contextBridge.executeInMainWorld({func: selectedIds, args: [selector]}); }
      catch { /* The native trigger still carries its catalogue label. */ }
    }
    for (const [trigger, button] of controls) {
      if (!triggers.includes(trigger)) { button.remove(); controls.delete(trigger); }
    }
    triggers.forEach((trigger, i) => {
      const group = ids[i] ? ids[i].match(/^regravity-chatgpt-[a-f0-9]{12}(?=-|$)/)?.[0] :
        Object.keys(options).find(id => options[id].labels?.includes(trigger.dataset.modelLabel));
      let button = controls.get(trigger);
      if (!Object.hasOwn(options, group)) {
        button?.remove(); controls.delete(trigger); return;
      }
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.dataset.regravityFast = '';
        button.setAttribute('aria-label', text[0]);
        button.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M13.6 2.8 4.4 13.2c-.6.7-.1 1.8.8 1.8h5.3l-1.1 6c-.2 1 1 1.5 1.6.8l9-11.1c.6-.7.1-1.7-.8-1.7h-5.1l1.1-5.4c.2-1-1-1.6-1.6-.8Z"/></svg>';
        const tip = document.createElement('span');
        tip.popover = 'manual';
        tip.id = 'regravity-speed-tip-' + ++serial;
        tip.setAttribute('role', 'tooltip');
        tip.dataset.regravitySpeedTip = '';
        tip.append(document.createElement('strong'), document.createElement('span'));
        tip.lastChild.textContent = text[2];
        button.append(tip);
        button.setAttribute('aria-describedby', tip.id);
        const show = () => tip.showPopover({source: button});
        const hide = () => tip.hidePopover();
        button.addEventListener('pointerenter', show);
        button.addEventListener('pointerleave', () => { if (!button.matches(':focus-visible')) hide(); });
        button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(); });
        button.addEventListener('blur', hide);
        button.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
        controls.set(trigger, button);
        button.addEventListener('click', async () => {
          const group = button.dataset.group;
          button.disabled = true;
          try {
            await ipcRenderer.invoke('regravity:speed', group, !options[group].enabled);
            await refresh();
          } catch { if (button.isConnected) { tip.firstChild.textContent = text[3]; show(); } }
          finally { button.disabled = false; }
        });
      }
      if (trigger.nextElementSibling !== button) trigger.after(button);
      button.dataset.group = group;
      const {enabled, multiplier} = options[group];
      button.setAttribute('aria-pressed', String(enabled));
      button.lastChild.firstChild.textContent = multiplier ? multiplier + text[1] : text[0];
    });
  }
  async function refresh() {
    const version = ++revision;
    const result = await ipcRenderer.invoke('regravity:speed');
    if (version === revision) { options = result; sync(); }
  }
  function start() {
    const style = document.createElement('style');
    style.textContent = `
      div:has(> [data-regravity-fast]) {display:inline-flex;align-items:center;flex-wrap:nowrap}
      [data-regravity-fast] {display:inline-grid;place-items:center;width:26px;height:26px;flex:none;padding:0;border:0;border-radius:7px;background:transparent;color:inherit;cursor:pointer}
      [data-regravity-fast]:is(:hover,:focus-visible) {background:color-mix(in srgb,currentColor 8%,transparent)}
      [data-regravity-fast] svg {stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;fill:none;opacity:.52}
      [data-regravity-fast][aria-pressed="true"] svg {fill:currentColor;opacity:1}
      [data-regravity-speed-tip] {position:fixed;position-area:top;position-try-fallbacks:flip-block;inset:auto;margin:0 0 5px;border:0;border-radius:12px;background:#1b1c1e;color:#fff;padding:6px 11px;font:500 13px/1.35 system-ui,sans-serif;text-align:center;white-space:nowrap;box-shadow:0 5px 15px #0002;pointer-events:none}
      [data-regravity-speed-tip] strong,[data-regravity-speed-tip] span {display:block}
      [data-regravity-speed-tip] span {color:#bcbdbf;font-weight:400}
    `;
    document.head.append(style);
    const update = () => refresh().catch(() => {});
    ipcRenderer.on('regravity:speed-changed', update);
    window.addEventListener('focus', update);
    new MutationObserver(records => {
      if (!Object.keys(options).length && records.some(r => [...r.addedNodes].some(n =>
        n.nodeType === 1 && (n.matches(selector) || n.querySelector(selector))))) { update(); return; }
      if (records.some(r => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some(n =>
        n.nodeType === 1 && (n.matches(selector + ',[data-regravity-fast]') || n.querySelector(selector))))) sync();
    }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['data-model-label']});
    update();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();

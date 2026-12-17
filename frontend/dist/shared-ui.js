'use strict';

// Shared host-agnostic UI helpers reused by both the desktop setup window
// (frontend/dist/shared-ui.js) and the standalone MCP App plugin
// (plugins/regravity/server/shared-ui.js). Kept byte-identical by
// scripts/check-design-tokens.cjs.
(function (global) {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTokensCompact(n) {
    var num = Number(n || 0);
    if (!Number.isFinite(num) || num <= 0) return '0';
    if (num >= 1e9) return (num / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(Math.round(num));
  }

  function formatBytesShort(bytes) {
    var n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return Math.round(n) + ' B';
  }

  function formatCostUSD(usd) {
    var v = Number(usd || 0);
    if (!Number.isFinite(v) || v <= 0) return '$0.00';
    if (v < 0.01) return '<$0.01';
    return '$' + v.toFixed(2);
  }

  var infoTipsInitialized = false;

  // Shared viewport-clamped floating popover for inline .info-tip badges.
  function initInfoTips() {
    if (infoTipsInitialized || typeof document === 'undefined' || !document.body) return;
    infoTipsInitialized = true;

    var pop = document.createElement('div');
    pop.className = 'info-tip-pop hidden';
    pop.setAttribute('role', 'tooltip');
    document.body.appendChild(pop);
    var activeTip = null;

    function placePop(tip) {
      var textEl = tip.querySelector('.info-tip-text');
      var text = (textEl && textEl.textContent ? textEl.textContent.trim() : '') ||
        (tip.getAttribute('data-tip') || '').trim();
      if (!text) return;
      pop.textContent = text;
      pop.classList.remove('hidden');
      pop.classList.remove('is-open');
      var rect = tip.getBoundingClientRect();
      var popRect = pop.getBoundingClientRect();
      var margin = 10;
      var left = rect.left + rect.width / 2 - popRect.width / 2;
      left = Math.max(margin, Math.min(window.innerWidth - popRect.width - margin, left));
      var top = rect.top - popRect.height - 8;
      if (top < margin) top = rect.bottom + 8;
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
      pop.classList.add('is-open');
    }

    function hidePop() {
      activeTip = null;
      pop.classList.remove('is-open');
      pop.classList.add('hidden');
    }

    document.addEventListener('pointerover', function (e) {
      var tip = e.target && e.target.closest ? e.target.closest('.info-tip') : null;
      if (!tip || tip === activeTip) return;
      activeTip = tip;
      placePop(tip);
    });
    document.addEventListener('pointerout', function (e) {
      if (!activeTip) return;
      var next = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.info-tip') : null;
      if (next !== activeTip) hidePop();
    });
    document.addEventListener('focusin', function (e) {
      var tip = e.target && e.target.closest ? e.target.closest('.info-tip') : null;
      if (!tip) return;
      activeTip = tip;
      placePop(tip);
    });
    document.addEventListener('focusout', function (e) {
      if (activeTip && e.target && e.target.closest && e.target.closest('.info-tip') === activeTip) hidePop();
    });
    document.addEventListener('click', function (e) {
      var tip = e.target && e.target.closest ? e.target.closest('.info-tip') : null;
      if (!tip) return;
      // Clicking an info icon inside a <label> shows/toggles the tip without flipping the switch.
      e.preventDefault();
      e.stopPropagation();
      if (activeTip === tip && !pop.classList.contains('hidden')) hidePop();
      else { activeTip = tip; placePop(tip); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activeTip) hidePop();
    });
    window.addEventListener('scroll', hidePop, true);
    window.addEventListener('resize', hidePop);
  }

  global.RegravitySharedUI = {
    escapeHtml: escapeHtml,
    formatTokensCompact: formatTokensCompact,
    formatBytesShort: formatBytesShort,
    formatCostUSD: formatCostUSD,
    initInfoTips: initInfoTips,
  };
})(typeof window !== 'undefined' ? window : globalThis);

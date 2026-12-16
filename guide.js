// Behaviour for the living style guide page (index.html) only.
// 1. Builds the code panel and Copy code button for every .g-example.
// 2. Computes contrast ratings from the live token values.
// 3. Highlights the current section in the contents list.
(function () {
  'use strict';

  /* ---------- 1. Code panels ---------- */
  function dedent(text) {
    var lines = text.replace(/\t/g, '  ').replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
    var min = Infinity;
    lines.forEach(function (l) { if (l.trim()) min = Math.min(min, l.match(/^ */)[0].length); });
    return lines.map(function (l) { return l.slice(min === Infinity ? 0 : min); }).join('\n');
  }

  function sourceFor(example) {
    var explicit = example.querySelector('script[type="text/plain"]');
    if (explicit) return dedent(explicit.textContent);
    var preview = example.querySelector('.g-example__preview');
    var clone = preview.cloneNode(true);
    clone.querySelectorAll('[data-demo-only]').forEach(function (n) { n.remove(); });
    // Unwrap guide-only layout wrappers (classes starting g-) so copied code
    // contains only tl- components that exist in components.css.
    clone.querySelectorAll('[class]').forEach(function (n) {
      var classes = n.className.split(/\s+/).filter(Boolean);
      if (classes.length && classes.every(function (c) { return c.indexOf('g-') === 0; }) && n.tagName === 'DIV') {
        while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n);
        n.remove();
      }
    });
    return dedent(clone.innerHTML)
      .replace(/ checked=""/g, ' checked')
      .replace(/ disabled=""/g, ' disabled')
      .replace(/ open=""/g, ' open');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  var live = document.getElementById('copy-status');

  function wireCopy(button, getText) {
    var label = button.textContent;
    button.addEventListener('click', function () {
      copyText(getText()).then(function () {
        button.textContent = 'Copied';
        button.setAttribute('data-copied', '');
        if (live) live.textContent = 'Code copied to clipboard.';
        setTimeout(function () { button.textContent = label; button.removeAttribute('data-copied'); }, 1800);
      }, function () {
        button.textContent = 'Press Ctrl+C';
        setTimeout(function () { button.textContent = label; }, 1800);
      });
    });
  }

  document.querySelectorAll('.g-example').forEach(function (example, i) {
    var code = sourceFor(example);
    var name = example.getAttribute('data-name') || 'example';
    var bar = document.createElement('div');
    bar.className = 'g-example__bar';
    bar.innerHTML =
      '<span>' + (example.getAttribute('data-lang') || 'HTML') + '</span>' +
      '<button type="button" class="tl-btn tl-btn--primary tl-btn--sm g-copy">' + (example.getAttribute('data-copy-label') || 'Copy code') + '</button>' +
      (example.hasAttribute('data-no-source') ? '' : '<details><summary>Show code</summary><pre tabindex="0"><code></code></pre></details>');
    if (bar.querySelector('code')) bar.querySelector('code').textContent = code;
    var btn = bar.querySelector('.g-copy');
    btn.setAttribute('aria-label', btn.textContent + ': ' + name);
    wireCopy(btn, function () { return code; });
    example.appendChild(bar);
  });

  document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
    var target = document.getElementById(btn.getAttribute('data-copy-target'));
    wireCopy(btn, function () { return target.textContent.trim(); });
  });

  /* ---------- 2. Contrast ratings from live tokens ---------- */
  var rootStyle = getComputedStyle(document.documentElement);
  function tokenHex(name) {
    var v = name.charAt(0) === '#' ? name : rootStyle.getPropertyValue(name).trim();
    if (v.indexOf('var(') === 0) return tokenHex(v.slice(4, -1).trim());
    return v;
  }
  function lum(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    return [0, 2, 4].map(function (i) {
      var c = parseInt(h.substr(i, 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }).reduce(function (sum, c, i) { return sum + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function ratio(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function rating(r) {
    if (r >= 7) return 'AAA';
    if (r >= 4.5) return 'AA';
    if (r >= 3) return 'AA large / UI only';
    return 'Decorative only';
  }
  document.querySelectorAll('[data-contrast]').forEach(function (el) {
    var parts = el.getAttribute('data-contrast').split(' on ');
    var r = ratio(tokenHex(parts[0]), tokenHex(parts[1]));
    var out = el.querySelector('.g-rating') || el;
    out.textContent = r.toFixed(2) + ':1 · ' + rating(r);
  });
  document.querySelectorAll('[data-hex]').forEach(function (el) {
    el.textContent = tokenHex(el.getAttribute('data-hex')).toUpperCase();
  });

  /* ---------- 3. Contents highlighting ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.g-toc a'));
  if ('IntersectionObserver' in window && links.length) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && byId[e.target.id]) {
          links.forEach(function (a) { a.removeAttribute('aria-current'); });
          byId[e.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) obs.observe(s); });
  }
})();

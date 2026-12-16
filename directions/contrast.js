// Fills in the contrast table on each direction page.
// Each row carries data-fg and data-bg hex values; the ratio is computed
// with the WCAG 2.x relative-luminance formula so the numbers never drift
// from the colors actually listed.
(function () {
  function channel(v) {
    v = v / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  function luminance(hex) {
    var h = hex.replace('#', '');
    var r = channel(parseInt(h.slice(0, 2), 16));
    var g = channel(parseInt(h.slice(2, 4), 16));
    var b = channel(parseInt(h.slice(4, 6), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a, b) {
    var x = luminance(a), y = luminance(b);
    var hi = Math.max(x, y), lo = Math.min(x, y);
    return (hi + 0.05) / (lo + 0.05);
  }
  var rows = document.querySelectorAll('[data-fg][data-bg]');
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var r = ratio(row.getAttribute('data-fg'), row.getAttribute('data-bg'));
    var use = row.getAttribute('data-use') || 'text';
    var need = use === 'large' || use === 'ui' ? 3 : 4.5;
    row.querySelector('.ratio').textContent = r.toFixed(2) + ':1';
    row.querySelector('.verdict').textContent = r >= need ? 'Passes AA' : 'Fails AA';
  }
})();

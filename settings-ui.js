/* أرقام مستويات الصوت والحساسية جنب كل شريط */
(function () {
  function num(v) { return String(v); }
  function sync() {
    var m = document.getElementById('musicVol'), s = document.getElementById('sfxVol'), n = document.getElementById('sensVol');
    var a = document.getElementById('musicVal'), b = document.getElementById('sfxVal'), c = document.getElementById('sensVal');
    if (m && a) a.textContent = num(m.value);
    if (s && b) b.textContent = num(s.value);
    if (n && c) c.textContent = num(n.value) + '%';
  }
  function bind() {
    ['musicVol', 'sfxVol', 'sensVol'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e && !e.dataset.volBound) {
        e.dataset.volBound = '1';
        e.addEventListener('input', sync);
        e.addEventListener('change', sync);
      }
    });
    sync();
  }
  document.addEventListener('pointerdown', function () { setTimeout(bind, 30); }, true);
  document.addEventListener('click', function () { setTimeout(bind, 60); }, true);
  if (document.readyState !== 'loading') bind();
  else document.addEventListener('DOMContentLoaded', bind);
  setInterval(sync, 1200);
})();

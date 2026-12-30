// Before the first picture: the language of the reader, and whether this is a Windows computer or a phone.
(function () {
  var root = document.documentElement, asked = /[?&]lang=(ar|en)\b/.exec(location.search), kept = null;
  try { kept = localStorage.getItem('lang'); } catch (e) { /* not allowed to keep anything */ }
  var lang = asked ? asked[1] : kept === 'ar' || kept === 'en' ? kept : /^ar\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'ar' : 'en';
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  var who = navigator.userAgent, windows = /Windows NT/.test(who);
  if (!windows && (/Android|iPhone|iPad|iPod|Mobile/i.test(who) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(who)))) root.classList.add('phone');
})();

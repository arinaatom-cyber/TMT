// Keep supporting pages in the theme selected on the organ map.
(() => {
  function applySavedTheme() {
    let theme = 'dark';
    try {
      if (localStorage.getItem('tmt-theme') === 'light') theme = 'light';
    } catch (_) { /* Storage can be disabled; the default theme still works. */ }
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  }
  applySavedTheme();
  window.addEventListener('storage', event => {
    if (event.key === 'tmt-theme') applySavedTheme();
  });
})();

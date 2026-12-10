(() => {
  const section = document.getElementById('air');
  const dialog = document.getElementById('airSceneDialog');
  const dialogTitle = document.getElementById('airSceneTitle');
  const openButton = document.getElementById('airOpenScenes');
  const heading = document.getElementById('airCurrentScene');
  const paperLinks = section.querySelectorAll('[data-air-paper]');
  const titles = {
    'air-decay': '卧室模拟',
    'air-classroom': '教室通风',
    'air-subway': '地铁通勤 · 颗粒物暴露',
    'air-placement': '办公室摆位实测'
  };

  function syncDialog() {
    if (!section.hidden && !dialog.open) {
      dialog.showModal();
      dialogTitle.focus();
    }
    if (section.hidden && dialog.open) dialog.close();
  }

  openButton.addEventListener('click',syncDialog);
  dialog.addEventListener('close',() => {
    if (!section.hidden && heading.hidden) openButton.focus();
  });

  for (const button of section.querySelectorAll('[data-air-view]')) {
    button.addEventListener('click',() => {
      const selected = button.dataset.airView;
      for (const id of Object.keys(titles)) {
        document.getElementById(id).hidden = id !== selected;
      }
      heading.textContent = titles[selected];
      heading.hidden = false;
      for (const link of paperLinks) link.hidden = selected !== link.dataset.airPaper;
      openButton.textContent = '切换场景';
      if (dialog.open) dialog.close();
      heading.focus();
      window.dispatchEvent(new Event('resize'));
    });
  }

  window.addEventListener('hashchange',syncDialog);
  window.addEventListener('load',syncDialog,{once:true});
})();

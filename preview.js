(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.querySelector('.controls');
  const tabs = controls.querySelectorAll('[aria-pressed]');
  const cycle = controls.querySelector('.cycle');
  const pitch = document.querySelectorAll('.pitch p');
  const viewer = document.querySelector('dialog');
  const waves = document.querySelector('.waves');
  for (let i=0; i<42; i++) {
    const path = document.createElementNS(waves.namespaceURI,'path');
    path.setAttribute('d', `M0 ${640+i*4} C570 ${720-i*12} 665 ${120+i*18} 940 ${410+i*5} S1310 ${15+i*12} 1620 ${130+i*7}`);
    waves.append(path);
  }

  function select(index) {
    root.classList.toggle('music',index === 1);
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-pressed',i === index);
      pitch[i].setAttribute('aria-hidden',i !== index);
    });
  }
  let timer;
  function autoplay(on) {
    clearInterval(timer);
    root.classList.toggle('running',on);
    cycle.classList.toggle('playing',on);
    cycle.title = on ? 'Pause previews' : 'Play previews';
    cycle.setAttribute('aria-label', cycle.title);
    if (on) timer = setInterval(() => {
      if (!document.hidden && !viewer.open && controls.getBoundingClientRect().bottom > 0)
        select(root.classList.contains('music') ? 0 : 1);
    },8000);
  }
  cycle.onclick = () => autoplay(!root.classList.contains('running'));
  tabs.forEach((button,index) => button.onclick = () => {
    autoplay(false);
    select(index);
  });
  document.querySelectorAll('.phone').forEach(button => {
    button.onclick = () => {
      const photo = viewer.querySelector('img');
      photo.src = button.firstElementChild.src;
      photo.alt = button.firstElementChild.alt;
      viewer.showModal();
    };
  });
  viewer.onclick = event => {
    if (event.target !== viewer.querySelector('img')) viewer.close();
  };
  controls.hidden = false;
  autoplay(!motion.matches);
  motion.addEventListener('change', () => autoplay(false));
})();

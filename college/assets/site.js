'use strict';
document.documentElement.classList.add('js');
const menuButton = document.querySelector('[data-menu-toggle]');
const navigation = document.querySelector('#main-navigation');
if (menuButton && navigation) {
  const closeMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    document.body.classList.remove('menu-open');
    menuButton.textContent = 'Menu';
  };
  menuButton.addEventListener('click', () => {
    const opening = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(opening));
    navigation.classList.toggle('is-open', opening);
    document.body.classList.toggle('menu-open', opening);
    menuButton.textContent = opening ? 'Fermer' : 'Menu';
  });
  navigation.addEventListener('click', (event) => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      closeMenu(); menuButton.focus();
    }
  });
  window.matchMedia('(min-width:801px)').addEventListener('change', closeMenu);
}
const readingButton = document.querySelector('[data-reading-toggle]');
let readingMode = false;
try { readingMode = localStorage.getItem('stjean-reading-mode') === 'true'; } catch (_) { /* Le site reste utilisable sans stockage. */ }
const applyReadingMode = () => {
  document.documentElement.classList.toggle('reading-mode', readingMode);
  if (readingButton) {
    readingButton.setAttribute('aria-pressed', String(readingMode));
    readingButton.textContent = readingMode ? 'Lecture confort activée' : 'Activer la lecture confort';
  }
};
applyReadingMode();
if (readingButton) readingButton.addEventListener('click', () => {
  readingMode = !readingMode; applyReadingMode();
  try { localStorage.setItem('stjean-reading-mode', String(readingMode)); } catch (_) { /* Préférence limitée à cette page. */ }
});
const distance = document.querySelector('#robot-distance');
if (distance) {
  const panel = document.querySelector('.simulation-panel');
  const output = document.querySelector('#distance-output');
  const status = document.querySelector('#robot-status');
  const rule = document.querySelector('#robot-rule');
  const marker = document.querySelector('#distance-marker');
  const updateRobot = () => {
    const value = Number(distance.value);
    const stopped = value <= 20;
    output.value = `${value} cm`;
    marker.textContent = `${value} cm`;
    panel.classList.toggle('is-stopped', stopped);
    status.textContent = stopped ? 'Le robot s’arrête' : 'Le robot avance';
    rule.textContent = stopped ? 'Distance inférieure ou égale à 20 cm : on coupe les moteurs.' : 'Distance supérieure à 20 cm : on autorise les moteurs à tourner.';
    const robot = panel.querySelector('.mini-robot');
    robot.style.transform = `translateX(${Math.round((80-value)/3)}px)`;
  };
  distance.addEventListener('input', updateRobot);
  updateRobot();
}

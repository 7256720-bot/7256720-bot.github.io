const portfolioStage = document.querySelector('#stage');
const experience = document.querySelector('#experience');
document.querySelector('.cover').addEventListener('click',event => {
  if(event.target.closest('[data-go]')) experience.scrollIntoView({block:'start'});
});

// Align the full performance when a visitor operates its controls. Reading the story
// or scrolling past the performance leaves the document under the visitor's control.
experience.addEventListener('click', event => {
  if (event.target.closest('button,summary')) {
    requestAnimationFrame(() => experience.scrollIntoView({block:'start',behavior:'instant'}));
  }
});

// Fit a screen to the remaining viewport when a short display or expanded form needs it.
let observedPanel;
const fitObserver = new ResizeObserver(fitPanel);
fitObserver.observe(portfolioStage);
function fitPanel() {
  const panel = portfolioStage.firstElementChild;
  if (!panel) return;
  if (observedPanel !== panel) {
    if (observedPanel) fitObserver.unobserve(observedPanel);
    observedPanel = panel;
    fitObserver.observe(panel);
  }
  const available = portfolioStage.clientHeight - 10;
  const ratio = panel.classList.contains('cover') ? 1 : Math.min(1, available / Math.max(1, panel.offsetHeight));
  portfolioStage.style.setProperty('--panel-fit', String(Math.max(.05, ratio)));
}
new MutationObserver(fitPanel).observe(portfolioStage, {childList:true});

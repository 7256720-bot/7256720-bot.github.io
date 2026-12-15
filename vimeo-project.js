for (const figure of document.querySelectorAll('[data-vimeo]')) {
  let link;
  try { link = new URL(figure.dataset.vimeo); } catch { continue; }
  if (link.protocol !== 'https:' || !['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(link.hostname)) continue;
  const match = link.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
  if (!match) continue;
  const player = new URL('https://player.vimeo.com/video/' + match[1]);
  const hash = match[2] || link.searchParams.get('h');
  if (hash) player.searchParams.set('h', hash);
  const frame = document.createElement('iframe');
  frame.src = player.href;
  frame.title = figure.querySelector('figcaption')?.textContent || 'Project film';
  frame.loading = 'lazy';
  frame.allow = 'fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;display:block';
  figure.append(frame);
  figure.hidden = false;
}

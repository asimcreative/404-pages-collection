// Gallery behaviour: copy buttons and tag filters.
// Page sources are embedded in index.html as JSON, so copying works on
// GitHub Pages and when index.html is opened straight from disk.
(() => {
  const sources = JSON.parse(document.getElementById('sources').textContent);
  const toast = document.getElementById('toast');
  const labels = { html: 'HTML', css: 'CSS', js: 'JavaScript', single: 'Single-file HTML' };
  let toastTimer;

  function announce(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Permission denied or unsupported: fall through to the textarea trick.
      }
    }
    return legacyCopy(text);
  }

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('button.copy');
    if (!button) return;
    const { slug, kind } = button.dataset;
    const text = sources[slug] && sources[slug][kind];
    if (!text) return;

    const title = button.closest('.card').querySelector('h3').textContent;
    const ok = await copyText(text);
    if (ok) {
      button.classList.add('is-copied');
      setTimeout(() => button.classList.remove('is-copied'), 1600);
      announce(`${labels[kind]} for ${title} copied to the clipboard`);
    } else {
      announce('Copy failed. Open the page and copy the files from the repository instead.');
    }
  });

  // Tag filters (hidden without JavaScript, so every card stays visible).
  const filterGroup = document.querySelector('.filters');
  const status = document.getElementById('filter-status');
  const cards = [...document.querySelectorAll('.card')];
  filterGroup.hidden = false;

  filterGroup.addEventListener('click', (event) => {
    const button = event.target.closest('.filter');
    if (!button) return;
    const tag = button.dataset.tag;
    filterGroup.querySelectorAll('.filter').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === button));
    });
    let shown = 0;
    cards.forEach((card) => {
      const match = !tag || card.dataset.tags.split(' ').includes(tag);
      card.hidden = !match;
      if (match) shown += 1;
    });
    const pages = shown === 1 ? 'page' : 'pages';
    status.textContent = tag ? `Showing ${shown} ${pages} tagged ${tag}` : `Showing all ${shown} ${pages}`;
  });
})();

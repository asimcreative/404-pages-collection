// 404 · Terminal
// Replays the boot log line by line, then accepts a handful of commands.
// Without JavaScript the full log and the home link are still visible.
(() => {
  const screen = document.getElementById('screen');
  const lines = [...screen.querySelectorAll('.line')];
  const output = document.getElementById('output');
  const form = document.getElementById('prompt');
  const input = document.getElementById('command');
  const homeHref = document.getElementById('home-link').getAttribute('href');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function typeLine(line) {
    // Type the text that follows the prompt label, one character at a time.
    const textNode = [...line.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (!textNode) return;
    const full = textNode.textContent;
    textNode.textContent = '';
    line.classList.add('typing');
    for (const char of full) {
      textNode.textContent += char;
      await wait(45);
    }
    line.classList.remove('typing');
  }

  async function replay() {
    if (reduceMotion) return;
    form.classList.add('is-pending');
    lines.forEach((line) => line.classList.add('is-pending'));
    for (const line of lines) {
      line.classList.remove('is-pending');
      if (line.hasAttribute('data-type')) {
        await typeLine(line);
        await wait(250);
      } else {
        await wait(220);
      }
    }
    form.classList.remove('is-pending');
  }

  function print(html, className) {
    const p = document.createElement('p');
    if (className) p.className = className;
    p.innerHTML = html;
    output.append(p);
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  const commands = {
    help() {
      print('Available commands:', 'info');
      print('&nbsp;&nbsp;<kbd>cd ~</kbd>&nbsp;&nbsp;&nbsp;&nbsp;go to the home page');
      print('&nbsp;&nbsp;<kbd>back</kbd>&nbsp;&nbsp;&nbsp;&nbsp;return to the previous page');
      print('&nbsp;&nbsp;<kbd>ls</kbd>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;list what is here');
      print('&nbsp;&nbsp;<kbd>whoami</kbd>&nbsp;&nbsp;who you are');
      print('&nbsp;&nbsp;<kbd>clear</kbd>&nbsp;&nbsp;&nbsp;clear the screen');
    },
    ls() {
      print('<span class="muted">total 0</span>');
      print('Nothing here. That is rather the problem.');
    },
    whoami() {
      print('guest, a curious explorer who followed a broken link.');
    },
    clear() {
      output.replaceChildren();
    },
    back() {
      // A 404 opened in a new tab or from a bookmark has nowhere to go back to.
      if (history.length <= 1) {
        print('No previous page in this tab. Type <kbd>cd ~</kbd> to go home.', 'bad');
        return;
      }
      print('Going back...', 'ok');
      history.back();
    },
    sudo() {
      print('Nice try. Even root cannot find this page.', 'bad');
    },
    home() {
      print(`Changing directory to <a href="${escapeHtml(homeHref)}">home</a>...`, 'ok');
      setTimeout(() => { window.location.href = homeHref; }, reduceMotion ? 0 : 500);
    },
  };

  function run(raw) {
    const value = raw.trim();
    print(`<span class="ps1" aria-hidden="true">guest@server:~$</span> ${escapeHtml(value)}`);
    if (!value) return;
    const [name] = value.split(/\s+/);
    if (/^(cd(\s+(~|\/))?|home|exit)$/.test(value)) return commands.home();
    if (name === 'cd') {
      print(`cd: no such file or directory: ${escapeHtml(value.slice(2).trim())}. Only <kbd>cd ~</kbd> works here.`, 'bad');
      return;
    }
    if (name === 'sudo') return commands.sudo();
    if (Object.hasOwn(commands, name) && name !== 'home') return commands[name]();
    print(`command not found: ${escapeHtml(name)}. Type <kbd>help</kbd> for a list.`, 'bad');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run(input.value);
    input.value = '';
    input.scrollIntoView({ block: 'nearest' });
  });

  // Clicking anywhere on the screen focuses the prompt, like a real terminal.
  screen.addEventListener('click', (event) => {
    if (!event.target.closest('a') && !window.getSelection().toString()) input.focus();
  });

  replay();
})();

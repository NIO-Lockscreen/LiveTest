const byId = id => document.getElementById(id);

function videoId(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error('Paste a YouTube video URL.');
  }
  const hosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'];
  if (['https:', 'http:'].includes(url.protocol) && hosts.includes(url.hostname)) {
    const [, type, video] = url.pathname.split('/');
    const id = url.hostname === 'youtu.be' ? type : type === 'watch' ? url.searchParams.get('v') :
      ['embed', 'live', 'shorts'].includes(type) ? video : '';
    if (/^[\w-]{11}$/.test(id || '')) return id;
  }
  throw new Error('Paste a link to a single YouTube video.');
}

async function remote(action, fields = {}) {
  const response = await fetch('/api/remote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...fields })
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The hosted phone remote is unavailable.');
  }
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Remote request failed.'), { status: response.status });
  return result;
}

export function setupPhone(room) {
  byId('remoteForm').onsubmit = async event => {
    event.preventDefault();
    try {
      byId('remoteStatus').textContent = 'Sending…';
      await remote('send', { room, video: videoId(byId('remoteUrl').value) });
      byId('remoteStatus').textContent = 'Sent. Tap Play on the player screen.';
    } catch (error) {
      byId('remoteStatus').textContent = error.message;
    }
  };
}

export function setupPlayer({ stop, status }) {
  function showVideo(id) {
    stop(false);
    for (const name of ['canvas', 'ascii', 'blocks', 'modes']) byId(name).hidden = true;
    const frame = document.createElement('iframe');
    frame.id = 'youtube-player';
    frame.title = 'YouTube player';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1';
    frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    Object.assign(frame.style, { width: '100%', height: '100%', border: '0' });
    byId('stage').append(frame);
    byId('stop').disabled = false;
    byId('stats').textContent = 'YouTube embedded player';
    status('Press Play in the YouTube player.');
  }

  byId('playForm').onsubmit = event => {
    event.preventDefault();
    try {
      showVideo(videoId(byId('url').value));
    } catch (error) {
      status(error.message, true);
    }
  };

  const panel = byId('qrPanel');
  panel.querySelector('p').textContent = 'Scan the code with your phone to send a YouTube link here. Keep this panel open to receive links.';
  panel.querySelector('label').hidden = true;
  byId('remoteBase').hidden = true;
  let generation = 0;
  let timer;
  byId('qrBtn').onclick = async () => {
    const current = ++generation;
    clearTimeout(timer);
    panel.hidden = !panel.hidden;
    if (panel.hidden) return;
    const qr = byId('qrImg');
    const link = byId('remoteLink');
    qr.hidden = link.hidden = true;
    byId('controlStatus').textContent = 'Creating a pairing code…';
    try {
      const session = await remote('pair');
      if (generation !== current) return;
      qr.src = session.qr;
      link.href = link.textContent = session.link;
      qr.hidden = link.hidden = false;
      byId('controlStatus').textContent = 'Waiting for a link. Pairing lasts 30 minutes.';
      let lastCommand;
      async function poll() {
        try {
          const { command } = await remote('read', { room: session.room });
          if (generation !== current) return;
          if (command && command.id !== lastCommand) {
            lastCommand = command.id;
            byId('url').value = 'https://youtu.be/' + command.video;
            showVideo(command.video);
          }
          byId('controlStatus').textContent = 'Ready to receive links from your phone.';
        } catch (error) {
          if (generation !== current) return;
          byId('controlStatus').textContent = error.message;
          if (error.status === 410) return;
        }
        timer = setTimeout(poll, 3000);
      }
      timer = setTimeout(poll, 3000);
    } catch (error) {
      if (generation === current) byId('controlStatus').textContent = error.message;
    }
  };
}

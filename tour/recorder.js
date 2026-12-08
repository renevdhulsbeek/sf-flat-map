// Records the guided tour as a video with its voice-over, in the browser. Open the prototype with
// ?record in the address: a Record button appears top right, outside the phone. Pressing it asks
// to share this tab (tick "Share tab audio"), plays the tour from the start, and downloads the
// video when the tour ends. Chromium browsers (Chrome, Brave, Edge) only: they can crop the
// recording to the phone and save MP4; elsewhere it records the whole tab, as WebM if need be.

const TYPES = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2',   // H.264 High, level 4 (fits a 2x phone), AAC
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm',
];
const MARGIN = 40;          // px of background around the phone's bezel in the video
const SETTLE = 800;         // ms between the recording starting and the tour starting, and after it ends
const BAR = 1200;           // ms for the browser's "sharing this tab" bar to appear and the page to settle

// The recorded area must keep one size for the whole recording: browsers write the video's size
// into the MP4 once, so frames of another size can't be decoded. That's why the phone is held at
// its full size while recording (normally it shrinks to fit a short window), the area only moves
// when the window resizes, and recording starts once the sharing bar has taken its space.

export function setupRecorder({ tour, screen }) {
  const button = document.createElement('button');
  button.className = 'record';
  button.textContent = 'Record tour';
  document.body.append(button);

  // An invisible box around the phone: the part of the tab that ends up in the video.
  const frame = document.createElement('div');
  frame.className = 'record-frame';
  document.body.append(frame);
  const place = () => {
    const r = screen.getBoundingClientRect();
    Object.assign(frame.style, {
      left: `${Math.round(r.left) - MARGIN}px`, top: `${Math.round(r.top) - MARGIN}px`,
      width: `${screen.offsetWidth + MARGIN * 2}px`, height: `${screen.offsetHeight + MARGIN * 2}px`,
    });
  };
  const fits = () => {
    const r = frame.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
  };
  place();
  addEventListener('resize', place);

  let recording = null;
  const say = (text, busy = false) => { button.textContent = text; button.toggleAttribute('data-busy', busy); };
  const cancel = stream => {
    stream?.getTracks().forEach(t => t.stop());
    document.body.classList.remove('recording');
    place();
    say('Record tour');
  };

  button.addEventListener('click', async () => {
    if (recording) return recording.stop();     // stop early
    if (button.hasAttribute('data-busy')) return;
    document.body.classList.add('recording');   // full-size phone, see above
    place();
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30, displaySurface: 'browser' },
        audio: { suppressLocalAudioPlayback: false },
        preferCurrentTab: true,          // offer this tab only
        selfBrowserSurface: 'include',
        surfaceSwitching: 'exclude',
      });
    } catch {
      return cancel();                   // sharing cancelled
    }
    if (!stream.getAudioTracks().length) {
      cancel(stream);
      alert('No sound was shared. Press Record tour again and tick "Share tab audio" (or "Also share tab audio").');
      return;
    }
    say('Starting…', true);
    await new Promise(r => setTimeout(r, BAR));
    place();
    if (!fits()) {
      const need = Math.ceil(screen.offsetHeight + MARGIN * 2 - innerHeight) + 10;
      cancel(stream);
      alert(`The phone doesn't fit in the window while sharing. Make the window about ${need}px taller (or zoom the page out) and try again.`);
      return;
    }
    const [video] = stream.getVideoTracks();
    if (window.CropTarget && video.cropTo) {
      try { await video.cropTo(await CropTarget.fromElement(frame)); }
      catch (err) { console.warn('Recorder: could not crop to the phone, recording the whole tab.', err); }
    }

    // Browsers' MP4 recorders can write captured tab video that Apple's players (QuickTime,
    // Safari, Keynote) can't decode. So the captured phone is drawn into a canvas of a fixed size
    // and that canvas is recorded, with the tab's sound.
    const copy = await canvasCopy(video, frame);
    const recorded = new MediaStream([copy.track, ...stream.getAudioTracks()]);

    const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)) ?? '';
    const media = new MediaRecorder(recorded, { mimeType: type, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
    const chunks = [];
    media.ondataavailable = e => e.data.size && chunks.push(e.data);
    // If the window shrinks while recording, the phone is cut off and the video size changes.
    let clipped = false;
    const watch = () => { if (!fits()) clipped = true; };
    addEventListener('resize', watch);
    media.onstop = () => {
      removeEventListener('resize', watch);
      copy.stop();
      cancel(stream);
      tour.removeEventListener('end', finish);
      tour.pause();                      // when stopped early
      recording = null;
      if (!chunks.length) return;
      const kind = media.mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(chunks, { type: media.mimeType }));
      a.download = `venue-map-tour.${kind}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      if (clipped) alert('The window got too small for the phone while recording, so the video may not play properly. Record again without resizing the window.');
    };
    const finish = () => setTimeout(() => media.state !== 'inactive' && media.stop(), SETTLE);
    video.addEventListener('ended', () => media.state !== 'inactive' && media.stop());   // "Stop sharing"
    tour.addEventListener('end', finish);

    recording = media;
    say('Recording… press to stop', true);
    tour.rewind();                       // back to the start screen, whatever state it was in
    media.start(1000);
    setTimeout(() => recording === media && tour.play(), SETTLE);
  });
}

// Draws each frame of the captured video track into a canvas the size of `frame` at the screen's
// pixel density, and returns the canvas's video track. Reads the frames directly where the browser
// can (Chromium); elsewhere plays the track in a hidden <video> and copies that.
async function canvasCopy(track, frame) {
  const even = n => Math.round(n / 2) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = even(frame.offsetWidth * devicePixelRatio);
  canvas.height = even(frame.offsetHeight * devicePixelRatio);
  const g = canvas.getContext('2d');
  const paint = source => g.drawImage(source, 0, 0, canvas.width, canvas.height);
  g.fillStyle = getComputedStyle(document.body).backgroundColor;   // until the first frame arrives
  g.fillRect(0, 0, canvas.width, canvas.height);
  const [copy] = canvas.captureStream(30).getVideoTracks();
  let running = true;

  if (window.MediaStreamTrackProcessor) {
    const reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
    (async () => {
      while (running) {
        const { value, done } = await reader.read();
        if (done) break;
        paint(value);
        value.close();
      }
    })().catch(err => console.warn('Recorder: stopped copying frames.', err));
    return { track: copy, stop() { running = false; reader.cancel().catch(() => {}); copy.stop(); } };
  }

  const player = document.createElement('video');
  player.muted = true;
  player.playsInline = true;
  player.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.append(player);
  player.srcObject = new MediaStream([track]);
  player.play().catch(() => {});
  const draw = () => {
    if (!running) return;
    if (player.videoWidth) paint(player);
    player.requestVideoFrameCallback(draw);
  };
  player.requestVideoFrameCallback(draw);
  return { track: copy, stop() { running = false; copy.stop(); player.srcObject = null; player.remove(); } };
}

export class DecibelMeterWidget extends HTMLElement {
  #session;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host { display: block; max-width: 24rem; font: 1rem system-ui; }
        section { padding: 1rem; color: #102c43; background: #f5f9fc; border: 1px solid #adc6d9; border-radius: 1rem; }
        output { display: block; margin-block: .5rem; font: 700 3rem ui-monospace, monospace; }
        button { padding: .6rem 1rem; background: #006fc4; color: white; border: 0; border-radius: .4rem; font: inherit; /* tells-ok: intervaltimer-phone.jpg (saturated primary button) */ }
        .credit { margin-top: .5rem; color: #405b70; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
        .credit a { color: inherit; text-decoration: underline; }
        :host([no-credit]) .credit { display: none; }
      </style>
      <section aria-label="Decibel Meter">
        <output aria-live="off" aria-label="Relative sound level">—</output>
        <button type="button">Start listening</button>
        <p role="status"></p>
        <small>Relative level in dBFS. Audio stays in your browser.</small>
        <div class="credit">Free tool by <a href="https://livedecibelmeter.com/">livedecibelmeter.com</a></div>
      </section>`;
    this.shadowRoot.querySelector('button').onclick = () => {
      if (this.#session) this.#stop();
      else void this.#start();
    };
  }

  disconnectedCallback() {
    this.#stop();
  }

  #stop(message = '') {
    const session = this.#session;
    this.#session = undefined;
    if (session) {
      clearInterval(session.interval);
      session.stream?.getTracks().forEach(track => track.stop());
      session.context.close().catch(() => {});
    }
    this.shadowRoot.querySelector('button').textContent = 'Start listening';
    this.shadowRoot.querySelector('output').value = '—';
    this.shadowRoot.querySelector('[role="status"]').textContent = message;
  }

  async #start() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass || !navigator.mediaDevices?.getUserMedia) {
      this.#stop('Microphone access requires HTTPS or localhost and a supported browser.');
      return;
    }
    let session;
    try {
      session = { context: new AudioContextClass() };
      this.#session = session;
      this.shadowRoot.querySelector('button').textContent = 'Stop';
      this.shadowRoot.querySelector('[role="status"]').textContent = 'Waiting for microphone access.';
      await session.context.resume();
      if (this.#session !== session) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (this.#session !== session) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      session.stream = stream;
      for (const track of stream.getAudioTracks()) {
        track.addEventListener('ended', () => {
          if (this.#session === session) this.#stop('The microphone disconnected.');
        });
      }
      const source = session.context.createMediaStreamSource(stream);
      const analyser = session.context.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const output = this.shadowRoot.querySelector('output');
      this.shadowRoot.querySelector('[role="status"]').textContent = 'Listening';
      session.interval = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
        const level = Math.max(-100, 10 * Math.log10(power));
        output.value = `${level.toFixed(1)} dBFS`;
      }, 150);
    } catch {
      if (this.#session === session) this.#stop('Microphone unavailable. Check browser permissions and try again.');
    }
  }
}

if (!customElements.get('decibel-meter-widget')) {
  customElements.define('decibel-meter-widget', DecibelMeterWidget);
}

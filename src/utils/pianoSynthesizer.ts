// Piano Player using midi-js-soundfonts for realistic sampled piano sounds
export class PianoSynthesizer {
  private audioContext: AudioContext;
  private pianoSoundFont: { [key: number]: AudioBuffer } = {};
  private instrumentLoaded: boolean = false;
  private loadingPromise: Promise<void> | null = null;

  constructor() {
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.loadPianoSoundFont();
  }

  private async loadPianoSoundFont(): Promise<void> {
    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = this.doLoadPianoSoundFont();
    return this.loadingPromise;
  }

  private async doLoadPianoSoundFont(): Promise<void> {
    try {
      console.log('Loading piano soundfont...');

      // Load common piano notes (C3 to C6 range)
      const notesToLoad = [];
      for (let midi = 48; midi <= 84; midi++) {
        notesToLoad.push(midi);
      }

      const loadPromises = notesToLoad.map(async (midiNote) => {
        try {
          // Use the midi-js-soundfonts acoustic_grand_piano samples
          const noteUrl = `https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/acoustic_grand_piano-mp3/${this.getMidiNoteName(midiNote)}.mp3`;
          const response = await fetch(noteUrl);

          if (!response.ok) {
            throw new Error(`Failed to load note ${midiNote}: ${response.status}`);
          }

          const arrayBuffer = await response.arrayBuffer();
          const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
          this.pianoSoundFont[midiNote] = audioBuffer;

          // Loaded note ${midiNote}
        } catch (error) {
          console.warn(`Failed to load note ${midiNote}:`, error);
        }
      });

      await Promise.all(loadPromises);

      this.instrumentLoaded = true;
      // Piano soundfont loaded
    } catch (error) {
      console.error('Failed to load piano soundfont:', error);
      this.instrumentLoaded = true; // Allow fallback
    }
  }

  private getMidiNoteName(midiNote: number): string {
    const noteNames = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
    const octave = Math.floor(midiNote / 12) - 1;
    const noteIndex = midiNote % 12;
    return noteNames[noteIndex] + octave;
  }

  private async waitForInstrument(): Promise<void> {
    await this.loadPianoSoundFont();
  }

  private playAudioBuffer(audioBuffer: AudioBuffer, when: number, velocity: number = 0.7): void {
    const source = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();

    source.buffer = audioBuffer;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Set volume based on velocity
    gainNode.gain.setValueAtTime(velocity * 0.8, when);

    source.start(when);
  }

  private findClosestNote(midiNote: number): number {
    // Find the closest available note in our soundfont
    const availableNotes = Object.keys(this.pianoSoundFont).map(n => parseInt(n)).sort((a, b) => a - b);

    if (availableNotes.length === 0) {
      return -1; // No notes loaded
    }

    // Find closest note
    let closest = availableNotes[0];
    let minDistance = Math.abs(midiNote - closest);

    for (const availableNote of availableNotes) {
      const distance = Math.abs(midiNote - availableNote);
      if (distance < minDistance) {
        minDistance = distance;
        closest = availableNote;
      }
    }

    return closest;
  }

  private fallbackPlayNote(midiNote: number, duration: number, velocity: number, delay: number): void {
    // Simple fallback synthesizer
    const startTime = this.audioContext.currentTime + delay;
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'triangle';

    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(velocity * 0.3, startTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  // Play a single note
  async playNote(midiNote: number, duration: number = 1.0, velocity: number = 0.7, delay: number = 0): Promise<void> {
    await this.waitForInstrument();
    await this.resumeAudioContext();

    const when = this.audioContext.currentTime + delay;

    // Try to use loaded soundfont first
    if (this.pianoSoundFont[midiNote]) {
      this.playAudioBuffer(this.pianoSoundFont[midiNote], when, velocity);
      return;
    }

    // Find closest available note
    const closestNote = this.findClosestNote(midiNote);
    if (closestNote !== -1 && this.pianoSoundFont[closestNote]) {
      this.playAudioBuffer(this.pianoSoundFont[closestNote], when, velocity);
      return;
    }

    // Fallback to simple synthesizer
    this.fallbackPlayNote(midiNote, duration, velocity, delay);
  }

  // Play multiple notes simultaneously (chord)
  async playChord(midiNotes: number[], duration: number = 2.0, velocity: number = 0.6): Promise<void> {
    await this.waitForInstrument();
    await this.resumeAudioContext();

    const when = this.audioContext.currentTime;

    midiNotes.forEach(note => {
      // Slightly vary the velocity for each note to sound more natural
      const noteVelocity = velocity + (Math.random() - 0.5) * 0.1;
      const finalVelocity = Math.max(0.1, Math.min(1.0, noteVelocity));

      // Try to use loaded soundfont first
      if (this.pianoSoundFont[note]) {
        this.playAudioBuffer(this.pianoSoundFont[note], when, finalVelocity);
        return;
      }

      // Find closest available note
      const closestNote = this.findClosestNote(note);
      if (closestNote !== -1 && this.pianoSoundFont[closestNote]) {
        this.playAudioBuffer(this.pianoSoundFont[closestNote], when, finalVelocity);
        return;
      }

      // Fallback to simple synthesizer
      this.fallbackPlayNote(note, duration, finalVelocity, 0);
    });
  }

  // Play notes in sequence (arpeggio)
  async playArpeggio(midiNotes: number[], noteDuration: number = 0.6, noteGap: number = 0.4, velocity: number = 0.7): Promise<void> {
    await this.waitForInstrument();
    await this.resumeAudioContext();

    midiNotes.forEach((note, index) => {
      const when = this.audioContext.currentTime + (index * noteGap);

      // Try to use loaded soundfont first
      if (this.pianoSoundFont[note]) {
        this.playAudioBuffer(this.pianoSoundFont[note], when, velocity);
        return;
      }

      // Find closest available note
      const closestNote = this.findClosestNote(note);
      if (closestNote !== -1 && this.pianoSoundFont[closestNote]) {
        this.playAudioBuffer(this.pianoSoundFont[closestNote], when, velocity);
        return;
      }

      // Fallback to simple synthesizer
      const delay = index * noteGap;
      this.fallbackPlayNote(note, noteDuration, velocity, delay);
    });
  }

  // Play interval (two notes)
  async playInterval(rootNote: number, targetNote: number, simultaneousDelay: number = 1.2): Promise<void> {
    await this.waitForInstrument();
    await this.resumeAudioContext();

    const noteDuration = 1.0;
    const velocity = 0.7;

    // Play root note first
    const rootWhen = this.audioContext.currentTime;
    if (this.pianoSoundFont[rootNote]) {
      this.playAudioBuffer(this.pianoSoundFont[rootNote], rootWhen, velocity);
    } else {
      const closestRoot = this.findClosestNote(rootNote);
      if (closestRoot !== -1 && this.pianoSoundFont[closestRoot]) {
        this.playAudioBuffer(this.pianoSoundFont[closestRoot], rootWhen, velocity);
      } else {
        this.fallbackPlayNote(rootNote, noteDuration, velocity, 0);
      }
    }

    // Play target note after delay
    const targetWhen = this.audioContext.currentTime + simultaneousDelay;
    if (this.pianoSoundFont[targetNote]) {
      this.playAudioBuffer(this.pianoSoundFont[targetNote], targetWhen, velocity);
    } else {
      const closestTarget = this.findClosestNote(targetNote);
      if (closestTarget !== -1 && this.pianoSoundFont[closestTarget]) {
        this.playAudioBuffer(this.pianoSoundFont[closestTarget], targetWhen, velocity);
      } else {
        this.fallbackPlayNote(targetNote, noteDuration, velocity, simultaneousDelay);
      }
    }
  }

  // Get current time for scheduling
  getCurrentTime(): number {
    return this.audioContext.currentTime;
  }

  // Resume audio context if needed (for user interaction requirement)
  async resumeAudioContext(): Promise<void> {
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  // Check if instrument is ready
  isReady(): boolean {
    return this.instrumentLoaded;
  }

  // Preload and prepare instrument for immediate playback
  async preloadInstrument(): Promise<boolean> {
    try {
      await this.waitForInstrument();

      const loadedNotes = Object.keys(this.pianoSoundFont).length;
      if (loadedNotes > 0) {
        return true;
      } else {
        console.warn('No piano soundfont notes loaded, using fallback synthesizer');
        return false;
      }
    } catch (error) {
      console.error('Failed to preload instrument:', error);
      return false;
    }
  }
}
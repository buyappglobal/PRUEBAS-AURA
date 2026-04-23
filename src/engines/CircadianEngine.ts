import { IAudioEngine } from './IAudioEngine';

export class CircadianEngine implements IAudioEngine {
  private audioCtx: AudioContext;
  private volume: number;
  private isAborted: boolean = false;
  private currentSource: AudioBufferSourceNode | null = null;
  private currentGain: GainNode | null = null;
  private activeFolder: string = '';
  private R2_BASE_URL = 'https://media.auradisplay.es/';
  private CIRCADIAN_API = 'https://api.auradisplay.es/';
  private timeoutId: any = null;

  constructor(audioCtx: AudioContext, volume: number) {
    this.audioCtx = audioCtx;
    this.volume = volume;
  }

  async play(folder: string): Promise<void> {
    this.activeFolder = folder;
    this.isAborted = false;
    await this.playNextTrack();
  }

  stop(): void {
    this.isAborted = true;
    if (this.timeoutId) clearTimeout(this.timeoutId);
    if (this.currentSource) {
      try { this.currentSource.stop(); } catch(e) {}
    }
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.currentGain) {
      this.currentGain.gain.setTargetAtTime(volume, this.audioCtx.currentTime, 0.1);
    }
  }

  updateConfig(config: any): void {
    this.activeFolder = config.folder || this.activeFolder;
  }

  handleInterrupt(impulse: any): void {
      // Logic for interrupts
  }

  private async playNextTrack(): Promise<void> {
    if (this.isAborted) return;
    
    try {
        const url = `${this.CIRCADIAN_API}${this.activeFolder}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        
        const data = await response.json();
        const rawTracks = Array.isArray(data) ? data : (data.tracks || []);
        const audioTracks = rawTracks.filter(t => typeof t === 'string' && t.toLowerCase().endsWith('.mp3'));
        if (audioTracks.length === 0) throw new Error(`No tracks in ${this.activeFolder}`);
  
        const randomTrack = audioTracks[Math.floor(Math.random() * audioTracks.length)];
        
        const baseUrl = data.base_url || `${this.R2_BASE_URL}${this.activeFolder}/`;
        const trackUrl = baseUrl.endsWith('/') ? `${baseUrl}${randomTrack}` : `${baseUrl}/${randomTrack}`;
  
        const trackRes = await fetch(trackUrl);
        const buffer = await this.audioCtx.decodeAudioData(await trackRes.arrayBuffer());
        
        if (this.isAborted) return;
  
        const source = this.audioCtx.createBufferSource();
        source.buffer = buffer;
        const gainNode = this.audioCtx.createGain();
        gainNode.gain.setValueAtTime(0, this.audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(this.volume, this.audioCtx.currentTime + 4);
        
        source.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
  
        this.currentSource = source;
        this.currentGain = gainNode;
  
        source.start();
        
        // Schedule next track
        this.timeoutId = setTimeout(() => this.playNextTrack(), Math.max(1, buffer.duration - 5) * 1000);
      } catch (err) {
        console.error("CircadianEngine error:", err);
      }
  }
}

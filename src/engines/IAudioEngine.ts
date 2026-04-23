export interface IAudioEngine {
  play(): Promise<void>;
  stop(): void;
  setVolume(volume: number): void;
  updateConfig(config: any): void;
  handleInterrupt(impulse: any): void;
}

// No browser globals are touched until an explicit user gesture creates this controller.
export const vibrationPattern = [400,200,400,200,600];
export class DeviceAlert {
  private context: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private oscillators = new Set<OscillatorNode>();
  async enable() {
    if (!this.context) {
      if (typeof window.AudioContext !== 'function') throw new Error('Sound alerts are not supported by this browser.');
      this.context = new window.AudioContext();
    }
    await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Sound is blocked. Tap Enable alerts again.');
    // Preview the actual alert during the explicit gesture and unlock mobile audio.
    this.chime();
  }
  private chime(volume = 0.3) {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    [740,988,740,1175].forEach((frequency,index)=>{
      const oscillator=context.createOscillator(), gain=context.createGain();
      const start=context.currentTime+index*0.4;
      oscillator.type='triangle'; oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(volume,start+0.025);
      gain.gain.exponentialRampToValueAtTime(0.001,start+0.34);
      oscillator.connect(gain);gain.connect(context.destination);
      this.oscillators.add(oscillator);
      oscillator.onended=()=>{this.oscillators.delete(oscillator);oscillator.disconnect();gain.disconnect();};
      oscillator.start(start);oscillator.stop(start+0.37);
    });
  }
  start() {
    this.stop();
    const signal=()=>{
      if (document.visibilityState!=='visible') return;
      this.chime();
      if (typeof navigator.vibrate==='function') {
        try {navigator.vibrate(vibrationPattern);} catch { /* Visual alert remains the fallback. */ }
      }
    };
    signal();this.timer=setInterval(signal,4000);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer=null;
    for(const oscillator of this.oscillators) {try{oscillator.stop();}catch{/* Already ended. */}}
    this.oscillators.clear();
    if(typeof navigator.vibrate==='function') {try{navigator.vibrate(0);}catch{/* Unsupported. */}}
  }
  async dispose() {this.stop();const context=this.context;this.context=null;if(context&&context.state!=='closed') await context.close();}
}

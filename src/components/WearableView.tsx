import React, { useRef, useState } from 'react';
import { Bluetooth, CheckCircle2, HeartPulse, Save } from 'lucide-react';
import { playBubblePop, playPearlChime } from '../lib/sound';
import { WearableReading, formatTimeAgo } from '../types';

interface WearableViewProps {
  wearables: WearableReading[];
  onSaveReading: (payload: {
    deviceName: string;
    source: 'bluetooth' | 'tap' | 'manual';
    bpm: number;
    hrvMs: number;
    sleepHours: number;
    steps: number;
    stressIndex: number;
  }) => Promise<void>;
}

interface BluetoothNavigator {
  bluetooth?: {
    requestDevice: (opts: { filters: { services: string[] }[] }) => Promise<{
      name?: string;
      gatt?: {
        connect: () => Promise<{
          getPrimaryService: (svc: string) => Promise<{
            getCharacteristic: (chr: string) => Promise<{
              startNotifications: () => Promise<void>;
              addEventListener: (evt: string, cb: (e: Event) => void) => void;
            }>;
          }>;
        }>;
      };
    }>;
  };
}

function estimateStressIndex(bpm: number, hrvMs: number, sleepHours: number): number {
  const bpmFactor = Math.max(0, Math.min(55, (bpm - 58) * 1.1));
  const hrvRelief = Math.max(0, Math.min(25, (hrvMs - 30) * 0.35));
  const sleepPenalty = sleepHours > 0 ? Math.max(0, (7.5 - sleepHours) * 8) : 0;
  return Math.round(Math.max(5, Math.min(100, 30 + bpmFactor - hrvRelief + sleepPenalty)));
}

export const WearableView: React.FC<WearableViewProps> = ({ wearables, onSaveReading }) => {
  const [bleStatus, setBleStatus] = useState<'idle' | 'connecting' | 'connected' | 'unsupported' | 'error'>('idle');
  const [bleDeviceName, setBleDeviceName] = useState('');
  const [bleMessage, setBleMessage] = useState('');
  const [liveBpm, setLiveBpm] = useState<number | null>(null);

  // Manual form
  const [deviceName, setDeviceName] = useState('Smartwatch / Band');
  const [bpm, setBpm] = useState('72');
  const [hrvMs, setHrvMs] = useState('48');
  const [sleepHours, setSleepHours] = useState('7');
  const [steps, setSteps] = useState('6500');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  // Interactive Tap-Pulse BPM Calculator
  const tapTimesRef = useRef<number[]>([]);
  const [tapBpm, setTapBpm] = useState<number | null>(null);
  const [tapCount, setTapCount] = useState(0);

  const handlePairBluetooth = async () => {
    setBleMessage('');
    const nav = navigator as unknown as BluetoothNavigator;
    if (!nav.bluetooth) {
      setBleStatus('unsupported');
      setBleMessage(
        'Web Bluetooth is unavailable in this browser. Try Chrome/Edge on desktop/Android, or use the Tap Pulse / Manual Sync below.',
      );
      return;
    }

    setBleStatus('connecting');
    try {
      const device = await nav.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
      });
      const server = await device.gatt?.connect();
      if (!server) throw new Error('Could not connect to wearable GATT server.');
      const service = await server.getPrimaryService('heart_rate');
      const char = await service.getCharacteristic('heart_rate_measurement');
      await char.startNotifications();
      const name = device.name || 'BLE Heart-Rate Wearable';
      setBleDeviceName(name);
      setBleStatus('connected');
      setBleMessage(`Paired with ${name}. Live BPM stream active.`);

      char.addEventListener('characteristicvaluechanged', (event) => {
        const target = event.target as unknown as { value?: DataView };
        const view = target?.value;
        if (!view) return;
        const flags = view.getUint8(0);
        const is16Bit = (flags & 0x01) !== 0;
        const parsedBpm = is16Bit ? view.getUint16(1, true) : view.getUint8(1);
        setLiveBpm(parsedBpm);
        setBpm(String(parsedBpm));
      });
    } catch (err) {
      setBleStatus('error');
      setBleMessage(
        err instanceof Error
          ? err.message
          : 'Bluetooth pairing was cancelled or no heart-rate wearable was found nearby.',
      );
    }
  };

  const handleTapPulse = () => {
    playBubblePop(1);
    const now = performance.now();
    const recent = [...tapTimesRef.current, now].filter((t) => now - t < 12000).slice(-8);
    tapTimesRef.current = recent;
    setTapCount(recent.length);
    if (recent.length >= 2) {
      const deltas: number[] = [];
      for (let i = 1; i < recent.length; i++) {
        deltas.push(recent[i] - recent[i - 1]);
      }
      const avgMs = deltas.reduce((a, b) => a + b, 0) / deltas.length;
      const computed = Math.round(Math.max(40, Math.min(200, 60000 / avgMs)));
      setTapBpm(computed);
      setBpm(String(computed));
    }
  };

  const saveReading = async (
    source: 'bluetooth' | 'tap' | 'manual',
    overrideBpm?: number,
  ) => {
    const valBpm = Math.round(Math.max(30, Math.min(240, overrideBpm ?? (Number(bpm) || 72))));
    const valHrv = Math.round(Math.max(0, Math.min(300, Number(hrvMs) || 0)));
    const valSleep = Math.max(0, Math.min(24, Number(sleepHours) || 0));
    const valSteps = Math.round(Math.max(0, Math.min(100000, Number(steps) || 0)));
    const stressIndex = estimateStressIndex(valBpm, valHrv, valSleep);

    setSaving(true);
    setNotice('');
    try {
      await onSaveReading({
        deviceName: (bleDeviceName || deviceName).trim().slice(0, 100) || 'Wearable',
        source,
        bpm: valBpm,
        hrvMs: valHrv,
        sleepHours: valSleep,
        steps: valSteps,
        stressIndex,
      });
      playPearlChime();
      setNotice(`Saved ${valBpm} BPM · Estimated Stress Index ${stressIndex}/100.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Wearable Pairing & Heart-Rate Metrics
        </h2>
        <p className="text-sm text-sky-200/80 mt-1">
          Pair a real Bluetooth heart-rate wearable, tap your pulse live, or sync numbers from your smartwatch app.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Web Bluetooth Live Pairing */}
          <div className="glass-panel-strong rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-semibold text-white flex items-center gap-2">
                  <Bluetooth className="w-5 h-5 text-sky-300" />
                  Bluetooth Heart-Rate Pairing
                </h3>
                <p className="text-xs text-sky-200/75">
                  Connects via standard BLE Heart Rate Service (0x180D) on compatible watches and chest straps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handlePairBluetooth()}
                className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
              >
                {bleStatus === 'connecting' ? 'Scanning...' : bleStatus === 'connected' ? 'Reconnect Device' : 'Pair Wearable'}
              </button>
            </div>

            {bleMessage && (
              <p
                className={`text-xs leading-relaxed ${
                  bleStatus === 'connected' ? 'text-teal-300' : 'text-amber-200'
                }`}
              >
                {bleMessage}
              </p>
            )}

            {liveBpm !== null && (
              <div className="flex items-center justify-between pt-3 border-t border-sky-200/15">
                <div className="flex items-center gap-3">
                  <HeartPulse className="w-8 h-8 text-rose-300" />
                  <div>
                    <p className="font-mono text-3xl font-bold tabular-nums text-white">{liveBpm} BPM</p>
                    <p className="text-xs text-sky-200/75">{bleDeviceName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void saveReading('bluetooth', liveBpm)}
                  className="px-4 py-2 rounded-xl bg-teal-300 text-slate-950 text-xs font-semibold"
                >
                  Save Live Reading
                </button>
              </div>
            )}
          </div>

          {/* 60-Second Tap Pulse Counter */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                No Strap Nearby? Tap Your Pulse Live
              </h3>
              <p className="text-xs text-sky-200/75 mt-0.5">
                Place two fingers on your wrist and tap the button in rhythm with 5–8 heartbeats to measure BPM right now.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleTapPulse}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-rose-400/20 border border-rose-300/45 hover:bg-rose-400/30 text-rose-100 font-semibold text-sm transition-transform active:scale-95"
              >
                <HeartPulse className="w-5 h-5 text-rose-300" />
                Tap on Heartbeat
              </button>
              <div className="font-mono tabular-nums">
                <p className="text-2xl font-bold text-white">{tapBpm ?? '--'} BPM</p>
                <p className="text-xs text-sky-200/70">{tapCount} taps measured</p>
              </div>
              {tapBpm !== null && (
                <button
                  type="button"
                  onClick={() => void saveReading('tap', tapBpm)}
                  className="px-4 py-2 rounded-xl bg-teal-300/20 border border-teal-300/40 text-teal-100 text-xs font-semibold hover:bg-teal-300/30"
                >
                  Save Pulse BPM
                </button>
              )}
            </div>
          </div>

          {/* Manual Smartwatch Sync */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveReading('manual');
            }}
            className="glass-panel rounded-3xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Sync Smartwatch Snapshot
            </h3>
            {notice && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-400/15 border border-teal-300/35 text-teal-100 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {notice}
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-4">
                <label className="block text-xs text-sky-200/80 mb-1">Device Name</label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">BPM</label>
                <input
                  type="number"
                  min={30}
                  max={240}
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">HRV (ms)</label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={hrvMs}
                  onChange={(e) => setHrvMs(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">Sleep (hrs)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">Steps</label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Wearable Reading'}
            </button>
          </form>
        </div>

        {/* Reading History */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">Recent Physiological Readings</h3>
          {wearables.length === 0 ? (
            <p className="text-sm text-sky-200/75">
              Pair a wearable or save a pulse check to see your BPM, HRV, and estimated stress index history here.
            </p>
          ) : (
            <div className="divide-y divide-sky-200/10">
              {wearables.slice(0, 10).map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{r.deviceName}</p>
                    <p className="text-xs text-sky-200/70">
                      {r.source} · {r.sleepHours}h sleep · {formatTimeAgo(r.createdAt)}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="font-bold text-white">{r.bpm} BPM</p>
                    <p className="text-xs text-sky-300">Stress {r.stressIndex}/100</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

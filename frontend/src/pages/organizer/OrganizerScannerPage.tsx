import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode, type CameraDevice } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  History,
  Keyboard,
  Loader2,
  ScanLine,
  XCircle,
} from 'lucide-react';
import { organizerService } from '@/services/organizerService';
import { extractErrorMessage } from '@/lib/apiClient';
import { formatTimeOnly } from '@/lib/format';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';

interface ScanResultItem {
  id: string;
  ticketPayload: string;
  valid: boolean;
  message: string;
  timestamp: string;
}

const READER_ELEMENT_ID = 'smartqr-camera-reader';

export function OrganizerScannerPage() {
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [manualInput, setManualInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [latestResult, setLatestResult] = useState<ScanResultItem | null>(null);
  const [history, setHistory] = useState<ScanResultItem[]>([]);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingLockRef = useRef(false);
  const lastCodeRef = useRef('');
  const manualInputRef = useRef<HTMLInputElement>(null);

  const verifyTicket = useCallback(async (rawPayload: string) => {
    const trimmed = rawPayload.trim();
    if (!trimmed) return;
    if (processingLockRef.current || trimmed === lastCodeRef.current) return;

    processingLockRef.current = true;
    lastCodeRef.current = trimmed;
    setIsVerifying(true);

    try {
      navigator.vibrate?.(150);
    } catch {
      // Vibration is optional on desktop browsers
    }

    try {
      const msg = await organizerService.scanTicket(trimmed);
      const entry: ScanResultItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ticketPayload: trimmed,
        valid: true,
        message: msg,
        timestamp: new Date().toISOString(),
      };
      setLatestResult(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 25));
    } catch (error) {
      const entry: ScanResultItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ticketPayload: trimmed,
        valid: false,
        message: extractErrorMessage(error, 'Ticket verification failed.'),
        timestamp: new Date().toISOString(),
      };
      setLatestResult(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 25));
    } finally {
      setIsVerifying(false);
      window.setTimeout(() => {
        processingLockRef.current = false;
      }, 1000);
      window.setTimeout(() => {
        lastCodeRef.current = '';
      }, 3000);
    }
  }, []);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors on unmount
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const startCamera = useCallback(
    async (cameraId?: string) => {
      setCameraError(null);
      setCameraStarting(true);
      try {
        await stopCamera();
        const devices = await Html5Qrcode.getCameras();
        setCameras(devices);

        if (devices.length === 0) {
          setCameraError('No camera detected on this device. Use USB or manual ticket entry below.');
          return;
        }

        const chosenId = cameraId || selectedCameraId || devices[0]?.id;
        if (!chosenId) {
          setCameraError('Could not select a camera device.');
          return;
        }
        setSelectedCameraId(chosenId);

        const scanner = new Html5Qrcode(READER_ELEMENT_ID, false);
        scannerRef.current = scanner;

        await scanner.start(
          chosenId,
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            void verifyTicket(decodedText);
          },
          () => {
            // Ignore per-frame decode misses
          },
        );
        setCameraActive(true);
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? `Camera unavailable: ${err.message}`
            : 'Camera access was denied or is unavailable.',
        );
      } finally {
        setCameraStarting(false);
      }
    },
    [selectedCameraId, stopCamera, verifyTicket],
  );

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!manualInput.trim()) return;
    const payload = manualInput;
    setManualInput('');
    lastCodeRef.current = '';
    void verifyTicket(payload);
    manualInputRef.current?.focus();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Door QR Scanner</h1>
            <p className="mt-1 text-sm text-slate-500">
              Scan attendee QR tickets via device camera or USB barcode scanner.
            </p>
          </div>
          <Badge tone={cameraActive ? 'success' : 'neutral'}>
            {cameraActive ? 'Camera Live' : 'Standby'}
          </Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Scanner + Manual Input */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Camera Scanner</CardTitle>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Automatic 3-second cooldown prevents accidental double scans.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {cameras.length > 1 ? (
                    <select
                      aria-label="Select camera"
                      value={selectedCameraId}
                      onChange={(e) => {
                        setSelectedCameraId(e.target.value);
                        if (cameraActive) {
                          void startCamera(e.target.value);
                        }
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                    >
                      {cameras.map((cam) => (
                        <option key={cam.id} value={cam.id}>
                          {cam.label || cam.id}
                        </option>
                      ))}
                    </select>
                  ) : null}

                  {cameraActive ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void stopCamera()}
                      leftIcon={<CameraOff className="h-4 w-4" />}
                    >
                      Stop Camera
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      isLoading={cameraStarting}
                      onClick={() => void startCamera()}
                      leftIcon={<Camera className="h-4 w-4" />}
                    >
                      Start Camera
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {cameraError ? <Alert tone="warning">{cameraError}</Alert> : null}

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                  <div id={READER_ELEMENT_ID} className="min-h-[260px] w-full" />
                  {!cameraActive && !cameraStarting ? (
                    <div className="flex flex-col items-center justify-center px-6 py-10 text-center text-slate-400">
                      <ScanLine className="h-10 w-10 text-slate-500" />
                      <p className="mt-3 text-sm font-medium text-slate-200">
                        Camera scanner is paused
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Click &ldquo;Start Camera&rdquo; above or use the USB / manual input below.
                      </p>
                    </div>
                  ) : null}
                </div>

                {/* Live Verification Result Banner */}
                {isVerifying ? (
                  <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-4 text-sm font-medium text-brand-700">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Verifying ticket with backend...</span>
                  </div>
                ) : latestResult ? (
                  <div
                    role="status"
                    className={`flex items-start gap-3 rounded-xl border-2 px-5 py-4 ${
                      latestResult.valid
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                        : 'border-rose-500 bg-rose-50 text-rose-900'
                    }`}
                  >
                    {latestResult.valid ? (
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold">
                        {latestResult.valid ? 'VALID TICKET' : 'CHECK-IN REJECTED'}
                      </p>
                      <p className="mt-0.5 text-sm font-medium">{latestResult.message}</p>
                      <p className="mt-1 font-mono text-xs opacity-75 break-all">
                        {latestResult.ticketPayload}
                      </p>
                    </div>
                  </div>
                ) : null}

                {/* Manual / USB Scanner Input */}
                <form
                  onSubmit={handleManualSubmit}
                  className="border-t border-slate-100 pt-4"
                >
                  <label
                    htmlFor="manual-ticket-input"
                    className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <Keyboard className="h-4 w-4 text-slate-400" />
                    <span>USB Scanner / Manual Ticket ID</span>
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      ref={manualInputRef}
                      id="manual-ticket-input"
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="TICKET-..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    <Button type="submit" isLoading={isVerifying}>
                      Verify
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Session Scan Log */}
          <div className="lg:col-span-5">
            <Card className="h-full">
              <CardHeader className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-500" />
                  <CardTitle>Recent Scans ({history.length})</CardTitle>
                </div>
                {history.length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => setHistory([])}>
                    Clear
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Scanned tickets from this session will appear here.
                  </p>
                ) : (
                  <ul className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1 custom-scrollbar">
                    {history.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone={item.valid ? 'success' : 'danger'}>
                            {item.valid ? 'Granted' : 'Rejected'}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {formatTimeOnly(item.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-slate-900">
                          {item.message}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                          {item.ticketPayload}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

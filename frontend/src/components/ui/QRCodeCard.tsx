import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { copyToClipboard } from '@/lib/format';
import { useToast } from '@/components/ui/Toast';

interface QRCodeCardProps {
  value: string;
  title: string;
  subtitle?: string;
  fileName?: string;
  openHref?: string;
}

export function QRCodeCard({
  value,
  title,
  subtitle,
  fileName = 'smartqr-code',
  openHref,
}: QRCodeCardProps) {
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      showToast({ tone: 'success', title: 'Copied to clipboard' });
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${fileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-5 text-center">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}

      <div
        ref={canvasWrapRef}
        className="mt-4 inline-flex rounded-xl border border-slate-200 bg-white p-3.5 shadow-card"
      >
        <QRCodeCanvas value={value} size={184} level="H" marginSize={1} />
      </div>

      <div className="mt-4 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left">
        <p className="truncate font-mono text-xs text-slate-600" title={value}>
          {value}
        </p>
      </div>

      <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopy}
          leftIcon={copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownload}
          leftIcon={<Download className="h-3.5 w-3.5" />}
        >
          Download PNG
        </Button>
        {openHref ? (
          <a
            href={openHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <span>Open</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

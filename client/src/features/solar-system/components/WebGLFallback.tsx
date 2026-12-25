import { AlertCircle } from 'lucide-react';
import { CosmicReplay } from '../../../components/CosmicReplay';

interface WebGLFallbackProps {
  baseIsoDate: string;
  reason?: string;
}

export function WebGLFallback({ baseIsoDate, reason }: WebGLFallbackProps) {
  return (
    <div className="space-y-4">
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-[#D9B66C]/30 bg-[#0B1224]/75 p-4 text-sm text-[#C7D0E4]"
      >
        <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#D9B66C]" />
        <p>
          {reason ??
            'Interactive 3D WebGL rendering is unavailable on this device or browser. Showing the accessible 2D Cosmic Replay view powered by the same real Astronomy Engine positions.'}
        </p>
      </div>
      <CosmicReplay baseIsoDate={baseIsoDate} />
    </div>
  );
}

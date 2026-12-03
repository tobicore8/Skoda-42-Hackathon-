// Camera scanner for the other person's QR code. Needs HTTPS or localhost; the code field is the fallback.
import { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useId, useRef } from 'react';

export function QrScanner({ onScan, onError }: { onScan: (text: string) => void; onError: () => void }) {
  const id = useId().replace(/:/g, '');
  const handlers = useRef({ onScan, onError });
  handlers.current = { onScan, onError };

  useEffect(() => {
    const scanner = new Html5Qrcode(id);
    let running = false;
    scanner
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, (text) => handlers.current.onScan(text), () => undefined)
      .then(() => { running = true; })
      .catch(() => handlers.current.onError());
    return () => {
      if (running) scanner.stop().then(() => scanner.clear()).catch(() => undefined);
    };
  }, [id]);

  return <div id={id} className="scanner" />;
}

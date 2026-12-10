import { ClipboardPaste } from 'lucide-react';
import { SAMPLE_PACKETS, type SamplePacket } from '../data/samplePackets';

interface Props {
  onSelect: (packet: SamplePacket) => void;
}

export function SamplePacketBar({ onSelect }: Props) {
  return (
    <div className="row" role="group" aria-label="Load sample vendor packets">
      <span className="field-hint">Load synthetic fixture:</span>
      {SAMPLE_PACKETS.map((packet) => (
        <button
          key={packet.id}
          type="button"
          className="btn btn-secondary"
          onClick={() => onSelect(packet)}
        >
          <ClipboardPaste size={14} aria-hidden="true" />
          <span>{packet.label}</span>
        </button>
      ))}
    </div>
  );
}

import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOKR } from '../context/OKRContext';
import type { OKRData } from '../types/okr';
import { FileUp, FileJson, ArrowRight } from 'lucide-react';

export default function UploadPage() {
  const { data, loadData, customerName, setCustomerName } = useOKR();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target?.result as string) as OKRData;
          if (!json.okrs || !Array.isArray(json.okrs)) {
            alert('Invalid OKR JSON: expected { "okrs": [...] }');
            return;
          }
          loadData(json);
          navigate('/dashboard');
        } catch {
          alert('Failed to parse JSON file');
        }
      };
      reader.readAsText(file);
    },
    [loadData, navigate]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const totalKRs = data
    ? data.okrs.reduce((sum, p) => sum + p.key_results.length, 0)
    : 0;

  return (
    <div className="max-w-2xl mx-auto mt-16">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-white mb-3">
          GitHub Customer Maturity Tracker
        </h2>
        <p className="text-[#8b949e] text-base leading-relaxed">
          Upload your OKR JSON file to score capabilities across the five-stage
          maturity model:{' '}
          <span className="text-[#58a6ff]">Onboard</span> →{' '}
          <span className="text-[#3fb950]">Adopt</span> →{' '}
          <span className="text-[#d29922]">Optimize</span> →{' '}
          <span className="text-[#db6d28]">Sustain</span> →{' '}
          <span className="text-[#bc8cff]">Elevate</span>
        </p>
      </div>

      {/* Resume banner when session data exists */}
      {data && (
        <div className="mb-6 bg-[#0d419d]/20 border border-[#58a6ff]/30 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#58a6ff] mb-1">
                Previous session restored
              </h3>
              <p className="text-sm text-[#8b949e]">
                {customerName ? (
                  <>
                    <span className="text-[#e6edf3]">{customerName}</span> —{' '}
                  </>
                ) : null}
                {data.okrs.length} phases, {totalKRs} key results loaded
              </p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 px-4 py-2 bg-[#238636] hover:bg-[#2ea043] text-white rounded-md text-sm font-medium transition-colors cursor-pointer"
            >
              Continue
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="mb-6">
        <label className="block text-sm font-medium text-[#e6edf3] mb-2">
          Customer Name
        </label>
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="e.g. Acme Corp"
          className="w-full px-4 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-md text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff]"
        />
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-[#30363d] rounded-lg p-12 text-center cursor-pointer hover:border-[#58a6ff] hover:bg-[#58a6ff]/5 transition-colors"
      >
        <FileUp className="mx-auto mb-4 text-[#8b949e]" size={48} />
        <p className="text-white font-medium mb-2">
          {data ? 'Upload a new OKR JSON file (replaces current data)' : 'Drop your OKR JSON file here'}
        </p>
        <p className="text-[#8b949e] text-sm">or click to browse</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>

      <div className="mt-8 bg-[#161b22] border border-[#30363d] rounded-lg p-5">
        <div className="flex items-center gap-2 mb-3">
          <FileJson size={18} className="text-[#58a6ff]" />
          <h3 className="text-sm font-medium text-white">Expected Format</h3>
        </div>
        <pre className="text-xs text-[#8b949e] bg-[#0d1117] rounded-md p-4 overflow-x-auto">
{`{
  "okrs": [
    {
      "phase": "Onboard (0-30 Days)",
      "overall_score": 0.4,
      "key_results": [
        {
          "score": 0.0,
          "key_result": "Complete the GitHub...",
          "category": "Enterprise Onboarding"
        }
      ]
    }
  ]
}`}
        </pre>
      </div>
    </div>
  );
}

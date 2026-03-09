import { useState } from 'react';
import { getRecords } from '../store';

function getBallColor(num: number): string {
  if (num >= 1 && num <= 9) return 'from-red-500 to-red-600';
  if (num >= 10 && num <= 19) return 'from-blue-500 to-blue-600';
  if (num >= 20 && num <= 29) return 'from-green-500 to-green-600';
  if (num >= 30 && num <= 39) return 'from-purple-500 to-purple-600';
  return 'from-yellow-500 to-yellow-600';
}

export default function GeneratePage() {
  const [periods, setPeriods] = useState('');
  const [minFreq, setMinFreq] = useState('');
  const [generated, setGenerated] = useState<number[] | null>(null);
  const [eligible, setEligible] = useState<{ number: number; count: number }[]>([]);
  const [error, setError] = useState('');
  const [animating, setAnimating] = useState(false);

  const handleGenerate = () => {
    setError('');
    setGenerated(null);

    const n = parseInt(periods, 10);
    const freq = parseInt(minFreq, 10);
    if (isNaN(n) || n < 1) { setError('請輸入有效期數'); return; }
    if (isNaN(freq) || freq < 1) { setError('請輸入有效次數'); return; }

    const records = getRecords();
    const recent = records.slice(0, n);

    if (recent.length === 0) {
      setError('無記錄可供分析，請先在「記錄」頁面新增數據');
      return;
    }

    // Count frequency of each number (1-49), only No.1 to No.6
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 49; i++) counts[i] = 0;
    for (const record of recent) {
      for (const num of record.numbers) {
        counts[num]++;
      }
    }

    // Filter numbers that appear >= freq times
    const qualified = [];
    for (let i = 1; i <= 49; i++) {
      if (counts[i] >= freq) {
        qualified.push({ number: i, count: counts[i] });
      }
    }

    qualified.sort((a, b) => b.count - a.count);
    setEligible(qualified);

    if (qualified.length < 6) {
      setError(`符合條件的號碼只有 ${qualified.length} 個（需至少6個），請降低次數要求或增加期數`);
      return;
    }

    // Randomly pick 6 from qualified
    const pool = qualified.map(q => q.number);
    const selected: number[] = [];
    const poolCopy = [...pool];
    for (let i = 0; i < 6; i++) {
      const idx = Math.floor(Math.random() * poolCopy.length);
      selected.push(poolCopy[idx]);
      poolCopy.splice(idx, 1);
    }
    selected.sort((a, b) => a - b);

    // Animate
    setAnimating(true);
    setTimeout(() => {
      setGenerated(selected);
      setAnimating(false);
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Input panel */}
      <div className="bg-gray-800/80 backdrop-blur rounded-xl p-6 border border-gray-700 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">📅 期數</label>
            <input
              type="number"
              min={1}
              value={periods}
              onChange={e => setPeriods(e.target.value)}
              placeholder="例如: 100 (最近100期)"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">以最近 N 期作為分析範圍</p>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">🔢 最少次數</label>
            <input
              type="number"
              min={1}
              value={minFreq}
              onChange={e => setMinFreq(e.target.value)}
              placeholder="例如: 3 (出現3次或以上)"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">只選出現 N 次或以上的號碼</p>
          </div>
        </div>
        <button
          onClick={handleGenerate}
          className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-gray-900 font-bold py-3 rounded-lg text-lg transition-all cursor-pointer transform hover:scale-[1.01] active:scale-[0.99]"
        >
          🎰 生成號碼
        </button>
        {error && <p className="text-red-400 text-sm">⚠️ {error}</p>}
      </div>

      {/* Generated numbers */}
      {(animating || generated) && (
        <div className="bg-gray-800/80 backdrop-blur rounded-xl p-8 border border-gray-700 text-center">
          <h3 className="text-lg font-semibold text-gray-300 mb-6">🎯 生成結果</h3>
          <div className="flex justify-center gap-4 flex-wrap">
            {animating ? (
              [0, 1, 2, 3, 4, 5].map(i => (
                <div
                  key={i}
                  className="w-16 h-16 rounded-full bg-gray-700 animate-pulse flex items-center justify-center"
                >
                  <span className="text-gray-500 text-xl">?</span>
                </div>
              ))
            ) : generated ? (
              generated.map((num, i) => (
                <div
                  key={i}
                  className={`w-16 h-16 rounded-full bg-gradient-to-br ${getBallColor(num)} flex items-center justify-center shadow-lg transform animate-bounce`}
                  style={{ animationDelay: `${i * 0.1}s`, animationDuration: '0.6s', animationIterationCount: '1' }}
                >
                  <span className="text-white text-2xl font-bold drop-shadow">{num}</span>
                </div>
              ))
            ) : null}
          </div>
          {generated && (
            <button
              onClick={handleGenerate}
              className="mt-6 bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded-lg text-sm transition-colors cursor-pointer"
            >
              🔄 重新生成
            </button>
          )}
        </div>
      )}

      {/* Eligible numbers */}
      {eligible.length > 0 && (
        <div className="bg-gray-800/80 backdrop-blur rounded-xl p-5 border border-gray-700">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">
            📋 符合條件的號碼（共 {eligible.length} 個）
          </h3>
          <div className="flex flex-wrap gap-2">
            {eligible.map(e => (
              <div
                key={e.number}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                  generated?.includes(e.number)
                    ? 'bg-yellow-500/30 text-yellow-300 ring-1 ring-yellow-500'
                    : 'bg-gray-700/50 text-gray-400'
                }`}
              >
                <span className="font-bold">{e.number}</span>
                <span className="text-[10px] opacity-70">({e.count}次)</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

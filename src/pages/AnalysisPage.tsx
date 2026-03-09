import { useState } from 'react';
import { getRecords } from '../store';
import { NumberStat } from '../types';

function getBallColor(num: number): string {
  if (num >= 1 && num <= 9) return 'bg-red-500/20 text-red-400';
  if (num >= 10 && num <= 19) return 'bg-blue-500/20 text-blue-400';
  if (num >= 20 && num <= 29) return 'bg-green-500/20 text-green-400';
  if (num >= 30 && num <= 39) return 'bg-purple-500/20 text-purple-400';
  return 'bg-yellow-500/20 text-yellow-400';
}

export default function AnalysisPage() {
  const [periods, setPeriods] = useState('');
  const [stats, setStats] = useState<NumberStat[] | null>(null);
  const [usedPeriods, setUsedPeriods] = useState(0);

  const handleAnalyze = () => {
    const n = parseInt(periods, 10);
    if (isNaN(n) || n < 1) return;

    const records = getRecords();
    const recent = records.slice(0, n);
    setUsedPeriods(recent.length);

    if (recent.length === 0) {
      setStats([]);
      return;
    }

    // Count frequency of each number (1-49) in No.1 to No.6 only (exclude special)
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 49; i++) counts[i] = 0;

    for (const record of recent) {
      for (const num of record.numbers) {
        counts[num]++;
      }
    }

    const totalDraws = recent.length;
    const result: NumberStat[] = [];
    for (let i = 1; i <= 49; i++) {
      result.push({
        number: i,
        count: counts[i],
        probability: totalDraws > 0 ? counts[i] / totalDraws : 0,
      });
    }

    // Sort by count descending, then by probability descending
    result.sort((a, b) => b.count - a.count || b.probability - a.probability);
    setStats(result);
  };

  const maxCount = stats ? Math.max(...stats.map(s => s.count), 1) : 1;

  return (
    <div className="space-y-6">
      {/* Input */}
      <div className="bg-gray-800/80 backdrop-blur rounded-xl p-5 border border-gray-700">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-48">
            <label className="block text-sm text-gray-400 mb-2">期數</label>
            <input
              type="number"
              min={1}
              value={periods}
              onChange={e => setPeriods(e.target.value)}
              placeholder="例如: 100 (最近100期)"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 focus:outline-none"
            />
          </div>
          <button
            onClick={handleAnalyze}
            disabled={!periods || parseInt(periods) < 1}
            className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-600 text-gray-900 font-bold px-8 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            📊 分析
          </button>
        </div>
      </div>

      {/* Results */}
      {stats !== null && (
        <>
          <div className="text-sm text-gray-400">
            分析最近 <span className="text-yellow-400 font-bold">{usedPeriods}</span> 期記錄（不含特別號碼）
          </div>

          {stats.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-4xl mb-3">📭</p>
              <p>無記錄可供分析</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-700">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-gray-300">
                    <th className="px-4 py-3 text-center font-semibold w-20">No.</th>
                    <th className="px-4 py-3 text-center font-semibold w-24">次數</th>
                    <th className="px-4 py-3 text-left font-semibold">概率</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s, idx) => (
                    <tr
                      key={s.number}
                      className={`border-t border-gray-700/50 ${idx % 2 === 0 ? 'bg-gray-900/30' : 'bg-gray-800/30'} hover:bg-gray-700/30 transition-colors`}
                    >
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-bold text-sm ${getBallColor(s.number)}`}>
                          {s.number}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-lg font-bold text-white">
                        {s.count}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-gray-700 rounded-full h-4 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 transition-all duration-500"
                              style={{ width: `${(s.count / maxCount) * 100}%` }}
                            />
                          </div>
                          <span className="text-gray-300 font-mono text-sm w-16 text-right">
                            {(s.probability * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

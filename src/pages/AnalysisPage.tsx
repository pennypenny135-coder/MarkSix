import { useState } from 'react';
import { getRecords } from '../store';
import { NumberStat } from '../types';

const WAVE_RED = [1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46];
const WAVE_BLUE = [3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48];
const TOTAL_NUMBERS = 49;
const WAVE_THEORY = {
  red: WAVE_RED.length / TOTAL_NUMBERS,
  blue: WAVE_BLUE.length / TOTAL_NUMBERS,
  green: (TOTAL_NUMBERS - WAVE_RED.length - WAVE_BLUE.length) / TOTAL_NUMBERS,
};
const BAR_SCALE = 0.6; // 進度條滿格代表 60%，方便對照理論 ~33%

function getBallColor(num: number): string {
  if (WAVE_RED.includes(num)) return 'bg-red-500/20 text-red-400';
  if (WAVE_BLUE.includes(num)) return 'bg-blue-500/20 text-blue-400';
  return 'bg-green-500/20 text-green-400';
}
function waveOfNum(n: number): 'red' | 'blue' | 'green' {
  if (WAVE_RED.includes(n)) return 'red';
  if (WAVE_BLUE.includes(n)) return 'blue';
  return 'green';
}

interface WaveStat {
  key: 'red' | 'blue' | 'green';
  label: string;
  count: number;
  actual: number; // 0..1
  theory: number; // 0..1
  diff: number;   // 百分點 (actual - theory) * 100
}
const WAVE_STYLE: Record<WaveStat['key'], { bar: string; dot: string; text: string }> = {
  red:   { bar: 'bg-red-500',   dot: 'bg-red-500',   text: 'text-red-400' },
  blue:  { bar: 'bg-blue-500',  dot: 'bg-blue-500',  text: 'text-blue-400' },
  green: { bar: 'bg-green-500', dot: 'bg-green-500', text: 'text-green-400' },
};
function calcWaveStats(counts: Record<WaveStat['key'], number>, total: number): WaveStat[] {
  return (['red', 'blue', 'green'] as const).map(k => {
    const actual = total > 0 ? counts[k] / total : 0;
    const theory = WAVE_THEORY[k];
    return {
      key: k,
      label: k === 'red' ? '紅波' : k === 'blue' ? '藍波' : '綠波',
      count: counts[k],
      actual,
      theory,
      diff: (actual - theory) * 100,
    };
  });
}

export default function AnalysisPage() {
  const [periods, setPeriods] = useState('');
  const [stats, setStats] = useState<NumberStat[] | null>(null);
  const [usedPeriods, setUsedPeriods] = useState(0);
  const [waveNormal, setWaveNormal] = useState<WaveStat[] | null>(null);
  const [waveSpecial, setWaveSpecial] = useState<WaveStat[] | null>(null);

  const handleAnalyze = () => {
    const n = parseInt(periods, 10);
    if (isNaN(n) || n < 1) return;

    const records = getRecords();
    const recent = records.slice(0, n);
    setUsedPeriods(recent.length);

    if (recent.length === 0) {
      setStats([]);
      setWaveNormal([]);
      setWaveSpecial([]);
      return;
    }

    // Count frequency of each number (1-49) in No.1 to No.6 only (exclude special)
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 49; i++) counts[i] = 0;

    const normalWave: Record<WaveStat['key'], number> = { red: 0, blue: 0, green: 0 };
    const specialWave: Record<WaveStat['key'], number> = { red: 0, blue: 0, green: 0 };

    for (const record of recent) {
      for (const num of record.numbers) {
        counts[num]++;
        normalWave[waveOfNum(num)]++;
      }
      if (record.special) specialWave[waveOfNum(record.special)]++;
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
    setWaveNormal(calcWaveStats(normalWave, totalDraws * 6));
    setWaveSpecial(calcWaveStats(specialWave, totalDraws));
  };

  const maxCount = stats ? Math.max(...stats.map(s => s.count), 1) : 1;

  const renderWaveBlock = (
    title: string,
    note: string,
    rows: WaveStat[] | null
  ) => (
    <div className="bg-gray-800/80 backdrop-blur rounded-xl p-5 border border-gray-700">
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-base font-bold text-yellow-400">{title}</h3>
        <span className="text-xs text-gray-400">{note}</span>
      </div>
      <div className="space-y-3">
        {(rows || []).map(w => {
          const st = WAVE_STYLE[w.key];
          const barPct = Math.min(100, (w.actual / BAR_SCALE) * 100);
          const theoryPos = (w.theory / BAR_SCALE) * 100;
          const diffStr = `${w.diff >= 0 ? '+' : ''}${w.diff.toFixed(1)}`;
          return (
            <div key={w.key} className="grid grid-cols-[64px_70px_1fr_120px] items-center gap-3 text-sm">
              <div className="flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full ${st.dot}`} />
                <span className={`font-bold ${st.text}`}>{w.label}</span>
              </div>
              <div className="text-right font-mono text-gray-300">
                {w.count} <span className="text-xs text-gray-500">次</span>
              </div>
              <div className="relative bg-gray-700 rounded-full h-4 overflow-hidden">
                <div
                  className={`h-full rounded-full ${st.bar} transition-all duration-500`}
                  style={{ width: `${barPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                  style={{ left: `${theoryPos}%` }}
                  title={`理論 ${(w.theory * 100).toFixed(1)}%`}
                />
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-white font-bold">{(w.actual * 100).toFixed(1)}%</span>
                <span className="text-gray-500"> / {(w.theory * 100).toFixed(1)}%</span>
                <div className={w.diff >= 0 ? 'text-amber-400' : 'text-sky-400'}>
                  偏差 {diffStr}pt
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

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
            <>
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

              {/* 波色概率：實際 vs 理論 */}
              <div className="pt-2">
                <div className="text-xs text-gray-500 mb-3">
                  波色概率：實際占比 vs 理論占比（白線為理論基準；偏差以百分點 pt 計，正數＝高於理論）
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {renderWaveBlock(
                    '普通號 波色概率',
                    `No.1–No.6，共 ${usedPeriods * 6} 個球`,
                    waveNormal
                  )}
                  {renderWaveBlock(
                    '特別號 波色概率',
                    `特別號碼，共 ${usedPeriods} 個球`,
                    waveSpecial
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

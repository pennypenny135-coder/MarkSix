import { useState, useRef } from 'react';
import { DrawRecord } from '../types';
import { getRecords, saveRecords, addRecord, deleteRecord, clearRecords, generateId } from '../store';
import * as XLSX from 'xlsx';

const WAVE_RED = [1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46];
const WAVE_BLUE = [3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48];
function waveBallColor(n: number): string {
  if (WAVE_RED.includes(n)) return 'bg-red-500/20 text-red-400';
  if (WAVE_BLUE.includes(n)) return 'bg-blue-500/20 text-blue-400';
  return 'bg-green-500/20 text-green-400';
}

function formatDate(isoString: string): string {
  const d = new Date(isoString);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function parseDateInput(value: string): string {
  // value from input[type=date] is yyyy-mm-dd
  return new Date(value + 'T00:00:00').toISOString();
}

function parseDDMMYYYY(s: string): string | null {
  // Try to parse dd/mm/yyyy or dd-mm-yyyy
  const parts = s.split(/[\/\-\.]/);
  if (parts.length === 3) {
    const dd = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10);
    const yyyy = parseInt(parts[2], 10);
    if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && yyyy >= 1900) {
      return new Date(yyyy, mm - 1, dd).toISOString();
    }
  }
  // Try yyyy-mm-dd or yyyy/mm/dd
  if (parts.length === 3) {
    const yyyy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10);
    const dd = parseInt(parts[2], 10);
    if (yyyy >= 1900 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return new Date(yyyy, mm - 1, dd).toISOString();
    }
  }
  // Try as Date directly
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString();
  return null;
}

function excelDateToISO(serial: number): string {
  // Excel serial date to JS date
  const utc_days = Math.floor(serial - 25569);
  const d = new Date(utc_days * 86400 * 1000);
  return d.toISOString();
}

export default function RecordsPage() {
  const [records, setRecords] = useState<DrawRecord[]>(getRecords());
  const [showForm, setShowForm] = useState(false);
  const [formDate, setFormDate] = useState('');
  const [formNumbers, setFormNumbers] = useState(['', '', '', '', '', '']);
  const [formSpecial, setFormSpecial] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => setRecords(getRecords());

  const handleAdd = () => {
    setError('');
    if (!formDate) { setError('請輸入日期'); return; }
    const nums = formNumbers.map(n => parseInt(n, 10));
    const spec = parseInt(formSpecial, 10);
    if (nums.some(n => isNaN(n) || n < 1 || n > 49)) { setError('號碼必須為 1-49'); return; }
    if (isNaN(spec) || spec < 1 || spec > 49) { setError('特別號碼必須為 1-49'); return; }
    const uniqueNums = new Set(nums);
    if (uniqueNums.size !== 6) { setError('6個號碼不能重複'); return; }
    if (uniqueNums.has(spec)) { setError('特別號碼不能與其他號碼重複'); return; }

    const record: DrawRecord = {
      id: generateId(),
      date: parseDateInput(formDate),
      numbers: nums.sort((a, b) => a - b) as [number, number, number, number, number, number],
      special: spec,
    };
    addRecord(record);
    refresh();
    setShowForm(false);
    setFormDate('');
    setFormNumbers(['', '', '', '', '', '']);
    setFormSpecial('');
  };

  const handleDelete = (id: string) => {
    if (confirm('確定刪除此記錄？')) {
      deleteRecord(id);
      refresh();
    }
  };

  const handleExport = () => {
    const data = records.map(r => ({
      '日期': formatDate(r.date),
      'No.1': r.numbers[0],
      'No.2': r.numbers[1],
      'No.3': r.numbers[2],
      'No.4': r.numbers[3],
      'No.5': r.numbers[4],
      'No.6': r.numbers[5],
      '特別號碼': r.special,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Mark Six Records');
    // Set column widths
    ws['!cols'] = [
      { wch: 12 }, { wch: 6 }, { wch: 6 }, { wch: 6 },
      { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 10 },
    ];
    XLSX.writeFile(wb, 'marksix_records.xlsx');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<any>(ws);

        const newRecords: DrawRecord[] = [];
        for (const row of json) {
          let dateStr: string | null = null;
          const rawDate = row['日期'] || row['date'] || row['Date'];
          if (typeof rawDate === 'number') {
            dateStr = excelDateToISO(rawDate);
          } else if (typeof rawDate === 'string') {
            dateStr = parseDDMMYYYY(rawDate);
          }
          if (!dateStr) continue;

          const nums: number[] = [];
          for (let i = 1; i <= 6; i++) {
            const v = row[`No.${i}`] || row[`no.${i}`] || row[`NO.${i}`];
            const n = parseInt(String(v), 10);
            if (!isNaN(n) && n >= 1 && n <= 49) nums.push(n);
          }
          if (nums.length !== 6) continue;

          const specVal = row['特別號碼'] || row['special'] || row['Special'];
          const spec = parseInt(String(specVal), 10);
          if (isNaN(spec) || spec < 1 || spec > 49) continue;

          newRecords.push({
            id: generateId() + Math.random().toString(36).substring(2, 5),
            date: dateStr,
            numbers: nums.sort((a, b) => a - b) as [number, number, number, number, number, number],
            special: spec,
          });
        }

        if (newRecords.length === 0) {
          alert('未能從檔案中讀取有效記錄');
          return;
        }

        const existing = getRecords();
        const all = [...existing, ...newRecords];
        all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        saveRecords(all);
        refresh();
        alert(`成功匯入 ${newRecords.length} 條記錄`);
      } catch (err) {
        alert('匯入失敗，請確認檔案格式正確');
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const updateNumber = (index: number, value: string) => {
    const updated = [...formNumbers];
    updated[index] = value;
    setFormNumbers(updated);
  };

  return (
    <div className="space-y-4">
      {/* Actions bar */}
      <div className="flex flex-wrap gap-3 items-center">
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2 cursor-pointer"
        >
          <span className="text-lg">＋</span> 新增記錄
        </button>
        <button
          onClick={handleExport}
          disabled={records.length === 0}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          📤 匯出 Excel
        </button>
        <label className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors cursor-pointer">
          📥 匯入 Excel
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImport}
            className="hidden"
          />
        </label>
        <button
          onClick={() => {
            if (confirm('確定要重置所有記錄？此操作無法撤銷！')) {
              clearRecords();
              refresh();
            }
          }}
          disabled={records.length === 0}
          className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-5 py-2.5 rounded-lg font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ml-auto"
        >
          🗑️ 重置
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-gray-800/80 backdrop-blur rounded-xl p-5 border border-gray-700 space-y-4">
          <h3 className="text-lg font-semibold text-yellow-400">新增開獎記錄</h3>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm text-gray-400 mb-1">日期</label>
              <input
                type="date"
                value={formDate}
                onChange={e => setFormDate(e.target.value)}
                className="bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white w-40 focus:border-yellow-500 focus:outline-none"
              />
            </div>
            {[0, 1, 2, 3, 4, 5].map(i => (
              <div key={i}>
                <label className="block text-sm text-gray-400 mb-1">No.{i + 1}</label>
                <input
                  type="number"
                  min={1}
                  max={49}
                  value={formNumbers[i]}
                  onChange={e => updateNumber(i, e.target.value)}
                  className="bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white w-16 text-center focus:border-yellow-500 focus:outline-none"
                />
              </div>
            ))}
            <div>
              <label className="block text-sm text-gray-400 mb-1">特別號碼</label>
              <input
                type="number"
                min={1}
                max={49}
                value={formSpecial}
                onChange={e => setFormSpecial(e.target.value)}
                className="bg-gray-900 border border-red-600 rounded-lg px-3 py-2 text-red-400 w-16 text-center focus:border-red-400 focus:outline-none"
              />
            </div>
            <button
              onClick={handleAdd}
              className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-bold px-6 py-2 rounded-lg transition-colors cursor-pointer"
            >
              確認新增
            </button>
          </div>
          {error && <p className="text-red-400 text-sm">⚠️ {error}</p>}
        </div>
      )}

      {/* Records table */}
      {records.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="text-5xl mb-4">📋</p>
          <p className="text-lg">暫無記錄</p>
          <p className="text-sm mt-1">請新增或匯入開獎記錄</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-gray-300">
                <th className="px-4 py-3 text-left font-semibold">日期</th>
                <th className="px-3 py-3 text-center font-semibold">No.1</th>
                <th className="px-3 py-3 text-center font-semibold">No.2</th>
                <th className="px-3 py-3 text-center font-semibold">No.3</th>
                <th className="px-3 py-3 text-center font-semibold">No.4</th>
                <th className="px-3 py-3 text-center font-semibold">No.5</th>
                <th className="px-3 py-3 text-center font-semibold">No.6</th>
                <th className="px-3 py-3 text-center font-semibold text-red-400">特別號碼</th>
                <th className="px-3 py-3 text-center font-semibold">操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => (
                <tr key={r.id} className={`border-t border-gray-700/50 ${idx % 2 === 0 ? 'bg-gray-900/30' : 'bg-gray-800/30'} hover:bg-gray-700/30 transition-colors`}>
                  <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{formatDate(r.date)}</td>
                  {r.numbers.map((n, i) => (
                    <td key={i} className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${waveBallColor(n)} font-bold text-sm`}>
                        {n}
                      </span>
                    </td>
                  ))}
                  <td className="px-3 py-3 text-center">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${waveBallColor(r.special)} ring-2 ring-red-500 font-bold text-sm`}>
                      {r.special}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-gray-500 hover:text-red-400 transition-colors cursor-pointer text-lg"
                      title="刪除"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-gray-500 text-sm text-right">共 {records.length} 條記錄</p>
    </div>
  );
}

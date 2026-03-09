import { useState } from 'react';
import GeneratePage from './pages/GeneratePage';
import AnalysisPage from './pages/AnalysisPage';
import RecordsPage from './pages/RecordsPage';

type Tab = 'generate' | 'analysis' | 'records';

const tabs: { key: Tab; label: string; icon: string }[] = [
  { key: 'generate', label: '生成', icon: '🎰' },
  { key: 'analysis', label: '分析', icon: '📊' },
  { key: 'records', label: '記錄', icon: '📋' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('generate');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-xl shadow-lg">
                🎱
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                  Mark Six 分析器
                </h1>
                <p className="text-xs text-gray-500">六合彩號碼分析工具</p>
              </div>
            </div>
          </div>

          {/* Tab navigation */}
          <nav className="flex gap-1 mt-4">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-t-lg text-sm font-medium transition-all cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-gray-800 text-yellow-400 border-t-2 border-yellow-400'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'generate' && <GeneratePage />}
        {activeTab === 'analysis' && <AnalysisPage />}
        {activeTab === 'records' && <RecordsPage />}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-12 py-4 text-center text-xs text-gray-600">
        Mark Six 六合彩分析器 · 僅供參考，投注需謹慎
      </footer>
    </div>
  );
}

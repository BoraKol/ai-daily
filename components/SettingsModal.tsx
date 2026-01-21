
import React, { useState, useEffect } from 'react';

type Frequency = 'daily' | 'weekly' | 'off';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPreference: string;
  onSave: (preference: Frequency) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, currentPreference, onSave }) => {
  const [selected, setSelected] = useState<Frequency>('daily');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success'>('idle');

  useEffect(() => {
    if (isOpen) {
      setSelected(currentPreference as Frequency);
      setSaveStatus('idle');
    }
  }, [isOpen, currentPreference]);

  if (!isOpen) return null;

  const handleSave = () => {
    setSaveStatus('saving');
    
    // Simulate API/Storage delay for better UX feeling
    setTimeout(() => {
      setSaveStatus('success');
      onSave(selected);
      
      // Close modal after showing success message
      setTimeout(() => {
        onClose();
      }, 1000);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div 
        className="absolute inset-0 bg-slate-900/40 dark:bg-black/70 backdrop-blur-sm transition-opacity" 
        onClick={saveStatus === 'idle' ? onClose : undefined}
      ></div>
      
      <div className="relative bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden scale-100 transition-transform">
        <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50/50 dark:bg-slate-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <i className="fas fa-sliders mr-2 text-blue-600 dark:text-blue-400"></i>
            Bildirim Ayarları
          </h3>
          <button 
            onClick={onClose}
            disabled={saveStatus !== 'idle'}
            className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 flex items-center justify-center text-gray-400 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-600 hover:text-gray-600 dark:hover:text-white transition-colors disabled:opacity-50"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            AI Daily bültenlerini ne sıklıkla almak istediğinizi seçin.
          </p>

          {/* Daily Option */}
          <label 
            className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              selected === 'daily' 
                ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-900/20 shadow-lg ring-2 ring-blue-600 dark:ring-blue-500 ring-offset-2 dark:ring-offset-slate-800 transform scale-[1.02] z-10' 
                : 'border-gray-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700'
            }`}
          >
            {selected === 'daily' && (
              <div className="absolute -top-3 right-4 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                <i className="fas fa-star text-[8px] text-yellow-300"></i>
                ÖNERİLEN
              </div>
            )}
            <input 
              type="radio" 
              name="frequency" 
              value="daily" 
              checked={selected === 'daily'}
              onChange={() => setSelected('daily')}
              className="hidden"
              disabled={saveStatus !== 'idle'}
            />
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mr-4 shadow-sm transition-colors ${
              selected === 'daily' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-400 dark:text-gray-300'
            }`}>
              <i className="fas fa-sun text-xl"></i>
            </div>
            <div className="flex-1">
              <div className={`font-bold text-base ${selected === 'daily' ? 'text-blue-900 dark:text-blue-300' : 'text-gray-900 dark:text-white'}`}>
                Günlük Rapor
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Her sabah 09:00'da günün özeti.</div>
            </div>
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                selected === 'daily' ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-200 dark:border-slate-600'
            }`}>
                {selected === 'daily' && <i className="fas fa-check text-xs"></i>}
            </div>
          </label>

          {/* Weekly Option */}
          <label 
            className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              selected === 'weekly' 
                ? 'border-purple-600 dark:border-purple-500 bg-purple-50/80 dark:bg-purple-900/20 shadow-lg ring-2 ring-purple-600 dark:ring-purple-500 ring-offset-2 dark:ring-offset-slate-800 transform scale-[1.02] z-10' 
                : 'border-gray-100 dark:border-slate-700 hover:border-purple-200 dark:hover:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700'
            }`}
          >
            <input 
              type="radio" 
              name="frequency" 
              value="weekly" 
              checked={selected === 'weekly'}
              onChange={() => setSelected('weekly')}
              className="hidden"
              disabled={saveStatus !== 'idle'}
            />
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mr-4 shadow-sm transition-colors ${
              selected === 'weekly' ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-400 dark:text-gray-300'
            }`}>
              <i className="far fa-calendar-alt text-xl"></i>
            </div>
            <div className="flex-1">
              <div className={`font-bold text-base ${selected === 'weekly' ? 'text-purple-900 dark:text-purple-300' : 'text-gray-900 dark:text-white'}`}>
                Haftalık Özet
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Her Pazartesi haftanın en iyileri.</div>
            </div>
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                selected === 'weekly' ? 'border-purple-600 bg-purple-600 text-white' : 'border-gray-200 dark:border-slate-600'
            }`}>
                {selected === 'weekly' && <i className="fas fa-check text-xs"></i>}
            </div>
          </label>

          {/* Off Option */}
          <label 
            className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              selected === 'off' 
                ? 'border-gray-600 dark:border-gray-500 bg-gray-100 dark:bg-gray-800 shadow-lg ring-2 ring-gray-600 dark:ring-gray-500 ring-offset-2 dark:ring-offset-slate-800 transform scale-[1.02] z-10' 
                : 'border-gray-100 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-500'
            }`}
          >
            <input 
              type="radio" 
              name="frequency" 
              value="off" 
              checked={selected === 'off'}
              onChange={() => setSelected('off')}
              className="hidden"
              disabled={saveStatus !== 'idle'}
            />
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mr-4 shadow-sm transition-colors ${
              selected === 'off' ? 'bg-gray-600 text-white' : 'bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-400 dark:text-gray-300'
            }`}>
              <i className="fas fa-bell-slash text-xl"></i>
            </div>
            <div className="flex-1">
              <div className={`font-bold text-base ${selected === 'off' ? 'text-gray-900 dark:text-gray-300' : 'text-gray-900 dark:text-white'}`}>
                Bildirimleri Kapat
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">E-posta gönderimi durdurulur.</div>
            </div>
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                selected === 'off' ? 'border-gray-600 bg-gray-600 text-white' : 'border-gray-200 dark:border-slate-600'
            }`}>
                {selected === 'off' && <i className="fas fa-check text-xs"></i>}
            </div>
          </label>
        </div>

        <div className="p-6 bg-gray-50 dark:bg-slate-800 flex justify-end gap-3 border-t border-gray-100 dark:border-slate-700">
          <button 
            onClick={onClose}
            disabled={saveStatus !== 'idle'}
            className="px-5 py-3 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            İptal
          </button>
          
          <button 
            onClick={handleSave}
            disabled={saveStatus !== 'idle'}
            className={`px-8 py-3 rounded-xl text-sm font-bold text-white shadow-lg transition-all flex items-center min-w-[160px] justify-center ${
                saveStatus === 'success' 
                    ? 'bg-green-500 shadow-green-200 dark:shadow-green-900/50' 
                    : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200 dark:shadow-blue-900/50'
            }`}
          >
            {saveStatus === 'idle' && (
                <span>Tercihleri Kaydet</span>
            )}
            {saveStatus === 'saving' && (
                <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                    <span>Kaydediliyor...</span>
                </>
            )}
            {saveStatus === 'success' && (
                <>
                    <i className="fas fa-check-circle mr-2"></i>
                    <span>Kaydedildi!</span>
                </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

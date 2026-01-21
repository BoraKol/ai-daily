import React, { useState, useEffect } from 'react';
import { NewsItem, Folder } from '../types';
import { incrementViewCount, getViewCount, isFirebaseConfigured } from '../services/viewStatsService';

interface NewsCardProps {
  item: NewsItem;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  folders?: Folder[];
  onMoveToFolder?: (itemId: string, folderId: string) => void;
}

export const NewsCard: React.FC<NewsCardProps> = ({ item, isBookmarked, onToggleBookmark, folders, onMoveToFolder }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFolderMenuOpen, setIsFolderMenuOpen] = useState(false);
  const [userFeedback, setUserFeedback] = useState<'useful' | 'misleading' | null>(null);
  const [showFeedbackThankYou, setShowFeedbackThankYou] = useState(false);
  const [viewCount, setViewCount] = useState<number>(0);
  const [animateViewCount, setAnimateViewCount] = useState(false);

  // Load view count on mount
  useEffect(() => {
    if (isFirebaseConfigured()) {
      getViewCount(item.id).then(count => {
        setViewCount(count);
      });
    }
  }, [item.id]);

  const SUMMARY_THRESHOLD = 180;

  const getTruncatedText = (text: string, limit: number) => {
    if (text.length <= limit) return text;
    const sub = text.substring(0, limit);
    const lastSpaceIndex = sub.lastIndexOf(' ');
    return lastSpaceIndex > 0 ? sub.substring(0, lastSpaceIndex) + '...' : sub + '...';
  };

  const isLong = item.summary.length > SUMMARY_THRESHOLD;
  const displayedSummary = isExpanded || !isLong
    ? item.summary
    : getTruncatedText(item.summary, SUMMARY_THRESHOLD);

  const wordCount = item.summary.trim().split(/\s+/).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 180));
  const formattedViewCount = viewCount.toLocaleString('tr-TR');

  const getCategoryIcon = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes('llm') || c.includes('dil')) return 'fa-language';
    if (c.includes('robot')) return 'fa-robot';
    if (c.includes('tıp') || c.includes('sağlık')) return 'fa-heart-pulse';
    if (c.includes('etik') || c.includes('güvenlik')) return 'fa-shield-halved';
    if (c.includes('görüntü') || c.includes('video')) return 'fa-image';
    if (c.includes('araç') || c.includes('tool')) return 'fa-wrench';
    return 'fa-bolt';
  };

  const handleExpandToggle = async () => {
    const newState = !isExpanded;
    setIsExpanded(newState);

    // Increment view count when expanding
    if (newState && isFirebaseConfigured()) {
      const newCount = await incrementViewCount(item.id);
      setViewCount(newCount);
      setAnimateViewCount(true);
      setTimeout(() => setAnimateViewCount(false), 300);
    }
  };

  const handleSourceClick = async () => {
    // Increment view count when clicking source link
    if (isFirebaseConfigured()) {
      const newCount = await incrementViewCount(item.id);
      setViewCount(newCount);
      setAnimateViewCount(true);
      setTimeout(() => setAnimateViewCount(false), 300);
    }
  };

  const handleShare = async () => {
    const currentUrl = window.location.href.startsWith('http') ? window.location.href : undefined;
    const shareData = {
      title: `AI Daily: ${item.title}`,
      text: `${item.title}\n\n${item.summary}`,
      ...(currentUrl ? { url: currentUrl } : {})
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        const body = shareData.text + (currentUrl ? '\n\n' + currentUrl : '');
        const mailtoUrl = `mailto:?subject=${encodeURIComponent(shareData.title)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoUrl;
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleFeedback = (type: 'useful' | 'misleading') => {
    if (userFeedback === type) {
      setUserFeedback(null);
      setShowFeedbackThankYou(false);
    } else {
      setUserFeedback(type);
      setShowFeedbackThankYou(true);
      setTimeout(() => setShowFeedbackThankYou(false), 3000);
    }
  };

  return (
    <div className="group relative bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 dark:border-slate-700 transition-all duration-300 hover:-translate-y-1">
      {/* Top Metadata Row */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/50 shadow-sm">
            <i className={`fas ${getCategoryIcon(item.category)} mr-2 text-blue-500 dark:text-blue-400`}></i>
            {item.category}
          </span>
          <div className="hidden sm:flex items-center space-x-2">
            <span className="flex items-center text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-750 px-2 py-1 rounded-md">
              <i className="far fa-clock mr-1.5"></i>
              {readingTime} dk
            </span>

            <span
              className={`flex items-center text-xs font-medium bg-slate-50 dark:bg-slate-750 px-2 py-1 rounded-md transition-all duration-300 ${animateViewCount
                  ? 'text-blue-600 dark:text-blue-400 scale-110 shadow-sm bg-blue-50 dark:bg-blue-900/20'
                  : 'text-slate-400 dark:text-slate-500'
                }`}
              title="Görüntülenme Sayısı"
            >
              <i className={`far fa-eye mr-1.5 ${animateViewCount ? 'animate-pulse' : ''}`}></i>
              {formattedViewCount}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">{item.date}</span>
          <button
            onClick={onToggleBookmark}
            className={`w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 focus:outline-none ${isBookmarked
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/50'
                : 'bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-600 hover:text-blue-600 dark:hover:text-blue-400'
              }`}
            title={isBookmarked ? "Kaydedilenlerden çıkar" : "Kaydet"}
          >
            <i className={`${isBookmarked ? 'fas' : 'far'} fa-bookmark text-sm`}></i>
          </button>
        </div>
      </div>

      {/* Title & Summary */}
      <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-4 leading-tight tracking-tight">
        {item.title}
      </h3>

      <div className="mb-6 relative">
        <p className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed font-light">
          {displayedSummary}
        </p>

        <div className="flex flex-wrap items-center gap-3 mt-3">
          {isLong && (
            <button
              onClick={handleExpandToggle}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-bold inline-flex items-center transition-colors focus:outline-none cursor-pointer"
            >
              {isExpanded ? (
                <>Devamını Gizle <i className="fas fa-chevron-up ml-1 text-[10px]"></i></>
              ) : (
                <>Devamını Oku <i className="fas fa-chevron-down ml-1 text-[10px]"></i></>
              )}
            </button>
          )}

          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSourceClick}
              className="inline-flex items-center px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg text-xs font-bold transition-colors"
            >
              Haberin Kaynağına Git <i className="fas fa-external-link-alt ml-2"></i>
            </a>
          )}
        </div>
      </div>

      {/* Sector Impact Box */}
      <div className="bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:from-violet-900/20 dark:to-fuchsia-900/20 rounded-2xl p-5 border border-violet-100/50 dark:border-violet-800/30 mb-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 shadow-sm flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0 border border-violet-100 dark:border-violet-900/50">
          <i className="fas fa-chart-line text-lg"></i>
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Sektörel Etki Analizi</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.impact}</p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-5 border-t border-slate-100 dark:border-slate-700 gap-4">
        {/* Feedback Buttons */}
        <div className="flex items-center space-x-2">
          {showFeedbackThankYou ? (
            <span className="text-xs font-bold text-green-600 dark:text-green-400 animate-fade-in flex items-center bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded-xl">
              <i className="fas fa-check-circle mr-2"></i>
              Geri bildiriminiz alındı
            </span>
          ) : (
            <>
              <button
                onClick={() => handleFeedback('useful')}
                className={`flex items-center px-3 py-2 rounded-xl text-xs font-bold transition-all ${userFeedback === 'useful'
                    ? 'bg-green-100 text-green-700 ring-1 ring-green-200 dark:bg-green-900/30 dark:text-green-400 dark:ring-green-800'
                    : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-600 dark:hover:text-green-400'
                  }`}
              >
                <i className={`${userFeedback === 'useful' ? 'fas' : 'far'} fa-thumbs-up mr-2 text-sm`}></i>
                Yararlı
              </button>
              <button
                onClick={() => handleFeedback('misleading')}
                className={`flex items-center px-3 py-2 rounded-xl text-xs font-bold transition-all ${userFeedback === 'misleading'
                    ? 'bg-red-100 text-red-700 ring-1 ring-red-200 dark:bg-red-900/30 dark:text-red-400 dark:ring-red-800'
                    : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400'
                  }`}
              >
                <i className="fas fa-triangle-exclamation mr-2 text-sm"></i>
                Hatalı
              </button>
            </>
          )}
        </div>

        {/* Right Side Actions: Folder & Share */}
        <div className="flex items-center space-x-3">
          {isBookmarked && folders && onMoveToFolder && (
            <div className="relative">
              <button
                onClick={() => setIsFolderMenuOpen(!isFolderMenuOpen)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${isFolderMenuOpen ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400'
                  }`}
              >
                <i className="fas fa-folder"></i>
                <span className="hidden sm:inline">Klasöre Taşı</span>
                <i className="fas fa-chevron-down text-[10px] ml-0.5 opacity-50"></i>
              </button>

              {isFolderMenuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsFolderMenuOpen(false)}></div>
                  <div className="absolute right-0 bottom-full mb-2 w-52 bg-white dark:bg-slate-800 rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-none border border-slate-100 dark:border-slate-700 z-30 py-2 animate-fade-in origin-bottom-right">
                    <div className="px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-50 dark:border-slate-700 mb-1">
                      Hedef Klasör
                    </div>
                    {folders.filter(f => f.id !== 'all').map(folder => (
                      <button
                        key={folder.id}
                        onClick={() => {
                          onMoveToFolder(item.id, folder.id);
                          setIsFolderMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs flex items-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${item.folderId === folder.id || (!item.folderId && folder.id === 'read_later')
                            ? 'text-blue-600 dark:text-blue-400 font-bold bg-blue-50/50 dark:bg-blue-900/20'
                            : 'text-slate-600 dark:text-slate-300 font-medium'
                          }`}
                      >
                        <i className={`fas ${folder.icon} w-6 ${item.folderId === folder.id || (!item.folderId && folder.id === 'read_later')
                            ? 'text-blue-500 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                          }`}></i>
                        {folder.name}
                        {(item.folderId === folder.id || (!item.folderId && folder.id === 'read_later')) &&
                          <i className="fas fa-check ml-auto text-blue-600 dark:text-blue-400"></i>
                        }
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <button
            onClick={handleShare}
            className="flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all"
          >
            <i className="fas fa-share-nodes"></i>
            <span className="hidden sm:inline">Paylaş</span>
          </button>
        </div>
      </div>
    </div>
  );
};
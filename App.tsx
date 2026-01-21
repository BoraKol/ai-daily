
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateDailyReport, generateMoreNews } from './services/geminiService';
import { AppState, NewsletterReport, NewsItem, Folder } from './types';
import { LoadingScreen } from './components/LoadingScreen';
import { NewsCard } from './components/NewsCard';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const dummyTrendData = [
  { name: 'Pzt', score: 65 },
  { name: 'Sal', score: 58 },
  { name: 'Çar', score: 82 },
  { name: 'Per', score: 71 },
  { name: 'Cum', score: 89 },
  { name: 'Cmt', score: 94 },
  { name: 'Paz', score: 98 },
];

const DEFAULT_FOLDERS: Folder[] = [
  { id: 'all', name: 'Tüm Kaydedilenler', icon: 'fa-layer-group', isSystem: true, isPinned: false },
  { id: 'read_later', name: 'Daha Sonra Oku', icon: 'fa-clock', isSystem: true, isPinned: false },
  { id: 'read', name: 'Okundu', icon: 'fa-check-circle', isSystem: true, isPinned: false },
  { id: 'favorites', name: 'Favoriler', icon: 'fa-star', isSystem: true, isPinned: false },
];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    // Lazy initialization for Saved News and Folders
    const saved = localStorage.getItem('aiDailySavedNews');
    const savedFolders = localStorage.getItem('aiDailyFolders');

    return {
      currentReport: null,
      loading: true,
      error: null,
      history: [],
      savedNews: saved ? JSON.parse(saved) : [],
      folders: savedFolders ? JSON.parse(savedFolders) : DEFAULT_FOLDERS,
      activeFolderId: 'all',
      currentView: 'home'
    };
  });

  const [searchTopic, setSearchTopic] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Dark Mode State
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('aiDailyTheme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Infinite Scroll State
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // New Folder Input State
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Recharts hydration fix
  const [isMounted, setIsMounted] = useState(false);

  // Save to LocalStorage whenever savedNews or folders changes
  useEffect(() => {
    localStorage.setItem('aiDailySavedNews', JSON.stringify(state.savedNews));
  }, [state.savedNews]);

  useEffect(() => {
    localStorage.setItem('aiDailyFolders', JSON.stringify(state.folders));
  }, [state.folders]);

  // Dark Mode Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('aiDailyTheme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('aiDailyTheme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Reset category filter when report changes
  useEffect(() => {
    setSelectedCategory('All');
  }, [state.currentReport]);

  const fetchReport = useCallback(async (topic?: string) => {
    setState(prev => ({ ...prev, loading: true, error: null, currentView: 'home' }));
    setHasMore(true); // Reset infinite scroll
    try {
      const report = await generateDailyReport(topic);
      setState(prev => ({
        ...prev,
        currentReport: report,
        loading: false,
        history: topic ? prev.history : [report, ...prev.history].slice(0, 5)
      }));
    } catch (err: any) {
      setState(prev => ({ ...prev, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Infinite Scroll Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !loadingMore && hasMore && state.currentReport && state.currentView === 'home' && selectedCategory === 'All') {
          handleLoadMore();
        }
      },
      { threshold: 1.0 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [loadingMore, hasMore, state.currentReport, state.currentView, selectedCategory]);

  const handleLoadMore = async () => {
    if (!state.currentReport) return;
    setLoadingMore(true);

    const existingTitles = state.currentReport.items.map(i => i.title);
    const newItems = await generateMoreNews(existingTitles, searchTopic || undefined);

    if (newItems.length > 0) {
      setState(prev => ({
        ...prev,
        currentReport: prev.currentReport ? {
          ...prev.currentReport,
          items: [...prev.currentReport.items, ...newItems]
        } : null
      }));
    } else {
      setHasMore(false);
    }

    setLoadingMore(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTopic.trim()) {
      fetchReport(searchTopic);
    }
  };

  const handleShare = async () => {
    if (!state.currentReport) return;

    // Validate URL: navigator.share throws if url is invalid (e.g. about:srcdoc in previews)
    const currentUrl = window.location.href.startsWith('http') ? window.location.href : undefined;

    const shareData = {
      title: `AI Daily: ${state.currentReport.headline}`,
      text: `${state.currentReport.headline}\n\n${state.currentReport.summary}`,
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

  const handleToggleBookmark = (item: NewsItem) => {
    setState(prev => {
      const isBookmarked = prev.savedNews.some(saved => saved.id === item.id);
      let newSavedNews;

      if (isBookmarked) {
        newSavedNews = prev.savedNews.filter(saved => saved.id !== item.id);
      } else {
        // Default to 'read_later' folder when saving
        newSavedNews = [{ ...item, folderId: 'read_later' }, ...prev.savedNews];
      }

      return {
        ...prev,
        savedNews: newSavedNews
      };
    });
  };

  const handleMoveToFolder = (itemId: string, folderId: string) => {
    setState(prev => ({
      ...prev,
      savedNews: prev.savedNews.map(item =>
        item.id === itemId ? { ...item, folderId } : item
      )
    }));
  };

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      const newFolder: Folder = {
        id: `folder_${Date.now()}`,
        name: newFolderName.trim(),
        icon: 'fa-folder',
        isSystem: false,
        isPinned: false
      };
      setState(prev => ({
        ...prev,
        folders: [...prev.folders, newFolder],
        activeFolderId: newFolder.id
      }));
      setNewFolderName('');
      setIsCreatingFolder(false);
    }
  };

  const handleDeleteFolder = (folderId: string) => {
    setState(prev => {
      // Move items from deleted folder to 'read_later'
      const updatedNews = prev.savedNews.map(item =>
        item.folderId === folderId ? { ...item, folderId: 'read_later' } : item
      );

      return {
        ...prev,
        savedNews: updatedNews,
        folders: prev.folders.filter(f => f.id !== folderId),
        activeFolderId: 'all'
      };
    });
  };

  const handleTogglePin = (folderId: string) => {
    setState(prev => ({
      ...prev,
      folders: prev.folders.map(f =>
        f.id === folderId ? { ...f, isPinned: !f.isPinned } : f
      )
    }));
  };

  const isBookmarked = (id: string) => {
    return state.savedNews.some(item => item.id === id);
  };



  // Scroll to trends functionality
  const handleTrendsClick = () => {
    if (state.currentView !== 'home') {
      setState(prev => ({ ...prev, currentView: 'home' }));
      // Give a small delay for render to complete
      setTimeout(() => {
        const trendsElement = document.getElementById('trends-section');
        if (trendsElement) {
          trendsElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    } else {
      const trendsElement = document.getElementById('trends-section');
      if (trendsElement) {
        trendsElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  // Derive categories and filtered items
  const categories = state.currentReport
    ? ['All', ...Array.from(new Set(state.currentReport.items.map(i => i.category)))]
    : [];

  const visibleItems = state.currentReport?.items.filter(item =>
    selectedCategory === 'All' || item.category === selectedCategory
  ) || [];

  // Saved Items Filter Logic
  const filteredSavedItems = state.savedNews.filter(item => {
    if (state.activeFolderId === 'all') return true;
    // Handle legacy items without folderId by treating undefined as 'read_later' if that's active
    const itemFolder = item.folderId || 'read_later';
    return itemFolder === state.activeFolderId;
  });

  // Sorting folders logic
  const sortedFolders = [...state.folders].sort((a, b) => {
    // 1. 'all' folder always first
    if (a.id === 'all') return -1;
    if (b.id === 'all') return 1;

    // 2. Pinned folders
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;

    // 3. Keep existing order for the rest
    return 0;
  });

  const activeFolder = state.folders.find(f => f.id === state.activeFolderId);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors duration-300">

      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div
            className="flex items-center space-x-2 cursor-pointer group"
            onClick={() => setState(prev => ({ ...prev, currentView: 'home' }))}
          >
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
              <i className="fas fa-robot text-xl"></i>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">AI<span className="text-blue-600 dark:text-blue-400">Daily</span></h1>
              <p className="text-[10px] uppercase tracking-widest text-gray-500 dark:text-gray-400 font-semibold">Gelecek Bugün</p>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-6 text-sm font-medium text-gray-600 dark:text-gray-400">
            <button
              onClick={() => {
                if (state.currentView === 'home') {
                  setSearchTopic('');
                  fetchReport();
                } else {
                  setState(prev => ({ ...prev, currentView: 'home' }));
                }
              }}
              className={`transition-colors ${state.currentView === 'home' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'hover:text-blue-600 dark:hover:text-blue-400'}`}
            >
              Bugün
            </button>

            <button
              onClick={() => setState(prev => ({ ...prev, currentView: 'saved' }))}
              className={`transition-colors flex items-center ${state.currentView === 'saved' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'hover:text-blue-600 dark:hover:text-blue-400'}`}
            >
              Kaydedilenler
              {state.savedNews.length > 0 && (
                <span className="ml-2 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {state.savedNews.length}
                </span>
              )}
            </button>

            <button
              onClick={handleTrendsClick}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Trendler
            </button>

            <button
              onClick={handleShare}
              disabled={!state.currentReport && state.currentView !== 'saved'}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="fas fa-share-nodes mr-2"></i>
              Paylaş
            </button>

            <div className="h-4 w-px bg-gray-300 dark:bg-gray-700"></div>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-yellow-400 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
              title={darkMode ? "Aydınlık Mod" : "Karanlık Mod"}
            >
              <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'}`}></i>
            </button>
          </div>

          <form onSubmit={handleSearch} className="relative max-w-xs w-full hidden sm:block">
            <input
              type="text"
              placeholder="Konu ara..."
              className="w-full bg-gray-100 dark:bg-slate-800 border-transparent text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-700 focus:ring-2 focus:ring-blue-500 rounded-full py-2 pl-10 pr-4 text-sm transition-all"
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
            />
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
          </form>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {state.currentView === 'saved' ? (
              // Saved View with Folders
              <div className="flex flex-col md:flex-row gap-6">
                {/* Folders Sidebar (Desktop) / Topbar (Mobile) */}
                <div className="md:w-1/3 space-y-4">
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-slate-700 transition-colors">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 px-2">Kütüphanem</h3>
                    <div className="space-y-1">
                      {sortedFolders.map(folder => (
                        <div key={folder.id} className="group flex items-center gap-1 pr-1 hover:bg-gray-50 dark:hover:bg-slate-750 rounded-xl transition-colors">
                          <button
                            onClick={() => setState(prev => ({ ...prev, activeFolderId: folder.id }))}
                            className={`flex-1 flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${state.activeFolderId === folder.id
                              ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold'
                              : 'text-gray-600 dark:text-gray-400'
                              }`}
                          >
                            <div className="flex items-center min-w-0">
                              <div className="relative">
                                <i className={`fas ${folder.icon} w-5 text-center mr-2 flex-shrink-0 ${state.activeFolderId === folder.id ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}></i>
                                {folder.isPinned && (
                                  <div className="absolute -top-1 -right-0.5 bg-white dark:bg-slate-800 rounded-full p-[1px]">
                                    <i className="fas fa-thumbtack text-[8px] text-blue-600 dark:text-blue-400 rotate-45"></i>
                                  </div>
                                )}
                              </div>
                              <span className="truncate">{folder.name}</span>
                            </div>
                            <span className={`ml-2 text-xs flex-shrink-0 ${state.activeFolderId === folder.id ? 'bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'} px-2 py-0.5 rounded-full`}>
                              {folder.id === 'all'
                                ? state.savedNews.length
                                : state.savedNews.filter(i => (i.folderId || 'read_later') === folder.id).length
                              }
                            </span>
                          </button>

                          {/* Action Buttons Container */}
                          <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            {/* Pin Button - Don't allow pinning 'All' */}
                            {folder.id !== 'all' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleTogglePin(folder.id);
                                }}
                                className={`p-2 rounded-lg transition-colors ${folder.isPinned ? 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20' : 'text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'}`}
                                title={folder.isPinned ? "Sabitlemeyi Kaldır" : "Sabitle"}
                              >
                                <i className={`fas fa-thumbtack text-xs ${folder.isPinned ? '-rotate-45' : ''}`}></i>
                              </button>
                            )}

                            {/* Delete Button - Only for non-system folders */}
                            {!folder.isSystem && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(`${folder.name} klasörünü silmek istediğinize emin misiniz? İçindeki haberler "Daha Sonra Oku" klasörüne taşınacaktır.`)) {
                                    handleDeleteFolder(folder.id);
                                  }
                                }}
                                className="p-2 text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                title="Klasörü Sil"
                              >
                                <i className="fas fa-trash-alt text-xs"></i>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
                      {isCreatingFolder ? (
                        <div className="flex flex-col gap-2 animate-fade-in">
                          <input
                            type="text"
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="Klasör adı..."
                            autoFocus
                            className="w-full text-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-slate-900 dark:text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none"
                            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={handleCreateFolder}
                              className="flex-1 bg-blue-600 text-white text-xs font-bold py-1.5 rounded-lg hover:bg-blue-700"
                            >
                              Ekle
                            </button>
                            <button
                              onClick={() => setIsCreatingFolder(false)}
                              className="flex-1 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-xs font-bold py-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600"
                            >
                              İptal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setIsCreatingFolder(true)}
                          className="w-full flex items-center justify-center space-x-2 py-2 border border-dashed border-gray-300 dark:border-slate-600 rounded-xl text-sm font-medium text-gray-500 dark:text-gray-400 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          <i className="fas fa-plus"></i>
                          <span>Klasör Ekle</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* News List */}
                <div className="md:w-2/3 space-y-6">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-slate-700">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      {activeFolder?.name}
                    </h2>
                    {state.activeFolderId !== 'all' && (
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {filteredSavedItems.length} İçerik
                      </span>
                    )}
                  </div>

                  {filteredSavedItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 px-4 bg-white dark:bg-slate-800 rounded-3xl border-2 border-dashed border-slate-100 dark:border-slate-700 text-center animate-fade-in transition-colors">
                      {/* Icon Circle */}
                      <div className="w-24 h-24 bg-blue-50 dark:bg-slate-700 rounded-full flex items-center justify-center mb-6 shadow-sm relative group">
                        <i className={`fas ${activeFolder?.icon} text-4xl text-blue-300 dark:text-blue-400 group-hover:scale-110 transition-transform duration-300`}></i>
                        {/* Decorative element */}
                        <div className="absolute -bottom-2 -right-2 bg-white dark:bg-slate-800 p-2 rounded-full shadow-sm border border-slate-50 dark:border-slate-600">
                          <i className="fas fa-plus text-blue-500 text-sm"></i>
                        </div>
                      </div>

                      {/* Headlines */}
                      <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                        {activeFolder?.name} Klasörü Boş
                      </h3>

                      <p className="text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed text-sm mb-8">
                        {state.activeFolderId === 'all'
                          ? "Henüz kütüphanenize hiç haber eklemediniz. İlginizi çeken haberleri kaydederek burada toplayabilirsiniz."
                          : `Haberleri okurken kaydet ikonuna tıklayıp "${activeFolder?.name}" klasörünü seçerek buraya ekleyebilirsiniz.`
                        }
                      </p>

                      {/* CTA Button */}
                      <button
                        onClick={() => setState(prev => ({ ...prev, currentView: 'home' }))}
                        className="px-6 py-2.5 bg-slate-900 dark:bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-600 dark:hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200 dark:hover:shadow-blue-900/50 transition-all flex items-center"
                      >
                        <i className="fas fa-arrow-left mr-2"></i>
                        Haberlere Dön
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {filteredSavedItems.map((item) => (
                        <NewsCard
                          key={item.id}
                          item={item}
                          isBookmarked={true}
                          onToggleBookmark={() => handleToggleBookmark(item)}
                          folders={state.folders}
                          onMoveToFolder={handleMoveToFolder}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // Home / Report View
              <>
                {state.loading ? (
                  <LoadingScreen />
                ) : state.error ? (
                  <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl border border-red-100 dark:border-red-800 text-center">
                    <i className="fas fa-exclamation-triangle text-4xl text-red-500 mb-4"></i>
                    <h3 className="text-lg font-bold text-red-900 dark:text-red-200">{state.error}</h3>
                    <button
                      onClick={() => fetchReport()}
                      className="mt-4 px-6 py-2 bg-red-600 text-white rounded-full text-sm font-medium hover:bg-red-700 transition-colors"
                    >
                      Tekrar Dene
                    </button>
                  </div>
                ) : state.currentReport ? (
                  <>
                    <section className="space-y-4">
                      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                          <h2 className="text-3xl font-black text-gray-900 dark:text-white leading-tight">
                            {state.currentReport.headline}
                          </h2>
                          <p className="text-gray-500 dark:text-gray-400 font-medium mt-1">
                            <i className="far fa-calendar-alt mr-2"></i>
                            {state.currentReport.date}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <button className="p-2 w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm text-gray-600 dark:text-gray-300">
                            <i className="fas fa-share-alt"></i>
                          </button>
                          <button className="p-2 w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm text-red-500">
                            <i className="far fa-heart"></i>
                          </button>
                        </div>
                      </div>

                      <div className="bg-blue-600 dark:bg-blue-700 rounded-3xl p-8 text-white shadow-xl shadow-blue-200 dark:shadow-none relative overflow-hidden transition-colors">
                        <div className="relative z-10">
                          <h3 className="text-lg font-bold mb-3 flex items-center">
                            <i className="fas fa-sparkles mr-2 text-yellow-300"></i>
                            Günün Özeti
                          </h3>
                          <p className="text-blue-50 text-lg leading-relaxed font-light">
                            {state.currentReport.summary}
                          </p>
                        </div>
                        <div className="absolute -right-10 -bottom-10 opacity-10 scale-150 rotate-12 pointer-events-none">
                          <i className="fas fa-brain text-[120px]"></i>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h3 className="text-xl font-bold flex items-center text-gray-900 dark:text-white">
                          <span className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300 rounded-lg flex items-center justify-center mr-3">
                            <i className="fas fa-list-ul text-sm"></i>
                          </span>
                          Öne Çıkan Başlıklar
                        </h3>

                        {categories.length > 1 && (
                          <div className="flex overflow-x-auto pb-2 sm:pb-0 space-x-2 no-scrollbar">
                            {categories.map(cat => (
                              <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${selectedCategory === cat
                                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200 dark:shadow-none'
                                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'
                                  }`}
                              >
                                {cat === 'All' ? 'Tümü' : cat}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-6">
                        {visibleItems.length > 0 ? (
                          <>
                            {visibleItems.map((item) => (
                              <NewsCard
                                key={item.id}
                                item={item}
                                isBookmarked={isBookmarked(item.id)}
                                onToggleBookmark={() => handleToggleBookmark(item)}
                                folders={state.folders}
                                onMoveToFolder={handleMoveToFolder}
                              />
                            ))}

                            {/* Infinite Scroll Loader / Sentinel */}
                            {selectedCategory === 'All' && (
                              <div ref={loadMoreRef} className="py-8 flex flex-col items-center justify-center">
                                {loadingMore && (
                                  <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin mb-2"></div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Daha fazla haber yükleniyor...</span>
                                  </div>
                                )}
                                {!hasMore && visibleItems.length > 0 && (
                                  <div className="text-center text-gray-400 dark:text-gray-500 text-sm">
                                    <i className="fas fa-check-circle mr-2"></i>
                                    Tüm haberler görüntülendi.
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-center py-8 bg-gray-50 dark:bg-slate-800 rounded-2xl">
                            <p className="text-gray-500 dark:text-gray-400">Bu kategoride haber bulunamadı.</p>
                          </div>
                        )}
                      </div>
                    </section>

                    {state.currentReport.sources.length > 0 && (
                      <section className="bg-slate-900 dark:bg-black rounded-3xl p-8 text-white">
                        <h3 className="text-xl font-bold mb-6 flex items-center">
                          <i className="fas fa-link mr-3 text-blue-400"></i>
                          Doğrulanan Kaynaklar
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {state.currentReport.sources.map((source, idx) => (
                            <a
                              key={idx}
                              href={source.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group"
                            >
                              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center mr-3 text-blue-400">
                                <i className="fas fa-globe"></i>
                              </div>
                              <div className="overflow-hidden">
                                <p className="text-sm font-medium truncate group-hover:text-blue-400 transition-colors">{source.title}</p>
                                <p className="text-[10px] text-gray-500 truncate">{source.uri}</p>
                              </div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                ) : null}
              </>
            )}
          </div>

          {/* Sidebar Area */}
          {state.currentView !== 'saved' && (
            <div className="space-y-8">
              {/* Trends Section */}
              <div id="trends-section" className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700 transition-colors">
                <h3 className="text-lg font-bold mb-6 flex items-center text-slate-900 dark:text-white">
                  <i className="fas fa-chart-area mr-2 text-blue-600 dark:text-blue-400"></i>
                  AI İlgi Trendi
                </h3>
                <div className="h-48 w-full">
                  {isMounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dummyTrendData}>
                        <defs>
                          <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? "#334155" : "#f1f5f9"} />
                        <XAxis dataKey="name" hide />
                        <YAxis hide domain={[0, 100]} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '12px',
                            border: 'none',
                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                            backgroundColor: darkMode ? '#1e293b' : '#fff',
                            color: darkMode ? '#fff' : '#000'
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          stroke="#2563eb"
                          strokeWidth={3}
                          fillOpacity={1}
                          fill="url(#colorScore)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
                  Son 7 gün içinde yapay zeka konularındaki küresel arama trafiği artış oranı.
                </p>
              </div>

              {/* Hakkımızda / About Box */}
              <div className="bg-gradient-to-br from-purple-600 to-indigo-700 dark:from-purple-800 dark:to-indigo-900 rounded-3xl p-8 text-white shadow-xl shadow-purple-100 dark:shadow-none relative overflow-hidden group">
                <div className="relative z-0">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6">
                    <i className="fas fa-newspaper text-xl"></i>
                  </div>
                  <h3 className="text-xl font-bold mb-2">AI Daily Nedir?</h3>
                  <p className="text-purple-100 text-sm leading-relaxed">
                    Yapay zeka dünyasındaki en güncel haberleri, gelişmeleri ve trendleri sizin için derliyoruz. Gemini 3 ve Search Grounding teknolojisiyle güçlendirilmiş AI Daily, her gün en önemli AI haberlerini doğrulanmış kaynaklarla sunuyor.
                  </p>
                </div>
              </div>

              {/* Popular Topics */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700 transition-colors">
                <h3 className="text-lg font-bold mb-5 flex items-center text-slate-800 dark:text-white">
                  <span className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/30 text-orange-500 flex items-center justify-center mr-3">
                    <i className="fas fa-fire-alt text-sm"></i>
                  </span>
                  Popüler Konular
                </h3>
                <div className="flex flex-wrap gap-3">
                  {['LLM', 'NVIDIA', 'Sora', 'GPT-5', 'Grok', 'AGI', 'Tesla Bot', 'OpenAI'].map(topic => (
                    <button
                      key={topic}
                      onClick={() => {
                        setSearchTopic('');
                        fetchReport(topic);
                      }}
                      className="group relative px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-white dark:hover:bg-slate-600 hover:border-blue-200 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 hover:shadow-[0_4px_12px_rgba(37,99,235,0.1)] transition-all duration-300"
                    >
                      <span className="opacity-50 group-hover:opacity-100 mr-1 transition-opacity">#</span>
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer mini */}
              <div className="text-center px-4 pb-6">
                <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                  &copy; 2026 AI Daily. Gemini 3 & Search Grounding ile güçlendirilmiştir.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;

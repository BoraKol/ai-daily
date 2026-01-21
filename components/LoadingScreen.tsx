
import React from 'react';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 border-4 border-blue-100 dark:border-blue-900/30 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-blue-600 dark:border-blue-500 rounded-full border-t-transparent animate-spin"></div>
        <i className="fas fa-microchip absolute inset-0 flex items-center justify-center text-blue-600 dark:text-blue-500 text-2xl"></i>
      </div>
      <div className="text-center">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Günün AI Raporu Hazırlanıyor</h3>
        <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-md">
          Google üzerinden en son haberler taranıyor, analiz ediliyor ve sizin için özetleniyor...
        </p>
      </div>
    </div>
  );
};

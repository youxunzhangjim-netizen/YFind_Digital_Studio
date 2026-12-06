import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMsg: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMsg: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('YFind Studio ErrorBoundary:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen bg-[#F7F6F1] text-[#121821] flex items-center justify-center p-6">
        <div className="max-w-lg w-full border border-[#D8D4C9] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#B45309]">
            <AlertTriangle className="w-5 h-5" />
            <h1 className="font-studio-serif text-lg font-bold">頁面載入異常 · Page Recovery</h1>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            系統偵測到暫時性瀏覽器狀態錯誤，您的資料未受影響。請點擊下方按鈕重新整理。
          </p>
          <p className="font-mono-spec text-[11px] bg-[#EFECE4] px-3 py-2 text-[#121821] break-words">
            {this.state.errorMsg}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#173B45] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重新載入頁面 · Reload
          </button>
        </div>
      </div>
    );
  }
}

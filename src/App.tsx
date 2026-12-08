import { useCallback, useEffect, useState } from 'react';
import { HomePage } from './components/HomePage';
import { EditorWorkspace } from './components/EditorWorkspace';
import { VideoEditorWorkspace } from './components/VideoEditorWorkspace';

type StudioView = 'home' | 'editor' | 'video';

function detectInitialView(): StudioView {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'video') return 'video';
  const rootEl = document.getElementById('root');
  if (rootEl?.dataset.initialView === 'editor') return 'editor';
  if (window.location.pathname.toLowerCase().includes('editor')) return 'editor';
  if (params.get('view') === 'editor') return 'editor';
  return 'home';
}

function detectInitialTab(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const params = new URLSearchParams(window.location.search);
  return params.get('tab') || undefined;
}

export default function App() {
  const [view, setView] = useState<StudioView>(detectInitialView);
  const [initialTab, setInitialTab] = useState<string | undefined>(detectInitialTab);

  useEffect(() => {
    const onPopState = () => {
      setView(detectInitialView());
      setInitialTab(detectInitialTab());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenEditor = useCallback((tab?: string) => {
    setInitialTab(tab);
    setView('editor');
    try {
      const url = tab ? `/editor.html?tab=${encodeURIComponent(tab)}` : '/editor.html';
      window.history.pushState({ view: 'editor', tab }, '', url);
    } catch {
      // Ignore history errors inside sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenVideoEditor = useCallback(() => {
    setView('video');
    try {
      window.history.pushState({ view: 'video' }, '', '/?view=video');
    } catch {
      // Ignore history errors inside sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateHome = useCallback(() => {
    setView('home');
    try {
      window.history.pushState({ view: 'home' }, '', '/');
    } catch {
      // Ignore history errors inside sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (view === 'editor') {
    return (
      <div className="portal-enter">
        <EditorWorkspace initialTab={initialTab} onNavigateHome={handleNavigateHome} />
      </div>
    );
  }

  if (view === 'video') {
    return (
      <div className="portal-enter">
        <VideoEditorWorkspace
          onNavigateHome={handleNavigateHome}
          onSwitchToPhoto={() => handleOpenEditor()}
        />
      </div>
    );
  }

  return (
    <div className="portal-enter">
      <HomePage onOpenEditor={handleOpenEditor} onOpenVideoEditor={handleOpenVideoEditor} />
    </div>
  );
}

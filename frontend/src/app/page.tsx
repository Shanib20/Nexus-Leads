"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  getKeywords, 
  createKeyword, 
  deleteKeyword, 
  triggerScrapeJob, 
  getScheduledTime, 
  updateScheduledTime, 
  getScrapeHistory, 
  stopScrapeJob, 
  toggleSchedulePause,
  getServerTime
} from '../utils/api';

type Keyword = {
  id: string;
  term: string;
  location: string;
  timeFilter: string;
  sortBy: string;
  limit: number;
  directUrl: string;
  isActive: boolean;
};

type ScrapeJob = {
  id: string;
  keywordId: string;
  status: string;
  term: string;
  startedAt: string;
  itemCount: number;
};

type Alert = {
  message: string;
  type: 'success' | 'error' | 'info';
} | null;

export default function Home() {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [runningJobs, setRunningJobs] = useState<ScrapeJob[]>([]);
  const [history, setHistory] = useState<ScrapeJob[]>([]);
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [isPaused, setIsPaused] = useState(false);
  const [alert, setAlert] = useState<Alert>(null);
  const [term, setTerm] = useState('');
  const [location, setLocation] = useState('');
  const [timeFilter, setTimeFilter] = useState('past-24h');
  const [sortBy, setSortBy] = useState('top-match');
  const [limit, setLimit] = useState<number>(10);
  const [directUrl, setDirectUrl] = useState('');
  const [searchMode, setSearchMode] = useState<'keyword' | 'url'>('keyword');
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [serverTime, setServerTime] = useState<string>('');
  const [timeOffset, setTimeOffset] = useState<number>(0);
  const [configToDelete, setConfigToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchKeywords();
    fetchScheduledStatus();
    fetchRunningJobs();
    fetchHistory();
    fetchTimeSync();
    
    // Server time ticker based on synced offset
    const timeInterval = setInterval(() => {
      const now = new Date();
      const synced = new Date(now.getTime() + timeOffset);
      setServerTime(synced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    }, 1000);

    const dataInterval = setInterval(() => {
      fetchRunningJobs();
      fetchHistory();
      fetchTimeSync(); // Re-sync periodically
    }, 10000);
    
    return () => {
      clearInterval(timeInterval);
      clearInterval(dataInterval);
    };
  }, [timeOffset]);

  const showAlert = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const fetchKeywords = async () => {
    try {
      const data = await getKeywords();
      setKeywords(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRunningJobs = async () => {
    try {
      const data = await getScrapeHistory();
      if (Array.isArray(data)) {
        setRunningJobs(data.filter(j => j.status === 'RUNNING'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await getScrapeHistory();
      if (Array.isArray(data)) {
        setHistory(data.slice(0, 5));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTimeSync = async () => {
    try {
      const start = Date.now();
      const data = await getServerTime();
      const end = Date.now();
      const latency = (end - start) / 2;
      const remoteTime = new Date(data.time).getTime();
      const offset = (remoteTime + latency) - end;
      setTimeOffset(offset);
    } catch (e) {
      console.error('Time sync failed:', e);
    }
  };

  const fetchScheduledStatus = async () => {
    try {
      const data = await getScheduledTime();
      if (data.time) setScheduledTime(data.time);
      if (data.isPaused !== undefined) setIsPaused(data.isPaused);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term && !directUrl) {
      showAlert('Please provide either a Keyword or a Direct URL', 'error');
      return;
    }
    setLoading(true);
    try {
      await createKeyword({ term, location, timeFilter, sortBy, limit, directUrl, isActive: true });
      setTerm('');
      setLocation('');
      setDirectUrl('');
      await fetchKeywords();
      showAlert('Configuration added successfully');
    } catch (e: any) {
      showAlert(e.message || 'Failed to add config', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerScrape = async () => {
    showAlert('Scraping job started!', 'info');
    await triggerScrapeJob();
    fetchRunningJobs();
  };

  const handleUpdateSchedule = async () => {
    try {
      const res = await updateScheduledTime(scheduledTime);
      showAlert(res.message || 'Schedule updated');
    } catch (e) {
      showAlert('Failed to update schedule', 'error');
    }
  };

  const handleTogglePause = async () => {
    const nextState = !isPaused;
    try {
      const res = await toggleSchedulePause(nextState);
      setIsPaused(res.isPaused);
      showAlert(res.message, 'info');
    } catch (e: any) {
      showAlert(e.message || 'Failed to toggle schedule', 'error');
    }
  };

  const confirmDeleteConfig = async () => {
    if (!configToDelete) return;
    try {
      await deleteKeyword(configToDelete);
      setConfigToDelete(null);
      await fetchKeywords();
      showAlert('Configuration removed');
    } catch (e: any) {
      showAlert(e.message || 'Failed to delete configuration', 'error');
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-8 py-24 relative">
      {/* Alert Notification */}
      {alert && (
        <div className={`fixed top-20 right-8 z-[100] p-4 rounded-md shadow-lg border ${
          alert.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
          alert.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
          'bg-blue-50 border-blue-200 text-blue-800'
        }`}>
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-sm">
              {alert.type === 'success' ? 'check_circle' : alert.type === 'error' ? 'error' : 'info'}
            </span>
            <span className="text-xs font-semibold">{alert.message}</span>
            <button onClick={() => setAlert(null)} className="ml-2 hover:opacity-70">
              <span className="material-symbols-outlined text-xs">close</span>
            </button>
          </div>
        </div>
      )}

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm px-6" onClick={() => setShowInfo(false)}>
          <div className="bg-white dark:bg-[#0a0a0a] border border-border-light dark:border-border-muted max-w-lg w-full p-10 rounded-lg shadow-2xl transition-all scale-100" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-8">
              <h3 className="text-xl font-bold dark:text-white uppercase tracking-wider">How it works</h3>
              <button onClick={() => setShowInfo(false)} className="text-neutral-400 hover:text-white">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-6 text-sm text-neutral-500 leading-relaxed">
              <p>
                <strong className="text-primary uppercase tracking-tighter block mb-1">Step 1: Define Parameters</strong>
                Input your target keywords or direct LinkedIn search URLs in the discovery panel.
              </p>
              <p>
                <strong className="text-primary uppercase tracking-tighter block mb-1">Step 2: Automated Extraction</strong>
                Our engine extracts the latest posts and author data based on your criteria, either manually or via your set schedule.
              </p>
              <p>
                <strong className="text-primary uppercase tracking-tighter block mb-1">Step 3: AI Analysis</strong>
                The system utilizes **our advanced AI** to score leads based on profile quality and post context, ensuring you only spend time on high-value prospects.
              </p>
              <p>
                <strong className="text-primary uppercase tracking-tighter block mb-1">Step 4: Integration</strong>
                Review results in the dashboard and export them to CSV for your CRM or outreach workflows.
              </p>
            </div>
            <button 
              onClick={() => setShowInfo(false)}
              className="mt-10 w-full py-4 bg-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded hover:brightness-110 transition-all"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Delete Configuration Modal */}
      {configToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm px-6" onClick={() => setConfigToDelete(null)}>
          <div className="bg-white dark:bg-[#0a0a0a] border border-border-light dark:border-border-muted max-w-sm w-full p-8 rounded-lg shadow-2xl transition-all scale-100" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="size-12 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-red-500">delete_forever</span>
              </div>
              <h3 className="text-lg font-bold dark:text-white uppercase tracking-wider mb-2">Remove Configuration?</h3>
              <p className="text-xs text-neutral-500 mb-8 leading-relaxed">
                This will permanently delete this discovery segment. You'll need to re-configure it to track these leads again.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setConfigToDelete(null)}
                  className="py-3 border border-border-light dark:border-border-muted text-[10px] font-bold uppercase tracking-widest dark:text-neutral-400 hover:dark:bg-white/5 rounded transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDeleteConfig}
                  className="py-3 bg-red-500 text-white text-[10px] font-bold uppercase tracking-widest rounded hover:bg-red-600 transition-all"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <div className="mb-24 flex flex-col sm:flex-row items-start justify-between gap-8">
        <div className="flex-1">
          <div className="flex items-center gap-4 mb-4">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tighter dark:text-white uppercase">Nexus Leads</h1>
            <button 
              onClick={() => setShowInfo(true)}
              className="size-6 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-neutral-400 hover:text-primary hover:border-primary transition-all group"
            >
              <span className="material-symbols-outlined text-[14px]">info</span>
            </button>
          </div>
          <p className="text-sm text-neutral-500 max-w-xl leading-relaxed">
            Scalable lead generation through intelligent outreach. Define your parameters and let our discovery engine handle the rest.
          </p>
        </div>
        <div className="text-left sm:text-right w-full sm:w-auto pt-4 sm:pt-0 border-t sm:border-t-0 border-border-light dark:border-border-muted">
            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">Server Time</p>
            <p className="text-xl font-mono font-medium dark:text-white">{serverTime}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-24">
        {/* Left Column: Scheduling */}
        <div className="lg:col-span-4 flex flex-col gap-16">
          <section>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">Scheduling</h2>
              <span className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${isPaused ? 'text-amber-500' : 'text-emerald-500'}`}>
                <span className={`size-1 rounded-full ${isPaused ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`}></span>
                {isPaused ? 'Paused' : 'Active'}
              </span>
            </div>
            <div className="space-y-10">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">Daily Scrape Time</label>
                <div className="flex gap-4">
                  <input 
                    className="flex-1 bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-1 font-mono text-sm focus:ring-0 dark:text-white" 
                    type="time" 
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                  <button 
                    onClick={handleUpdateSchedule}
                    className="text-[10px] font-bold uppercase tracking-widest hover:text-primary transition-colors dark:text-neutral-400 dark:hover:text-white"
                  >
                    Update
                  </button>
                </div>
              </div>
              <div className="py-4 border-y border-border-light dark:border-border-muted flex items-center justify-between">
                <span className="text-xs text-neutral-500">Automation Status</span>
                <button 
                  onClick={handleTogglePause}
                  className="text-xs font-medium hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 decoration-neutral-300 dark:decoration-neutral-700"
                >
                  {isPaused ? 'Resume Schedule' : 'Pause Schedule'}
                </button>
              </div>
              <button 
                onClick={handleTriggerScrape}
                disabled={loading || runningJobs.length > 0}
                className="w-full py-4 bg-neutral-900 dark:bg-white text-white dark:text-black text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {runningJobs.length > 0 ? 'Discovery in Progress...' : 'Start Lead Discovery'}
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Configuration */}
        <div className="lg:col-span-8">
          <section>
            <div className="mb-8">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">Discovery Parameters</h2>
            </div>
            
            {/* Tabs */}
            <div className="flex gap-8 border-b border-border-light dark:border-border-muted mb-12">
              <button 
                onClick={() => setSearchMode('keyword')}
                className={`pb-4 text-xs font-bold transition-colors ${searchMode === 'keyword' ? 'border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white' : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
              >
                By Keyword
              </button>
              <button 
                onClick={() => setSearchMode('url')}
                className={`pb-4 text-xs font-bold transition-colors ${searchMode === 'url' ? 'border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white' : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
              >
                Direct URL
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                {searchMode === 'keyword' ? (
                  <>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">Target Keywords</label>
                      <input 
                        className="w-full bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-2 text-sm focus:ring-0 placeholder-neutral-300 dark:placeholder-neutral-800 dark:text-white outline-none" 
                        placeholder="e.g. Head of Engineering, Founder" 
                        type="text"
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">Location</label>
                      <input 
                        className="w-full bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-2 text-sm focus:ring-0 dark:text-white outline-none" 
                        placeholder="San Francisco, CA" 
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">Date Posted</label>
                      <select 
                        value={timeFilter}
                        onChange={(e) => setTimeFilter(e.target.value)}
                        className="w-full bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-2 text-sm focus:ring-0 appearance-none dark:text-white outline-none"
                      >
                        <option value="past-24h">Past 24 hours</option>
                        <option value="past-week">Past Week</option>
                        <option value="past-month">Past Month</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">LinkedIn Search / Post URL</label>
                    <input 
                      className="w-full bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-2 text-sm focus:ring-0 placeholder-neutral-300 dark:placeholder-neutral-800 dark:text-white outline-none" 
                      placeholder="https://www.linkedin.com/..." 
                      type="text"
                      value={directUrl}
                      onChange={(e) => setDirectUrl(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">Profile Limit</label>
                  <input 
                    className="w-full bg-transparent border-b border-border-light dark:border-border-muted focus:border-neutral-900 dark:focus:border-white border-x-0 border-t-0 px-0 py-2 font-mono text-sm focus:ring-0 dark:text-white outline-none" 
                    type="number" 
                    value={limit}
                    onChange={(e) => setLimit(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end mt-16 pt-8 border-t border-border-light dark:border-border-muted">
                <button 
                  type="submit"
                  disabled={loading}
                  className="px-12 py-4 bg-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] hover:brightness-110 transition-all disabled:opacity-50 rounded"
                >
                  {loading ? 'Adding...' : 'Save Configuration'}
                </button>
              </div>
            </form>

            {/* Saved Configurations List */}
            <div className="mt-24">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400 mb-8">Saved Configurations</h2>
              <div className="space-y-4">
                {keywords.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic">No configurations saved.</p>
                ) : (
                  keywords.map((kw) => (
                    <div key={kw.id} className="flex items-center justify-between p-4 bg-white/5 border border-border-light dark:border-border-muted rounded">
                      <div>
                        <p className="text-sm font-bold dark:text-white uppercase">{kw.term || 'Direct URL'}</p>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-tight">{kw.location || 'No Location'} • {kw.limit} Profiles • {kw.timeFilter}</p>
                      </div>
                      <button 
                        onClick={() => setConfigToDelete(kw.id)}
                        className="text-neutral-500 hover:text-red-500 transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Recent Results Preview */}
      <div className="mt-32">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400 mb-8">History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-light dark:border-border-muted">
                <th className="py-4 font-bold uppercase tracking-widest text-neutral-400">Keyword / Segment</th>
                <th className="py-4 font-bold uppercase tracking-widest text-neutral-400">Status</th>
                <th className="hidden sm:table-cell py-4 font-bold uppercase tracking-widest text-neutral-400 text-right">Items Found</th>
                <th className="hidden md:table-cell py-4 font-bold uppercase tracking-widest text-neutral-400 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light dark:divide-border-muted">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-neutral-500 italic">No discoveries recorded yet.</td>
                </tr>
              ) : (
                history.map(job => (
                  <tr key={job.id}>
                    <td className="py-6 font-medium dark:text-white uppercase tracking-tight text-[10px] sm:text-xs">{job.term}</td>
                    <td className="py-6 uppercase text-[10px] sm:text-xs">
                      <span className={`inline-flex items-center gap-1.5 ${job.status === 'RUNNING' ? 'text-primary' : job.status === 'COMPLETED' ? 'text-emerald-500' : 'text-neutral-500'}`}>
                        <span className={`size-1 rounded-full ${job.status === 'RUNNING' ? 'bg-primary animate-pulse' : job.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-neutral-300'}`}></span>
                        {job.status}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell py-6 text-right font-mono text-neutral-500 font-bold">{job.itemCount || 0}</td>
                    <td className="hidden md:table-cell py-6 text-right text-neutral-400 font-mono tracking-tighter">{new Date(job.startedAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <footer className="py-16 border-t border-border-light dark:border-border-muted mt-32 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-500">Nexus Leads Discovery Engine</p>
      </footer>
    </main>
  );
}

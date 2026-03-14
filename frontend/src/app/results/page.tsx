"use client";

import { useEffect, useState } from 'react';
import { 
    getScrapeHistory, 
    getResultsByJob, 
    downloadResults, 
    downloadJobResults, 
    deleteScrapeJob, 
    bulkAnalyzeJob, 
    analyzeLead 
} from '../../utils/api';

type ScrapeJob = {
    id: string;
    term: string;
    status: string;
    startedAt: string;
    finishedAt: string;
    itemCount: number;
};

type ScrapedPost = {
    id: string;
    term: string;
    description: string;
    postLink: string;
    datePosted: string;
    authorName: string;
    authorHeadline: string;
    numLikes: number;
    numComments: number;
    scrapedAt: string;
    qualityScore?: number;
    qualityReason?: string;
    isQualified?: boolean;
    image?: string;
};

export default function ResultsPage() {
    const [history, setHistory] = useState<ScrapeJob[]>([]);
    const [selectedJob, setSelectedJob] = useState<ScrapeJob | null>(null);
    const [results, setResults] = useState<ScrapedPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [jobToDelete, setJobToDelete] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState<string | null>(null);

    useEffect(() => {
        fetchHistory();
        const interval = setInterval(() => {
            if (!selectedJob) fetchHistory();
        }, 10000);
        return () => clearInterval(interval);
    }, [selectedJob]);

    const fetchHistory = async () => {
        try {
            const data = await getScrapeHistory();
            setHistory(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectJob = async (job: ScrapeJob) => {
        setLoading(true);
        setSelectedJob(job);
        try {
            const data = await getResultsByJob(job.id);
            setResults(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = () => {
        if (selectedJob) {
            downloadJobResults(selectedJob.id);
        } else {
            downloadResults();
        }
    };

    const confirmDelete = async () => {
        if (!jobToDelete) return;
        try {
            await deleteScrapeJob(jobToDelete);
            setJobToDelete(null);
            fetchHistory();
            if (selectedJob?.id === jobToDelete) setSelectedJob(null);
        } catch (e) {
            console.error(e);
        }
    };

    const handleBulkAnalyze = async () => {
        if (!selectedJob) return;
        setAnalyzing(selectedJob.id);
        try {
            await bulkAnalyzeJob(selectedJob.id);
            const data = await getResultsByJob(selectedJob.id);
            setResults(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error(e);
        } finally {
            setAnalyzing(null);
        }
    };

    const handleSingleAnalyze = async (id: string) => {
        setAnalyzing(id);
        try {
            await analyzeLead(id);
            if (selectedJob) {
                const data = await getResultsByJob(selectedJob.id);
                setResults(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setAnalyzing(null);
        }
    };

    // Derived stats for History view
    const totalItemsHistory = history.reduce((sum, job) => sum + (job.itemCount || 0), 0);
    const activeTasks = history.filter(j => j.status === 'RUNNING').length;

    // Derived stats for Detail view
    const avgQuality = results.length > 0 
        ? Math.round(results.reduce((sum, r) => sum + (r.qualityScore || 0), 0) / (results.filter(r => r.qualityScore !== undefined).length || 1)) 
        : 0;
    const qualifiedCount = results.filter(r => (r.qualityScore || 0) >= 70).length;

    if (!selectedJob) {
        return (
            <main className="max-w-7xl mx-auto w-full px-8 py-12">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-16">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight mb-2 dark:text-white uppercase">Discovery History</h1>
                        <p className="text-slate-500 dark:text-slate-500 text-sm">A complete log of your extraction tasks and results.</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={handleDownload}
                            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-sm font-medium transition-all shadow-sm"
                        >
                            <span className="material-symbols-outlined text-lg">download</span>
                            Export CSV
                        </button>
                    </div>
                </div>

                {/* Stats Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20 border-b border-slate-100 dark:border-white/[0.05] pb-12">
                    <div>
                        <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] mb-3">Total Leads Discovered</p>
                        <div className="flex items-baseline gap-3">
                            <span className="text-3xl font-mono font-medium dark:text-white">{totalItemsHistory.toLocaleString()}</span>
                            <span className="text-xs font-medium text-emerald-500">Global</span>
                        </div>
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] mb-3">Active Tasks</p>
                        <div className="flex items-baseline gap-3">
                            <span className="text-3xl font-mono font-medium dark:text-white">{activeTasks.toString().padStart(2, '0')}</span>
                            <span className="text-xs font-medium text-primary">Running</span>
                        </div>
                    </div>
                </div>

                {/* Table Container */}
                <div className="w-full">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-white/[0.05]">
                                    <th className="py-4 pr-6 text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Target Name</th>
                                    <th className="hidden md:table-cell py-4 px-6 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Started At</th>
                                    <th className="py-4 px-2 sm:px-6 text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Status</th>
                                    <th className="hidden sm:table-cell py-4 px-6 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Items Found</th>
                                    <th className="py-4 pl-6 text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.03]">
                                {history.length === 0 ? (
                                    <tr><td colSpan={5} className="py-10 text-center text-slate-500 italic">No history found.</td></tr>
                                ) : (
                                    history.map(job => (
                                        <tr key={job.id} className="group transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.02] cursor-pointer" onClick={() => handleSelectJob(job)}>
                                            <td className="py-6 pr-6">
                                                <span className="text-[10px] sm:text-sm font-medium dark:text-slate-200 uppercase tracking-tighter">{job.term}</span>
                                            </td>
                                            <td className="hidden md:table-cell py-6 px-6 text-xs font-mono text-slate-500 dark:text-slate-500 uppercase">{new Date(job.startedAt).toLocaleString()}</td>
                                            <td className="py-6 px-2 sm:px-6">
                                                <span className={`inline-flex items-center text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${job.status === 'COMPLETED' ? 'text-emerald-500' : job.status === 'RUNNING' ? 'text-primary' : 'text-red-500'}`}>
                                                    <span className={`size-1 rounded-full mr-2 ${job.status === 'COMPLETED' ? 'bg-emerald-500' : job.status === 'RUNNING' ? 'bg-primary animate-pulse' : 'bg-red-500'}`}></span>
                                                    {job.status}
                                                </span>
                                            </td>
                                            <td className="hidden sm:table-cell py-6 px-6 font-mono text-xs dark:text-slate-400">{job.itemCount || 0}</td>
                                            <td className="py-6 pl-6 text-right" onClick={e => e.stopPropagation()}>
                                                <div className="flex items-center justify-end gap-3 sm:gap-6">
                                                    <button onClick={() => handleSelectJob(job)} className="text-[9px] sm:text-xs font-bold uppercase tracking-widest text-primary hover:underline underline-offset-4 decoration-primary/30 transition-all">View</button>
                                                    <button onClick={() => setJobToDelete(job.id)} className="text-[9px] sm:text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-red-500 transition-colors">Delete</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {jobToDelete && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setJobToDelete(null)}>
                        <div className="bg-white dark:bg-[#121214] p-8 rounded-lg max-w-md w-full border border-border-light dark:border-white/5" onClick={e => e.stopPropagation()}>
                            <h3 className="text-lg font-bold mb-4 dark:text-white uppercase tracking-wider">Remove Discovery?</h3>
                            <p className="text-sm text-neutral-500 mb-8 leading-relaxed">Are you sure you want to delete this scrape session? This action cannot be undone and all associated results will be lost.</p>
                            <div className="flex gap-4">
                                <button onClick={() => setJobToDelete(null)} className="flex-1 py-3 text-[10px] font-bold uppercase tracking-widest text-neutral-400 hover:text-white transition-colors">Cancel</button>
                                <button onClick={confirmDelete} className="flex-1 py-3 bg-red-500 text-white text-[10px] font-bold uppercase tracking-widest rounded hover:bg-red-600 transition-colors">Confirm Delete</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        );
    }

    // Detail View
    return (
        <main className="max-w-7xl mx-auto w-full px-6 py-12">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-16">
                <div>
                    <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        <button onClick={() => setSelectedJob(null)} className="hover:text-primary transition-colors">History</button>
                        <span>/</span>
                        <span className="text-white">Discovery Results</span>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-2 uppercase">Results: <span className="text-primary tracking-tighter italic">"{selectedJob.term}"</span></h1>
                    <p className="text-xs text-slate-500 flex items-center gap-2 font-mono uppercase">
                        {results.length} leads extracted • {selectedJob.status}
                    </p>
                </div>
                <div className="flex flex-wrap gap-4">
                    <button 
                        onClick={handleDownload}
                        className="px-6 py-3 bg-transparent border border-white/10 rounded text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:border-white/20 transition-all font-sans"
                    >
                        Export CSV
                    </button>
                    <button 
                        onClick={handleBulkAnalyze}
                        disabled={analyzing !== null}
                        className="px-6 py-3 bg-white text-black rounded text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-all font-sans disabled:opacity-50"
                    >
                        {analyzing === selectedJob.id ? 'Analyzing...' : 'Analyze All with AI'}
                    </button>
                </div>
            </div>

            {/* Metrics Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20 border-y border-white/5 py-8">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Total Scanned</span>
                    <div className="flex items-baseline gap-3">
                        <span className="text-2xl font-bold text-white font-mono">{results.length}</span>
                        <span className="text-[10px] font-mono text-emerald-500 font-bold uppercase tracking-tighter">Verified</span>
                    </div>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">AI Quality Avg</span>
                    <div className="flex items-baseline gap-3">
                        <span className="text-2xl font-bold text-white font-mono">{avgQuality}%</span>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-tighter">{qualifiedCount} Qualified</span>
                    </div>
                </div>
            </div>

            {/* Table Container */}
            <div className="w-full">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5">
                                <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Profile</th>
                                <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Status / Intelligence</th>
                                <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Engagement</th>
                                <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">AI Score</th>
                                <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {results.length === 0 ? (
                                <tr><td colSpan={5} className="py-20 text-center text-slate-600 italic">No posts found in this session.</td></tr>
                            ) : (
                                results.map((post) => (
                                    <tr key={post.id} className="hover:bg-white/[0.01] transition-colors group">
                                        <td className="py-6 pr-4">
                                            <div className="flex items-center gap-3">
                                                <div className="size-8 rounded overflow-hidden grayscale group-hover:grayscale-0 transition-all border border-white/5 bg-slate-800 flex items-center justify-center">
                                                    {post.image ? (
                                                        <img alt={post.authorName} className="size-full object-cover" src={post.image} />
                                                    ) : (
                                                        <span className="text-[10px] font-bold text-white uppercase">{post.authorName.slice(0, 2)}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="text-xs font-bold text-white">{post.authorName}</div>
                                                    <div className="text-[10px] text-slate-600 font-mono uppercase tracking-tight truncate max-w-[150px]">{post.authorHeadline || 'Member'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-6 pr-4 max-w-sm">
                                            <p className="text-[12px] font-medium text-slate-400 line-clamp-1 italic">"{post.description}"</p>
                                        </td>
                                        <td className="py-6 pr-4">
                                            <div className="flex items-center gap-4 text-slate-500 font-mono text-[10px] font-bold">
                                                <span className="flex items-center gap-1">L {post.numLikes || 0}</span>
                                                <span className="flex items-center gap-1">C {post.numComments || 0}</span>
                                            </div>
                                        </td>
                                        <td className="py-6 pr-4">
                                            <div className="flex flex-col gap-1">
                                                {post.qualityScore !== undefined && post.qualityScore !== null ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className={`text-[11px] font-bold font-mono ${post.qualityScore >= 70 ? 'text-emerald-500' : post.qualityScore >= 40 ? 'text-amber-500' : 'text-red-500'}`}>
                                                            {post.qualityScore}%
                                                        </span>
                                                        <div className="h-[1px] w-10 bg-white/5 rounded-full overflow-hidden">
                                                            <div 
                                                                className={`h-full ${post.qualityScore >= 70 ? 'bg-emerald-500' : post.qualityScore >= 40 ? 'bg-amber-500' : 'bg-red-500'}`} 
                                                                style={{ width: `${post.qualityScore}%` }}
                                                            ></div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <button 
                                                        onClick={() => handleSingleAnalyze(post.id)}
                                                        disabled={analyzing !== null}
                                                        className="text-[9px] font-bold text-primary hover:text-white uppercase tracking-widest"
                                                    >
                                                        {analyzing === post.id ? '...' : 'Generate AI Score'}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-6 text-right">
                                            <div className="flex items-center justify-end gap-5">
                                                <a href={post.postLink} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-white transition-colors">
                                                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                                                </a>
                                                <button 
                                                    onClick={() => handleSingleAnalyze(post.id)}
                                                    disabled={analyzing !== null}
                                                    className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary hover:text-white transition-colors disabled:opacity-50"
                                                >
                                                    {analyzing === post.id ? 'Indexing' : 'Re-Analyze'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <footer className="py-16 mt-20 text-center opacity-30 border-t border-white/5">
                <p className="text-[9px] font-bold uppercase tracking-[0.5em] text-slate-500 font-mono">Nexus Intelligence System</p>
            </footer>
        </main>
    );
}

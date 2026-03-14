"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Navbar = () => {
    const pathname = usePathname();

    return (
        <header className="border-b border-border-light dark:border-border-muted bg-white dark:bg-background-dark sticky top-0 z-50">
            <div className="max-w-6xl mx-auto px-8 h-16 flex items-center justify-between">
                <div className="flex items-center gap-12">
                    <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">dataset</span>
                        <span className="font-semibold text-sm tracking-tight dark:text-white uppercase tracking-widest">Nexus Leads</span>
                    </div>
                    <nav className="flex items-center gap-4 sm:gap-8">
                        <Link 
                            href="/" 
                            className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
                                pathname === '/' 
                                ? 'text-neutral-900 dark:text-white' 
                                : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                            }`}
                        >
                            Dashboard
                        </Link>
                        <Link 
                            href="/results" 
                            className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
                                pathname === '/results' 
                                ? 'text-neutral-900 dark:text-white' 
                                : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                            }`}
                        >
                            History
                        </Link>
                    </nav>
                </div>
                <div className="flex items-center gap-6">
                </div>
            </div>
        </header>
    );
};

export default Navbar;

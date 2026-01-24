import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { X, Download, Smartphone } from "lucide-react";

export function InstallAppPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [showPrompt, setShowPrompt] = useState(false);

    useEffect(() => {
        const handler = (e: any) => {
            // Prevent the mini-infobar from appearing on mobile
            e.preventDefault();
            // Stash the event so it can be triggered later.
            setDeferredPrompt(e);
            // Update UI notify the user they can install the PWA
            setShowPrompt(true);
        };

        window.addEventListener('beforeinstallprompt', handler);

        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;

        // Show the install prompt
        deferredPrompt.prompt();

        // Wait for the user to respond to the prompt
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to the install prompt: ${outcome}`);

        // We've used the prompt, and can't use it again, throw it away
        setDeferredPrompt(null);
        setShowPrompt(false);
    };

    if (!showPrompt) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center pointer-events-none">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto animate-in fade-in duration-500" onClick={() => setShowPrompt(false)} />

            {/* Modal */}
            <div className="bg-gradient-to-br from-white to-orange-50 w-full max-w-md m-4 mb-6 rounded-3xl p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-white/50 pointer-events-auto relative overflow-hidden animate-in slide-in-from-bottom duration-500">

                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-400/10 rounded-full blur-3xl -mr-10 -mt-10"></div>

                <button
                    onClick={() => setShowPrompt(false)}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors"
                >
                    <X className="w-5 h-5 text-muted-foreground" />
                </button>

                <div className="relative">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center text-white shadow-lg">
                            <Smartphone className="w-8 h-8" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-foreground">Install MotorGadi</h3>
                            <p className="text-sm text-muted-foreground">Get the best experience app-like!</p>
                        </div>
                    </div>

                    <ul className="space-y-2 mb-6">
                        <li className="flex items-center gap-2 text-sm text-foreground/80">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                            Faster loading speeds
                        </li>
                        <li className="flex items-center gap-2 text-sm text-foreground/80">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                            Works offline
                        </li>
                        <li className="flex items-center gap-2 text-sm text-foreground/80">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                            One-tap access from home screen
                        </li>
                    </ul>

                    <Button
                        onClick={handleInstallClick}
                        className="w-full h-12 text-lg font-bold gradient-bg rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95"
                    >
                        <Download className="w-5 h-5 mr-2" />
                        Install Now
                    </Button>
                </div>
            </div>
        </div>
    );
}

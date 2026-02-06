import { useState } from 'react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/context/AuthContext';
import { useApp, Language } from '@/context/AppContext';
import { useNavigate } from 'react-router-dom';
import { User, Bell, Shield, Languages, Moon, LogOut, ChevronRight, HelpCircle, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const { theme, setTheme, language, setLanguage, setUserRole } = useApp();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { t } = useTranslation();

    // Notifications state (local for now)
    const [notifications, setNotifications] = useState(true);
    const [showLanguageModal, setShowLanguageModal] = useState(false);

    const handleLogout = () => {
        navigate('/'); // Navigate first before logout triggers redirect
        setUserRole(null);
        logout();
    };

    const handleDarkModeToggle = (enabled: boolean) => {
        setTheme(enabled ? 'dark' : 'light');
        toast({
            title: enabled ? t('dark_mode_on') : t('dark_mode_off'),
            description: enabled ? "Dark theme activated!" : "Light theme activated!",
        });
    };

    const handleLanguageChange = (lang: Language) => {
        setLanguage(lang);
        setShowLanguageModal(false);
        toast({
            title: t('language_changed'),
            description: lang === 'hi' ? "भाषा हिंदी में बदल गई!" : "Language changed to English!",
        });
    };

    const SettingItem = ({ icon: Icon, label, value, type = 'toggle', onClick, subtitle }: any) => (
        <div
            className="flex items-center justify-between p-4 bg-card rounded-xl border border-border mb-3 cursor-pointer active:scale-[0.98] transition-transform"
            onClick={type === 'link' ? onClick : undefined}
        >
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                </div>
                <div>
                    <span className="font-medium text-foreground">{label}</span>
                    {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
                </div>
            </div>

            {type === 'toggle' && (
                <Switch checked={value} onCheckedChange={onClick} />
            )}

            {type === 'link' && (
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header title={t('settings')} showBack onBack={() => navigate(-1)} />

            <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">

                {/* Profile Section */}
                <div className="mb-8 text-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-primary to-orange-400 rounded-full mx-auto flex items-center justify-center text-3xl font-bold text-white mb-3 uppercase shadow-lg">
                        {user?.name?.charAt(0) || 'U'}
                    </div>
                    <h2 className="text-xl font-bold">{user?.name}</h2>
                    <p className="text-muted-foreground">{user?.email}</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/profile')}>
                        {t('edit_profile')}
                    </Button>
                </div>

                <div className="space-y-6">
                    {/* Preferences */}
                    <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">{t('preferences')}</h3>
                        <SettingItem
                            icon={Bell}
                            label={t('push_notifications')}
                            value={notifications}
                            onClick={setNotifications}
                        />
                        <SettingItem
                            icon={Moon}
                            label={t('dark_mode')}
                            value={theme === 'dark'}
                            onClick={handleDarkModeToggle}
                            subtitle={theme === 'dark' ? t('currently_dark') : t('currently_light')}
                        />
                        <SettingItem
                            icon={Languages}
                            label={t('app_language')}
                            type="link"
                            subtitle={language === 'hi' ? 'हिंदी' : 'English'}
                            onClick={() => setShowLanguageModal(true)}
                        />
                    </div>

                    {/* Support & Privacy */}
                    <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">{t('support')}</h3>
                        <SettingItem
                            icon={HelpCircle}
                            label={t('help_support')}
                            type="link"
                            onClick={() => navigate('/support')}
                        />
                        <SettingItem
                            icon={Shield}
                            label={t('privacy_policy')}
                            type="link"
                            onClick={() => window.open('https://example.com/privacy', '_blank')}
                        />
                    </div>

                    {/* Logout */}
                    <div className="pt-4">
                        <Button
                            variant="destructive"
                            className="w-full h-12 text-lg"
                            onClick={handleLogout}
                        >
                            <LogOut className="w-5 h-5 mr-2" />
                            {t('logout')}
                        </Button>
                    </div>
                </div>

                <p className="text-xs text-center text-muted-foreground mt-8 mb-4">
                    MotorGadi Version 1.0.0
                </p>
            </div>

            {/* Language Selection Modal */}
            {showLanguageModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center animate-in fade-in duration-200">
                    <div className="bg-background w-full max-w-lg rounded-t-3xl p-6 animate-in slide-in-from-bottom duration-300">
                        <h2 className="text-xl font-bold mb-6 text-center">{t('select_language')}</h2>

                        <div className="space-y-3">
                            <button
                                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${language === 'en' ? 'border-primary bg-primary/10' : 'border-border'
                                    }`}
                                onClick={() => handleLanguageChange('en')}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-2xl">🇬🇧</span>
                                    <div className="text-left">
                                        <p className="font-semibold">English</p>
                                        <p className="text-sm text-muted-foreground">{t('english')}</p>
                                    </div>
                                </div>
                                {language === 'en' && <Check className="w-5 h-5 text-primary" />}
                            </button>

                            <button
                                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${language === 'hi' ? 'border-primary bg-primary/10' : 'border-border'
                                    }`}
                                onClick={() => handleLanguageChange('hi')}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-2xl">🇮🇳</span>
                                    <div className="text-left">
                                        <p className="font-semibold">हिंदी</p>
                                        <p className="text-sm text-muted-foreground">{t('hindi')}</p>
                                    </div>
                                </div>
                                {language === 'hi' && <Check className="w-5 h-5 text-primary" />}
                            </button>
                        </div>

                        <Button
                            variant="outline"
                            className="w-full mt-6 h-12"
                            onClick={() => setShowLanguageModal(false)}
                        >
                            {t('cancel')}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

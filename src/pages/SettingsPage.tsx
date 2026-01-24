import { useState } from 'react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { User, Bell, Shield, Languages, Moon, LogOut, ChevronRight, HelpCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    // Mock states for settings
    const [notifications, setNotifications] = useState(true);
    const [darkMode, setDarkMode] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const handleSave = () => {
        toast({
            title: "Settings Saved",
            description: "Your preferences have been updated.",
        });
    };

    const SettingItem = ({ icon: Icon, label, value, type = 'toggle', onClick }: any) => (
        <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border mb-3" onClick={type === 'link' ? onClick : undefined}>
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                </div>
                <span className="font-medium text-foreground">{label}</span>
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
            <Header title="Settings" showBack onBack={() => navigate(-1)} />

            <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">

                {/* Profile Section */}
                <div className="mb-8 text-center">
                    <div className="w-20 h-20 bg-secondary/50 rounded-full mx-auto flex items-center justify-center text-3xl font-bold text-primary mb-3 uppercase border-2 border-primary">
                        {user?.name?.charAt(0) || 'U'}
                    </div>
                    <h2 className="text-xl font-bold">{user?.name}</h2>
                    <p className="text-muted-foreground">{user?.email}</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/profile')}>
                        Edit Profile
                    </Button>
                </div>

                <div className="space-y-6">
                    {/* Preferences */}
                    <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Preferences</h3>
                        <SettingItem
                            icon={Bell}
                            label="Push Notifications"
                            value={notifications}
                            onClick={setNotifications}
                        />
                        <SettingItem
                            icon={Moon}
                            label="Dark Mode"
                            value={darkMode}
                            onClick={setDarkMode}
                        />
                        <SettingItem
                            icon={Languages}
                            label="App Language"
                            type="link"
                            onClick={() => toast({ title: "Coming Soon", description: "Language support is in progress." })}
                        />
                    </div>

                    {/* Support & Privacy */}
                    <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Support</h3>
                        <SettingItem
                            icon={HelpCircle}
                            label="Help & Support"
                            type="link"
                            onClick={() => navigate('/support')}
                        />
                        <SettingItem
                            icon={Shield}
                            label="Privacy Policy"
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
                            Log Out
                        </Button>
                    </div>
                </div>

                <p className="text-xs text-center text-muted-foreground mt-8 mb-4">
                    MotorGadi Version 1.0.0 (Build 2024.1)
                </p>
            </div>
        </div>
    );
}

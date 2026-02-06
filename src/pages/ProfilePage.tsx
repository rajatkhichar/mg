import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Save, ArrowLeft, Camera, Edit3, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useTranslation } from '@/hooks/useTranslation';

export default function ProfilePage() {
    const { user, isLoading } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { t } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [photoURL, setPhotoURL] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
    });

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                phone: user.phone || '',
            });
            setPhotoURL(user.photoURL || null);
        }
    }, [user]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user?.uid) return;

        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast({
                variant: "destructive",
                title: t('error'),
                description: "Photo size 5MB se kam hona chahiye.",
            });
            return;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
            toast({
                variant: "destructive",
                title: t('error'),
                description: "Sirf image files allowed hain.",
            });
            return;
        }

        setIsUploadingPhoto(true);
        try {
            // Upload to Firebase Storage
            const storageRef = ref(storage, `profile-photos/${user.uid}`);
            await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(storageRef);

            // Update Firestore
            await updateDoc(doc(db, "users", user.uid), {
                photoURL: downloadURL,
            });

            setPhotoURL(downloadURL);
            toast({
                title: "Photo Updated!",
                description: "Aapki profile photo successfully update ho gayi!",
            });
        } catch (error) {
            console.error("Error uploading photo:", error);
            toast({
                variant: "destructive",
                title: t('error'),
                description: "Photo upload nahi ho paya. Phir se try karein.",
            });
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    const handleSave = async () => {
        if (!user?.uid) return;

        setIsSaving(true);
        try {
            await updateDoc(doc(db, "users", user.uid), {
                name: formData.name,
                phone: formData.phone,
            });

            toast({
                title: t('profile_updated'),
                description: "Aapki profile successfully update ho gayi!",
            });
            setIsEditing(false);
        } catch (error) {
            console.error("Error updating profile:", error);
            toast({
                variant: "destructive",
                title: t('error'),
                description: "Profile update nahi ho paya. Phir se try karein.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Loading State
    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center">
                <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                <p className="text-muted-foreground">{t('loading')}</p>
            </div>
        );
    }

    // No user state
    if (!user) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <User className="w-10 h-10 text-primary" />
                    </div>
                    <h2 className="text-xl font-bold mb-2">{t('login_required')}</h2>
                    <p className="text-muted-foreground mb-6">Profile dekhne ke liye login karein</p>
                    <Button className="gradient-bg" onClick={() => navigate('/login')}>
                        {t('login')}
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Header */}
            <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
                <div className="flex items-center justify-between max-w-lg mx-auto">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent">
                        {t('my_profile')}
                    </h1>
                    <Button variant="ghost" size="icon" onClick={() => setIsEditing(!isEditing)}>
                        <Edit3 className="w-5 h-5" />
                    </Button>
                </div>
            </header>

            <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">
                {/* Hidden File Input */}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handlePhotoUpload}
                    accept="image/*"
                    className="hidden"
                />

                {/* Profile Avatar Section */}
                <div className="mb-8 text-center">
                    <div className="relative inline-block">
                        {photoURL ? (
                            <img
                                src={photoURL}
                                alt="Profile"
                                className="w-28 h-28 rounded-full mx-auto object-cover shadow-lg border-4 border-primary/20"
                            />
                        ) : (
                            <div className="w-28 h-28 bg-gradient-to-br from-primary to-orange-400 rounded-full mx-auto flex items-center justify-center text-4xl font-bold text-white shadow-lg uppercase">
                                {user.name?.charAt(0) || 'U'}
                            </div>
                        )}
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingPhoto}
                            className="absolute bottom-0 right-0 w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white shadow-lg border-4 border-background hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                            {isUploadingPhoto ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Camera className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                    <h2 className="text-2xl font-bold mt-4">{user.name || 'User'}</h2>
                    <p className="text-muted-foreground">{user.email || 'No email'}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full uppercase tracking-wider">
                        {user.role || 'User'}
                    </span>
                </div>

                {/* Profile Fields */}
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        {t('personal_info')}
                    </h3>

                    {/* Name Field */}
                    <div className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <User className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('name')}</span>
                            {isEditing ? (
                                <Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="mt-1 h-9 text-base"
                                    placeholder="Enter your name"
                                />
                            ) : (
                                <p className="font-medium text-foreground text-base">{user.name || t('not_provided')}</p>
                            )}
                        </div>
                    </div>

                    {/* Email Field */}
                    <div className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Mail className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('email')}</span>
                            <p className="font-medium text-foreground text-base">{user.email || t('not_provided')}</p>
                        </div>
                    </div>

                    {/* Phone Field */}
                    <div className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Phone className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('phone')}</span>
                            {isEditing ? (
                                <Input
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="mt-1 h-9 text-base"
                                    placeholder="Enter your phone"
                                />
                            ) : (
                                <p className="font-medium text-foreground text-base">{user.phone || t('not_provided')}</p>
                            )}
                        </div>
                    </div>

                    {/* Role Field */}
                    <div className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <MapPin className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('role')}</span>
                            <p className="font-medium text-foreground text-base">
                                {user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                {isEditing && (
                    <div className="mt-8 space-y-3">
                        <Button
                            className="w-full h-12 text-lg font-bold gradient-bg rounded-xl shadow-lg"
                            onClick={handleSave}
                            disabled={isSaving}
                        >
                            <Save className="w-5 h-5 mr-2" />
                            {isSaving ? t('loading') : t('save_changes')}
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full h-12"
                            onClick={() => {
                                setIsEditing(false);
                                setFormData({
                                    name: user.name || '',
                                    phone: user.phone || '',
                                });
                            }}
                        >
                            {t('cancel')}
                        </Button>
                    </div>
                )}

                {/* Account Created Info */}
                <div className="mt-8 text-center text-sm text-muted-foreground">
                    <p>{t('member_since')}</p>
                </div>
            </div>
        </div>
    );
}

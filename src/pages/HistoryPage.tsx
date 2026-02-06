import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle, XCircle, Loader2, MapPin, Wrench, Star, Calendar } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { SERVICE_LABELS_HINGLISH, RequestStatus } from '@/types';
import { useTranslation } from '@/hooks/useTranslation';

interface HistoryRequest {
    id: string;
    serviceType: string;
    vehicleType?: string;
    providerName?: string;
    status: RequestStatus;
    createdAt: any;
    completedAt?: any;
    rating?: number;
    userLocation?: {
        address?: string;
    };
}

export default function HistoryPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [requests, setRequests] = useState<HistoryRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'completed' | 'pending'>('all');

    useEffect(() => {
        if (!user?.uid) return;

        // Query without orderBy to avoid composite index requirement
        const q = query(
            collection(db, "requests"),
            where("userId", "==", user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedRequests: HistoryRequest[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                fetchedRequests.push({
                    id: doc.id,
                    serviceType: data.serviceType,
                    vehicleType: data.vehicleType,
                    providerName: data.providerName,
                    status: data.status,
                    createdAt: data.createdAt,
                    completedAt: data.completedAt,
                    rating: data.rating,
                    userLocation: data.userLocation,
                });
            });
            // Sort on client side - newest first
            fetchedRequests.sort((a, b) => {
                const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
                const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
                return dateB.getTime() - dateA.getTime();
            });
            setRequests(fetchedRequests);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching history:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const getStatusLabel = (status: RequestStatus) => {
        const labels: Record<RequestStatus, string> = {
            'pending': t('pending'),
            'quoting': t('quoting'),
            'accepted': t('accepted'),
            'in-progress': t('in_progress'),
            'completed': t('completed'),
            'rejected': t('rejected'),
        };
        return labels[status] || status;
    };

    const getStatusColor = (status: RequestStatus) => {
        switch (status) {
            case 'completed':
                return 'bg-green-100 text-green-700';
            case 'pending':
            case 'quoting':
            case 'accepted':
            case 'in-progress':
                return 'bg-orange-100 text-orange-700';
            case 'rejected':
                return 'bg-red-100 text-red-700';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };

    const formatDate = (timestamp: any) => {
        if (!timestamp) return 'Unknown';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const filteredRequests = requests.filter((req) => {
        if (filter === 'all') return true;
        if (filter === 'completed') return req.status === 'completed';
        if (filter === 'pending') return ['pending', 'accepted', 'in-progress'].includes(req.status);
        return true;
    });

    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Header */}
            <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
                <div className="flex items-center justify-between max-w-lg mx-auto">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent">
                        {t('service_history')}
                    </h1>
                    <div className="w-10" />
                </div>
            </header>

            <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">
                {/* Stats Summary */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-primary">{requests.length}</div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider">{t('total')}</div>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-green-600">
                            {requests.filter(r => r.status === 'completed').length}
                        </div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider">{t('completed')}</div>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-orange-600">
                            {requests.filter(r => ['pending', 'accepted', 'in-progress'].includes(r.status)).length}
                        </div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider">{t('active')}</div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2 mb-6">
                    <Button
                        variant={filter === 'all' ? 'default' : 'outline'}
                        size="sm"
                        className={`flex-1 h-10 ${filter === 'all' ? 'gradient-bg' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        {t('all')}
                    </Button>
                    <Button
                        variant={filter === 'completed' ? 'default' : 'outline'}
                        size="sm"
                        className={`flex-1 h-10 ${filter === 'completed' ? 'gradient-bg' : ''}`}
                        onClick={() => setFilter('completed')}
                    >
                        {t('done')}
                    </Button>
                    <Button
                        variant={filter === 'pending' ? 'default' : 'outline'}
                        size="sm"
                        className={`flex-1 h-10 ${filter === 'pending' ? 'gradient-bg' : ''}`}
                        onClick={() => setFilter('pending')}
                    >
                        {t('active')}
                    </Button>
                </div>

                {/* Request List */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                        <p className="text-muted-foreground">{t('loading')}</p>
                    </div>
                ) : filteredRequests.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                            <Clock className="w-10 h-10 text-primary" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">{t('no_services_yet')}</h3>
                        <p className="text-muted-foreground text-sm mb-6">
                            {t('no_services_desc')}
                        </p>
                        <Button className="gradient-bg" onClick={() => navigate('/user/home')}>
                            {t('book_service')}
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredRequests.map((request) => (
                            <div
                                key={request.id}
                                className="bg-card border border-border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                                            <Wrench className="w-6 h-6 text-primary" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-foreground">
                                                {SERVICE_LABELS_HINGLISH[request.serviceType as keyof typeof SERVICE_LABELS_HINGLISH] || request.serviceType}
                                            </h4>
                                            {request.providerName && (
                                                <p className="text-sm text-muted-foreground">{request.providerName}</p>
                                            )}
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(request.status)}`}>
                                        {getStatusLabel(request.status)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-sm text-muted-foreground">
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4" />
                                        <span>{formatDate(request.createdAt)}</span>
                                    </div>
                                    {request.rating && (
                                        <div className="flex items-center gap-1 text-warning">
                                            <Star className="w-4 h-4 fill-current" />
                                            <span className="font-medium text-foreground">{request.rating}</span>
                                        </div>
                                    )}
                                </div>

                                {request.userLocation?.address && (
                                    <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
                                        <MapPin className="w-4 h-4 flex-shrink-0" />
                                        <span className="truncate">{request.userLocation.address}</span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

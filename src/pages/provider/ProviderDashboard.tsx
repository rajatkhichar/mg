import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useApp } from '@/context/AppContext';
import { ServiceRequest, RequestStatus } from '@/types';
import { MapView } from '@/components/MapView';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  MapPin,
  Phone,
  Clock,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Navigation,
  TrendingUp,
  Star,
  Wrench,
  ArrowLeft,
  MessageCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Sidebar } from '@/components/Sidebar';
import { ChatWindow } from '@/components/ChatWindow';
import { useChatNotifications } from '@/hooks/useChatNotifications';

export default function ProviderDashboard() {
  const { user } = useAuth(); // Added this line
  const navigate = useNavigate();

  // Redirect to onboarding if profile is not complete
  if (user && user.role === 'provider' && !user.isProfileComplete) {
    // We use a subtle check to prevent infinite loops if user is null initially (handled by loading state usually)
    setTimeout(() => navigate('/provider/onboarding'), 0);
    return null;
  }
  const { requests, updateRequest } = useApp();
  const { toast } = useToast();
  const [isAvailable, setIsAvailable] = useState(user?.providerDetails?.availability ?? true);
  const [activeRequest, setActiveRequest] = useState<ServiceRequest | null>(null);
  const [pendingRequests, setPendingRequests] = useState<ServiceRequest[]>([]);
  const [showMapModal, setShowMapModal] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [recentJobs, setRecentJobs] = useState<ServiceRequest[]>([]);
  const [dashboardStats, setDashboardStats] = useState({
    todayEarnings: 0,
    todayJobs: 0,
    totalJobs: 0,
    rating: 4.8
  });

  const { hasUnread } = useChatNotifications(activeRequest?.id || null, user?.uid, showChat);

  // Listen for Availability changes from user object (synced with DB)
  useEffect(() => {
    if (user?.providerDetails?.availability !== undefined) {
      setIsAvailable(user.providerDetails.availability);
    }
  }, [user]);

  const toggleAvailability = async (checked: boolean) => {
    if (!user) return;
    setIsAvailable(checked);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        "providerDetails.availability": checked
      });
    } catch (error) {
      console.error("Error updating availability:", error);
    }
  };

  // Listen for Incoming Requests
  useEffect(() => {
    if (!user || user.role !== 'provider') return;

    const q = query(
      collection(db, "requests"),
      where("providerId", "==", user.uid),
      where("status", "==", "pending")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqs: ServiceRequest[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        reqs.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        } as ServiceRequest);
      });
      setPendingRequests(reqs);
    });

    return () => unsubscribe();
  }, [user]);

  // Listen for Active Job
  useEffect(() => {
    if (!user || user.role !== 'provider') return;

    const q = query(
      collection(db, "requests"),
      where("providerId", "==", user.uid),
      where("status", "==", "accepted")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const data = doc.data();
        setActiveRequest({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        } as ServiceRequest);
      } else {
        setActiveRequest(null);
      }
    });

    return () => unsubscribe();
  }, [user]);

  // Listen for Completed Jobs (History & Stats)
  useEffect(() => {
    if (!user || user.role !== 'provider') return;

    // Simplified query to avoid "Missing Index" error for compound queries
    const q = query(
      collection(db, "requests"),
      where("providerId", "==", user.uid),
      where("status", "==", "completed")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let jobs: ServiceRequest[] = [];
      let todaysEarnings = 0;
      let todaysJobsCount = 0;
      const today = new Date().toDateString();

      snapshot.forEach((doc) => {
        const data = doc.data();
        const completedDate = data.completedAt?.toDate();
        const job = { id: doc.id, ...data } as ServiceRequest;

        jobs.push(job);

        // Calculate Today's Stats
        if (completedDate && completedDate.toDateString() === today) {
          todaysEarnings += 350; // Fixed rate for now
          todaysJobsCount += 1;
        }
      });

      // Client-side sort to ensure latest jobs show first
      jobs.sort((a, b) => { // @ts-ignore
        return (b.completedAt?.toDate() || new Date()) - (a.completedAt?.toDate() || new Date());
      });

      setRecentJobs(jobs);
      setDashboardStats({
        todayEarnings: todaysEarnings,
        todayJobs: todaysJobsCount,
        totalJobs: user.providerDetails?.totalJobs || jobs.length,
        rating: user.providerDetails?.rating || 4.8
      });
    });

    return () => unsubscribe();
  }, [user]);

  // Use calculated stats
  const stats = dashboardStats;

  const handleAcceptRequest = async (request: ServiceRequest) => {
    try {
      await updateDoc(doc(db, "requests", request.id), {
        status: 'accepted',
        acceptedAt: serverTimestamp()
      });

      // Also set provider as busy if needed, but for now we rely on availability toggle

      toast({
        title: "Request Accepted! ✅",
        description: "Navigate to customer location now.",
      });
    } catch (error) {
      console.error("Error accepting request:", error);
    }
  };

  const handleRejectRequest = async (request: ServiceRequest) => {
    try {
      await updateDoc(doc(db, "requests", request.id), {
        status: 'rejected'
      });
      toast({
        title: "Request Declined",
        description: "Looking for other providers...",
      });
    } catch (error) {
      console.error("Error rejecting request:", error);
    }
  };

  const handleCompleteJob = async () => {
    if (!activeRequest) return;
    try {
      await updateDoc(doc(db, "requests", activeRequest.id), {
        status: 'completed',
        completedAt: serverTimestamp()
      });

      // Update provider earnings/jobs
      await updateDoc(doc(db, "users", user!.uid), {
        "providerDetails.totalJobs": (user?.providerDetails?.totalJobs || 0) + 1,
        "providerDetails.earnings": (user?.providerDetails?.earnings || 0) + 350
      });

      toast({
        title: "Job Complete! 💰",
        description: "₹350 added to your earnings",
      });
    } catch (error) {
      console.error("Error completing job:", error);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-background flex flex-col">
        {/* Custom Header */}
        <header className="sticky top-0 z-30 bg-gradient-to-r from-primary to-orange-400 text-white px-4 py-4">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-between mb-4">
              <Sidebar />
              <h1 className="text-xl font-bold">Provider Dashboard</h1>
              <div className="w-10"></div> {/* Spacer for centering */}
            </div>

            {/* Availability Toggle */}
            <div className="flex items-center justify-between bg-white/10 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isAvailable ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                <span className="font-medium">
                  {isAvailable ? 'Available for jobs' : 'Currently Busy'}
                </span>
              </div>
              <Switch
                checked={isAvailable}
                onCheckedChange={toggleAvailability}
              />
            </div>
          </div>
        </header>

        <div className="flex-1 px-4 py-6">
          <div className="max-w-lg mx-auto space-y-6">

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="card-elevated p-4">
                <div className="flex items-center gap-2 mb-2">
                  <IndianRupee className="w-5 h-5 text-success" />
                  <span className="text-sm text-muted-foreground">Today's Earnings</span>
                </div>
                <p className="text-2xl font-bold text-foreground">₹{stats.todayEarnings}</p>
              </div>
              <div className="card-elevated p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Wrench className="w-5 h-5 text-primary" />
                  <span className="text-sm text-muted-foreground">Today's Jobs</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.todayJobs}</p>
              </div>
              <div className="card-elevated p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-5 h-5 text-warning" />
                  <span className="text-sm text-muted-foreground">Total Jobs</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.totalJobs}</p>
              </div>
              <div className="card-elevated p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-5 h-5 text-warning" />
                  <span className="text-sm text-muted-foreground">Rating</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.rating}</p>
              </div>
            </div>

            {/* Active Job */}
            {activeRequest && (
              <div className="card-elevated p-4 border-2 border-success">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-success animate-pulse"></div>
                  <span className="font-semibold text-success">Active Job</span>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white text-xl font-bold">
                    {activeRequest.userName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{activeRequest.userName}</h3>
                    <p className="text-sm text-muted-foreground">
                      {activeRequest.serviceType ? activeRequest.serviceType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Unknown Service'}
                    </p>
                  </div>
                </div>

                <div
                  className="bg-secondary rounded-xl p-3 mb-4 cursor-pointer hover:bg-secondary/80 transition-colors"
                  onClick={() => setShowMapModal(true)}
                >
                  <div className="flex items-start gap-2">
                    <MapPin className="w-5 h-5 text-primary mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">Customer Location</p>
                      <p className="text-sm text-muted-foreground">{activeRequest.userLocation.address}</p>
                    </div>
                    <span className="text-xs text-primary font-medium">View Map →</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 h-12"
                    onClick={() => window.open(`tel:${activeRequest.userPhone}`, '_self')}
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    Call
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 h-12 relative"
                    onClick={() => setShowChat(true)}
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Chat
                    {hasUnread && (
                      <span className="absolute top-0 right-0 -mt-1 -mr-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
                    )}
                  </Button>
                </div>
                <Button
                  variant="gradient"
                  className="w-full mt-3 h-12"
                  onClick={() => {
                    const { lat, lng } = activeRequest.userLocation;
                    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
                    window.open(url, '_blank');
                  }}
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Navigate to Location
                </Button>

                <Button
                  variant="success"
                  className="w-full mt-3"
                  onClick={handleCompleteJob}
                >
                  Mark as Complete ✓
                </Button>
              </div>
            )}

            {/* Incoming Requests */}
            <div>
              <h2 className="text-lg font-bold mb-4 text-foreground">
                Incoming Requests
              </h2>

              {!activeRequest && isAvailable && pendingRequests.length > 0 ? (
                <div className="space-y-3">
                  {pendingRequests.map((request) => (
                    <div key={request.id} className="card-elevated p-4 animate-bounce-in">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-bold">
                          {request.userName.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground">{request.userName}</h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span className="bg-accent text-accent-foreground px-2 py-0.5 rounded-full text-xs">
                              {request.serviceType ? request.serviceType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Unknown Service'}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Just now
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                        <MapPin className="w-4 h-4" />
                        <span className="truncate">{request.userLocation.address}</span>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleRejectRequest(request)}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                        <Button
                          variant="gradient"
                          className="flex-1"
                          onClick={() => handleAcceptRequest(request)}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Accept
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {!isAvailable ? (
                    <>
                      <p className="text-lg mb-1">You're currently set to Busy</p>
                      <p className="text-sm">Toggle availability to receive requests</p>
                    </>
                  ) : activeRequest ? (
                    <>
                      <p className="text-lg mb-1">Complete your current job first</p>
                      <p className="text-sm">New requests paused</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg mb-1">Koi naya request nahi hai 📭</p>
                      <p className="text-sm">Thodi der mein check karo</p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Job History */}
            <div>
              <h2 className="text-lg font-bold mb-4 text-foreground">Recent Jobs</h2>
              {recentJobs.length > 0 ? (
                <div className="space-y-3">
                  {recentJobs.map((job) => (
                    <div key={job.id} className="card-elevated p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-medium text-foreground">
                          {job.userName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{job.userName}</p>
                          <p className="text-sm text-muted-foreground">
                            {job.serviceType ? job.serviceType.replace(/-/g, ' ') : 'Service'} • {job.completedAt?.toDate().toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-success">+₹350</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground bg-secondary/30 rounded-xl">
                  <p>No completed jobs yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Map Modal */}
      <Dialog open={showMapModal} onOpenChange={setShowMapModal}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle>Customer Location</DialogTitle>
          </DialogHeader>
          {activeRequest && (
            <div className="px-4 pb-2">
              <p className="text-sm text-muted-foreground mb-2">
                {activeRequest.userLocation.address}
              </p>
            </div>
          )}
          <div className="h-[300px] w-full">
            {activeRequest && (
              <MapView
                userLocation={activeRequest.userLocation}
              />
            )}
          </div>
          <div className="p-4 flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowMapModal(false)}
            >
              Close
            </Button>
            <Button
              variant="gradient"
              className="flex-1"
              onClick={() => {
                if (activeRequest) {
                  const { lat, lng } = activeRequest.userLocation;
                  window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                }
                setShowMapModal(false);
              }}
            >
              <Navigation className="w-4 h-4 mr-2" />
              Open in Google Maps
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Window */}
      {showChat && activeRequest && (
        <ChatWindow
          requestId={activeRequest.id}
          currentUser={{ uid: user!.uid, name: user!.providerDetails?.shopName || 'Provider' }}
          recipientName={activeRequest.userName}
          onClose={() => setShowChat(false)}
        />
      )}
    </>
  );
}

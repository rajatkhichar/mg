import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useApp } from '@/context/AppContext';
import { ServiceRequest, RequestStatus } from '@/types';
import { MapView } from '@/components/MapView';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, orderBy, limit, getDoc, increment } from 'firebase/firestore';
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
  const [isAccepting, setIsAccepting] = useState(false);
  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);
  const [isProviderConfirmed, setIsProviderConfirmed] = useState(false);
  const [lastKnownLocation, setLastKnownLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'tracking' | 'error' | 'idle'>('idle');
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

  // Background Location Tracking
  useEffect(() => {
    if (!user || user.role !== 'provider') return;

    const updateLocation = () => {
      if (!navigator.geolocation) {
        setGpsStatus('error');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLoc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setLastKnownLocation(newLoc);
          setGpsStatus('tracking');
          console.log("ProviderDashboard: Background GPS updated:", newLoc);
        },
        (error) => {
          console.warn("ProviderDashboard: GPS tracking error:", error);
          setGpsStatus('error');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    };

    updateLocation();
    const interval = setInterval(updateLocation, 120000); // Update every 2 mins
    return () => clearInterval(interval);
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

  // Listen for Incoming Requests (single-provider and multi-provider)
  useEffect(() => {
    if (!user || user.role !== 'provider') return;

    // Query 1: Single-provider requests (providerId == user.uid)
    const q1 = query(
      collection(db, "requests"),
      where("providerId", "==", user.uid),
      where("status", "in", ["pending", "quoting"])
    );

    // Query 2: Multi-provider requests (providerIds array-contains user.uid)
    const q2 = query(
      collection(db, "requests"),
      where("providerIds", "array-contains", user.uid),
      where("status", "in", ["pending", "quoting"])
    );

    // Store results from both queries
    let q1Results: ServiceRequest[] = [];
    let q2Results: ServiceRequest[] = [];

    const mergeAndUpdate = () => {
      // Combine both arrays and remove duplicates by id
      const allReqs = [...q1Results, ...q2Results];
      const uniqueReqs = allReqs.filter((req, index, self) =>
        index === self.findIndex(r => r.id === req.id)
      );
      setPendingRequests(uniqueReqs);
    };

    const unsub1 = onSnapshot(q1, (snapshot) => {
      console.log(`ProviderDashboard: q1 (single-provider) updated, found ${snapshot.docs.length} docs`);
      q1Results = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      } as ServiceRequest));
      mergeAndUpdate();
    }, (error) => {
      console.error("ProviderDashboard: Error in q1 listener:", error);
    });

    const unsub2 = onSnapshot(q2, (snapshot) => {
      console.log(`ProviderDashboard: q2 (multi-provider) updated, found ${snapshot.docs.length} docs`);
      q2Results = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      } as ServiceRequest));
      mergeAndUpdate();
    }, (error) => {
      console.error("ProviderDashboard: Error in q2 listener:", error);
    });

    return () => {
      console.log("ProviderDashboard: Cleaning up request listeners");
      unsub1();
      unsub2();
    };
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
        console.log("ProviderDashboard: Found active job:", snapshot.docs[0].id);
        const doc = snapshot.docs[0];
        const data = doc.data();
        setActiveRequest({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        } as ServiceRequest);

        // Update confirmation state from server
        setIsProviderConfirmed(!!data.providerConfirmedComplete);
      } else {
        console.log("ProviderDashboard: No active job found");
        setActiveRequest(null);
      }
    }, (error) => {
      console.error("ProviderDashboard: Error in active job listener:", error);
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
          todaysEarnings += (data.agreedPrice || 350);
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
    if (isAccepting) return; // Prevent duplicate clicks
    setIsAccepting(true);

    try {
      console.log('=== PROVIDER DASHBOARD: ACCEPTING REQUEST ===');
      console.log('Request ID:', request.id);
      console.log('Request userLocation:', JSON.stringify(request.userLocation, null, 2));

      // Get provider's current GPS location for real-time navigation
      let providerCurrentLocation = lastKnownLocation || user?.providerDetails?.location || { lat: 0, lng: 0 };

      if (navigator.geolocation && !lastKnownLocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 });
          });
          providerCurrentLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
        } catch (e) {
          console.log("Quick GPS check failed for acceptance, using fallback");
        }
      }

      console.log('=== SAVING TO FIRESTORE ===');
      console.log('providerCurrentLocation to save:', JSON.stringify(providerCurrentLocation, null, 2));

      await updateDoc(doc(db, "requests", request.id), {
        status: 'accepted',
        acceptedAt: serverTimestamp(),
        providerCurrentLocation: providerCurrentLocation
      });

      // NEW: Mark provider as BUSY automatically when they accept a job
      await updateDoc(doc(db, "users", user!.uid), {
        "providerDetails.availability": false
      });
      setIsAvailable(false);

      console.log('Request updated successfully in Firestore!');

      // Also set provider as busy if needed, but for now we rely on availability toggle

      toast({
        title: "Request Accepted! ✅",
        description: "Navigate to customer location now.",
      });
    } catch (error) {
      console.error("Error accepting request:", error);
    } finally {
      setIsAccepting(false);
    }
  };

  // NEW: Submit price quote to user
  const handleSubmitQuote = async (request: ServiceRequest) => {
    const priceStr = quotePrices[request.id];
    const price = parseInt(priceStr);

    if (!priceStr || isNaN(price) || price <= 0) {
      toast({
        title: "Invalid Price",
        description: "Please enter a valid price amount.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmittingQuote(true);
    try {
      const quoteId = `${user!.uid}_${Date.now()}`;
      // Get provider's current location for the quote
      let providerLocation = lastKnownLocation || user?.providerDetails?.location || { lat: 0, lng: 0 };

      if (navigator.geolocation && !lastKnownLocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 });
          });
          providerLocation = { lat: position.coords.latitude, lng: position.coords.longitude };
        } catch (e) {
          // Fallback already set above
        }
      }

      const newQuote = {
        id: quoteId,
        providerId: user!.uid,
        providerName: user!.name || user?.providerDetails?.shopName || 'Provider',
        providerPhone: user?.providerDetails?.phone || '',
        price: price,
        location: providerLocation, // Added location to quote
        submittedAt: new Date(),
        status: 'pending'
      };

      // Get existing quotes or empty array
      const requestDoc = await getDoc(doc(db, "requests", request.id));
      const existingQuotes = requestDoc.data()?.quotes || [];

      // Check if already quoted
      if (existingQuotes.some((q: any) => q.providerId === user!.uid)) {
        toast({
          title: "Already Quoted",
          description: "You've already submitted a quote for this request.",
          variant: "destructive"
        });
        setIsSubmittingQuote(false);
        return;
      }

      await updateDoc(doc(db, "requests", request.id), {
        quotes: [...existingQuotes, newQuote],
        status: 'quoting'
      });

      toast({
        title: "Quote Sent! 💰",
        description: `Your quote of ₹${price} has been sent to the customer.`,
      });

      // Clear the price input
      setQuotePrices(prev => ({ ...prev, [request.id]: '' }));
    } catch (error) {
      console.error("Error submitting quote:", error);
      toast({
        title: "Error",
        description: "Failed to submit quote. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmittingQuote(false);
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
      // Get current request to check user confirmation
      const requestRef = doc(db, "requests", activeRequest.id);
      const requestSnap = await getDoc(requestRef);
      const requestData = requestSnap.data();

      // Ensure we use the latest agreed price from DB
      let earnedAmount = requestData?.agreedPrice;

      // Fallback: If agreedPrice is missing, try to find it in quotes
      if (!earnedAmount && requestData?.acceptedQuoteId && requestData?.quotes) {
        const quote = requestData.quotes.find((q: any) => q.id === requestData.acceptedQuoteId);
        if (quote) {
          console.log('Found price in quotes array:', quote.price);
          earnedAmount = quote.price;
        }
      }

      // Final fallback to 350
      earnedAmount = Number(earnedAmount) || 350;

      console.log('=== COMPLETING JOB ===');
      console.log('Request ID:', activeRequest.id);
      console.log('Final Earned Amount:', earnedAmount);

      // Set provider confirmation
      await updateDoc(requestRef, {
        providerConfirmedComplete: true
      });

      setIsProviderConfirmed(true);

      // Check if user also confirmed
      if (requestData?.userConfirmedComplete) {
        // Both confirmed - complete the service
        await updateDoc(requestRef, {
          status: 'completed',
          completedAt: serverTimestamp()
        });

        // Update provider earnings/jobs and set back to AVAILABLE
        await updateDoc(doc(db, "users", user!.uid), {
          "providerDetails.totalJobs": increment(1),
          "providerDetails.earnings": increment(earnedAmount),
          "providerDetails.availability": true
        });
        setIsAvailable(true);

        toast({
          title: "Job Complete! 💰",
          description: `₹${earnedAmount} added to your earnings`,
        });
      } else {
        // Waiting for user
        toast({
          title: "Confirmed! ⏳",
          description: "Waiting for customer to confirm completion.",
        });
      }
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
              <div className="flex items-center gap-2">
                {gpsStatus === 'tracking' ? (
                  <div className="bg-green-500/20 text-green-100 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 border border-green-500/30">
                    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                    GPS Active
                  </div>
                ) : (
                  <div className="bg-red-500/20 text-red-100 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 border border-red-500/30">
                    <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                    GPS Off
                  </div>
                )}
              </div>
            </div>

            {/* Availability Toggle */}
            <div className="flex items-center justify-between bg-white/10 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isAvailable ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                <span className="font-medium">
                  {isAvailable ? 'Available for jobs' : 'Currently Busy'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-white/80 hover:text-white hover:bg-white/10"
                  onClick={() => {
                    setGpsStatus('idle');
                    // This will trigger the useEffect to run again or we can manually call updateLocation
                    window.location.reload(); // Simple way for them to reset permissions/state
                  }}
                >
                  <MapPin className="w-3.5 h-3.5 mr-1" />
                  Reset GPS
                </Button>
                <Switch
                  checked={isAvailable}
                  onCheckedChange={toggleAvailability}
                />
              </div>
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
                    console.log('=== PROVIDER DASHBOARD: NAVIGATE TO USER CLICKED ===');
                    console.log('activeRequest.userLocation:', JSON.stringify(activeRequest.userLocation, null, 2));

                    const { lat, lng } = activeRequest.userLocation;
                    console.log('Opening Google Maps with:');
                    console.log('  Destination Lat:', lat);
                    console.log('  Destination Lng:', lng);
                    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
                    console.log('  Full URL:', url);
                    window.open(url, '_blank');
                  }}
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Navigate to Location
                </Button>

                <Button
                  className={`w-full mt-3 h-12 text-lg font-bold shadow-lg ${isProviderConfirmed ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-success hover:bg-green-600 text-white'}`}
                  onClick={handleCompleteJob}
                  disabled={isProviderConfirmed}
                >
                  {isProviderConfirmed ? "Waiting for Customer... ⏳" : "Mark as Complete ✓"}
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

                      {/* Price Quote Input */}
                      <div className="mb-4">
                        <label className="text-sm font-medium text-foreground mb-2 block">Your Price Quote (₹)</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Enter amount"
                            value={quotePrices[request.id] || ''}
                            onChange={(e) => setQuotePrices(prev => ({ ...prev, [request.id]: e.target.value }))}
                            className="flex-1 px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            min="1"
                          />
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleRejectRequest(request)}
                          disabled={isSubmittingQuote}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Skip
                        </Button>
                        <Button
                          variant="gradient"
                          className="flex-1"
                          onClick={() => handleSubmitQuote(request)}
                          disabled={isSubmittingQuote || !quotePrices[request.id]}
                        >
                          {isSubmittingQuote ? (
                            <><Clock className="w-4 h-4 mr-2 animate-spin" />Sending...</>
                          ) : (
                            <><IndianRupee className="w-4 h-4 mr-2" />Send Quote</>
                          )}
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
                            {job.serviceType ? job.serviceType.replace(/-/g, ' ') : 'Service'} • {(job.completedAt as any)?.toDate?.()?.toLocaleDateString() || 'Recent'}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-success">+₹{(job as any).agreedPrice || 350}</span>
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
      </div >

      {/* Map Modal */}
      < Dialog open={showMapModal} onOpenChange={setShowMapModal} >
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle>Customer Location</DialogTitle>
            <DialogDescription className="sr-only">
              Map view of the customer's requested service location.
            </DialogDescription>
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
      </Dialog >

      {/* Chat Window */}
      {
        showChat && activeRequest && (
          <ChatWindow
            requestId={activeRequest.id}
            currentUser={{ uid: user!.uid, name: user!.providerDetails?.shopName || 'Provider' }}
            recipientName={activeRequest.userName}
            onClose={() => setShowChat(false)}
          />
        )
      }
    </>
  );
}

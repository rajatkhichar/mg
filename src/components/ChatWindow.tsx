import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send } from "lucide-react";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

interface ChatWindowProps {
    requestId: string;
    currentUser: { uid: string; name: string };
    recipientName: string;
    onClose: () => void;
}

export function ChatWindow({ requestId, currentUser, recipientName, onClose }: ChatWindowProps) {
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isOtherTyping, setIsOtherTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Listen for typing status on the request document
    useEffect(() => {
        if (!requestId) return;
        const unsub = onSnapshot(doc(db, "requests", requestId), (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                const typingStatus = data.typingStatus || {};
                // Check if any *other* user is typing
                const otherUserTyping = Object.entries(typingStatus).some(
                    ([uid, isTyping]) => uid !== currentUser.uid && isTyping === true
                );
                setIsOtherTyping(otherUserTyping);

                // Scroll to bottom if typing starts
                if (otherUserTyping) {
                    setTimeout(() => {
                        if (scrollRef.current) {
                            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                        }
                    }, 100);
                }
            }
        });
        return () => unsub();
    }, [requestId, currentUser.uid]);

    // Handle Typing Input
    const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);

        if (!isTyping) {
            setIsTyping(true);
            try {
                // Set my typing status to true (merge to preserve others)
                await updateDoc(doc(db, "requests", requestId), {
                    [`typingStatus.${currentUser.uid}`]: true
                });
            } catch (e) {
                // If field doesn't exist, setDoc with merge might be safer, but updateDoc usually fine if doc exists
                console.error("Error setting typing status", e);
            }
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(async () => {
            setIsTyping(false);
            try {
                await updateDoc(doc(db, "requests", requestId), {
                    [`typingStatus.${currentUser.uid}`]: false
                });
            } catch (e) { console.error("Error clearing typing status", e); }
        }, 2000);
    };

    // Listen for messages
    useEffect(() => {
        if (!requestId) return;

        const q = query(
            collection(db, "requests", requestId, "messages"),
            orderBy("createdAt", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setMessages(msgs);
            // Scroll to bottom on new message
            setTimeout(() => {
                if (scrollRef.current) {
                    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }
            }, 100);
        });

        return () => unsubscribe();
    }, [requestId]);

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!newMessage.trim()) return;

        try {
            await addDoc(collection(db, "requests", requestId, "messages"), {
                text: newMessage,
                senderId: currentUser.uid,
                senderName: currentUser.name,
                createdAt: serverTimestamp()
            });
            setNewMessage('');
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    return (
        <div className="fixed bottom-4 right-4 w-80 md:w-96 bg-background border border-border shadow-2xl rounded-2xl overflow-hidden z-[100] flex flex-col h-[500px] animate-in slide-in-from-bottom-10 fade-in duration-300">
            {/* Header */}
            <div className="bg-primary p-4 flex items-center justify-between text-white">
                <div>
                    <h3 className="font-bold flex items-center gap-2">
                        {recipientName}
                        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                    </h3>
                    <p className="text-xs text-white/80">Live Chat</p>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-white/20 text-white">
                    <X className="w-5 h-5" />
                </Button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-secondary/30" ref={scrollRef}>
                {messages.length === 0 ? (
                    <div className="text-center text-muted-foreground text-sm mt-10">
                        <p>Start chatting with {recipientName}</p>
                        <p className="text-xs mt-1">Messages are secure and private.</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.senderId === currentUser.uid;
                        return (
                            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${isMe
                                    ? 'bg-primary text-white rounded-br-none'
                                    : 'bg-white border border-border text-foreground rounded-bl-none shadow-sm'
                                    }`}>
                                    <p>{msg.text}</p>
                                    <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-white/70' : 'text-muted-foreground'}`}>
                                        {msg.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
                {isOtherTyping && (
                    <div className="flex justify-start animate-in fade-in zoom-in duration-300">
                        <div className="bg-white border border-border text-foreground rounded-2xl rounded-bl-none shadow-sm px-4 py-3 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-3 bg-background border-t border-border flex gap-2">
                <Input
                    value={newMessage}
                    onChange={handleInputChange}
                    placeholder="Type a message..."
                    className="flex-1"
                />
                <Button type="submit" size="icon" disabled={!newMessage.trim()} className="gradient-bg">
                    <Send className="w-4 h-4" />
                </Button>
            </form>
        </div>
    );
}

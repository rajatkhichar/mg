import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

const faqs = [
    {
        question: "How do I book a service?",
        answer: "Simply go to the Home screen, choose your vehicle type, and tap 'Request Help'. A nearby provider will be assigned to you."
    },
    {
        question: "What are the payment methods?",
        answer: "We accept Cash, UPI, and major Credit/Debit cards. You can pay directly to the service provider after the job is done."
    },
    {
        question: "How can I cancel a request?",
        answer: "You can cancel your request from the 'Current Status' screen before the provider arrives. Cancellation charges may apply if the provider has already traveled far."
    },
    {
        question: "Is my data safe?",
        answer: "Yes, we take privacy seriously. Your data is encrypted and only shared with the provider while they are assisting you."
    }
];

export default function SupportPage() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header title="Help & Support" showBack />

            <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">

                {/* Contact Options */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <a href="tel:+919876543210" className="no-underline">
                        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex flex-col items-center justify-center gap-2 hover:bg-primary/10 transition">
                            <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center">
                                <Phone className="w-5 h-5" />
                            </div>
                            <span className="font-semibold text-foreground">Call Us</span>
                        </div>
                    </a>
                    <a href="mailto:support@motorgadi.com" className="no-underline">
                        <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4 flex flex-col items-center justify-center gap-2 hover:bg-orange-500/10 transition">
                            <div className="w-10 h-10 rounded-full bg-orange-500 text-white flex items-center justify-center">
                                <Mail className="w-5 h-5" />
                            </div>
                            <span className="font-semibold text-foreground">Email Us</span>
                        </div>
                    </a>
                </div>

                {/* FAQ Section */}
                <h3 className="text-lg font-bold mb-4">Frequently Asked Questions</h3>
                <div className="space-y-3">
                    {faqs.map((faq, index) => (
                        <div key={index} className="border border-border rounded-xl overflow-hidden bg-card">
                            <button
                                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                                className="w-full flex items-center justify-between p-4 text-left font-medium active:bg-secondary/50"
                            >
                                {faq.question}
                                {openIndex === index ? (
                                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                                ) : (
                                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                                )}
                            </button>

                            {openIndex === index && (
                                <div className="px-4 pb-4 text-sm text-muted-foreground border-t border-border/50 pt-2 bg-secondary/20">
                                    {faq.answer}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Chat Support Teaser */}
                <div className="mt-8 bg-gradient-to-r from-primary to-orange-500 rounded-xl p-6 text-white text-center">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-80" />
                    <h4 className="font-bold text-lg">Need more help?</h4>
                    <p className="text-white/80 text-sm mb-4">Our support team is available 24/7 to assist you.</p>
                    <Button variant="secondary" className="w-full text-primary font-bold">
                        Start Live Chat
                    </Button>
                </div>
            </div>
        </div>
    );
}

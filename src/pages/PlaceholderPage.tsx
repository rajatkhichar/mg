import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Construction } from 'lucide-react';
import { Header } from '@/components/Header';

interface PlaceholderPageProps {
    title: string;
}

export default function PlaceholderPage({ title }: PlaceholderPageProps) {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header title={title} />

            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 bg-secondary/30 rounded-full flex items-center justify-center mb-6">
                    <Construction className="w-10 h-10 text-primary" />
                </div>

                <h2 className="text-2xl font-bold mb-2">Coming Soon!</h2>
                <p className="text-muted-foreground max-w-xs mb-8">
                    The <span className="font-semibold text-foreground">{title}</span> feature is currently under development and will be available shortly.
                </p>

                <Button onClick={() => navigate(-1)} variant="outline" className="gap-2">
                    <ArrowLeft className="w-4 h-4" />
                    Go Back
                </Button>
            </div>
        </div>
    );
}

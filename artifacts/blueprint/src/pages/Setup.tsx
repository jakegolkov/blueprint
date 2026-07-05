import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';

export default function Setup() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: 'Password too short', description: 'Please use at least 6 characters.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const { token } = await auth.setup(password);
      login(token);
    } catch (err: any) {
      toast({
        title: 'Setup Failed',
        description: err.message || 'Could not set password.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(79,110,247,0.08)_0,transparent_50%)]" />
      
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm z-10"
      >
        <div className="text-center mb-8">
          <div className="w-8 h-8 rounded-full bg-primary shadow-[0_0_24px_rgba(79,110,247,0.6)] mx-auto mb-6" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome to Blueprint</h1>
          <p className="text-sm text-muted-foreground mt-2">Set a master password to secure your operating system.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="New Master Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 bg-card border-card-border focus-visible:ring-1 focus-visible:ring-primary shadow-sm"
            autoFocus
          />
          <Button 
            type="submit" 
            className="w-full h-12 hover-elevate transition-all active:scale-[0.98]"
            disabled={!password || loading}
          >
            {loading ? 'Securing...' : 'Initialize'}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}

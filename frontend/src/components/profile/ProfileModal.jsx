import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from 'lucide-react';
import UserProfile from './UserProfile';

export default function ProfileModal({ open, onClose, userEmail, userId }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-5xl p-0">
        <DialogTitle className="sr-only">Perfil de Utilizador</DialogTitle>
        <DialogDescription className="sr-only">Visualizar perfil do utilizador</DialogDescription>
        <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-4 lg:px-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Perfil de Utilizador</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="p-4 lg:p-6 overflow-y-auto">
          <UserProfile userEmail={userEmail} userId={userId} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

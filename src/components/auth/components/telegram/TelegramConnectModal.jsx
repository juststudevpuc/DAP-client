import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import Swal from 'sweetalert2';
import { RingLoader } from 'react-spinners';

export const TelegramConnectModal = ({ isOpen, onClose, onLinked }) => {
  const [loading, setLoading] = useState(false);
  const [telegramUrl, setTelegramUrl] = useState('');
  const [isLinked, setIsLinked] = useState(false);
  // Removed local error state since SweetAlert handles it now

  useEffect(() => {
    if (isOpen) {
      fetchTelegramLink();
    }
  }, [isOpen]);

  // Fetch the deep link URL from your Laravel backend
  const fetchTelegramLink = async () => {
    setLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('https://checkinme-api.onrender.com/api/telegram/link', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setTelegramUrl(response.data.link);
      setIsLinked(response.data.is_linked);
      
      if (response.data.is_linked) {
        Swal.fire({
          icon: 'success',
          title: 'Linked!',
          text: 'Your Telegram account is successfully connected.',
          showConfirmButton: false,
          timer: 1500
        });
        onLinked(); // Notify parent if already linked
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Connection Failed',
        text: 'Could not connect to Telegram service. Please check your connection.',
        confirmButtonColor: '#ef4444'
      });
    } finally {
      setLoading(false);
    }
    
  };

  const handleConnect = () => {
    if (telegramUrl) {
      window.open(telegramUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      {/* Added animate-in zoom for consistency with other modals */}
      <div className="bg-white dark:bg-slate-900 dark:border dark:border-slate-700 rounded-2xl max-w-sm w-full p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
        <h3 className="text-xl font-bold mb-2 dark:text-slate-100">Connect Telegram</h3>
        
        {isLinked ? (
          <div className="text-center py-4">
            <div className="text-emerald-500 mb-2 text-4xl">✅</div>
            <p className="font-medium">Account Linked!</p>
            <Button onClick={onClose} className="mt-4 w-full">Close</Button>
          </div>
        ) : (
          <>
            <p className="text-gray-600 dark:text-slate-300 text-sm mb-4">
              To send reports directly to your phone, please link your Telegram account.
            </p>
            
            <div className="space-y-3">
              <Button 
                onClick={handleConnect} 
                disabled={loading || !telegramUrl}
                className="w-full bg-sky-500 hover:bg-sky-600 flex items-center justify-center gap-2"
              >
                {!telegramUrl && loading ? (
                  <>
                    <RingLoader color="#ffffff" size={16} />
                    Generating Link...
                  </>
                ) : (
                  'Open Telegram & Start'
                )}
              </Button>
              
              <Button 
                variant="outline" 
                onClick={fetchTelegramLink}
                disabled={loading}
                className="w-full text-xs flex items-center justify-center gap-2"
              >
                {telegramUrl && loading ? (
                  <>
                    <RingLoader color="#3b82f6" size={16} />
                    Checking status...
                  </>
                ) : (
                  'I already clicked Start (Refresh)'
                )}
              </Button>
              
              <Button 
                variant="ghost" 
                onClick={onClose}
                disabled={loading}
                className="w-full text-gray-500 dark:text-slate-400"
              >
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
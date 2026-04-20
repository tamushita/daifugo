import { useCallback } from 'react';
import { useGameStore } from '../store/gameStore';

export default function AnnouncementToast() {
  const { toastMessages, shiftToast } = useGameStore();
  const current = toastMessages[0];

  const handleAnimationEnd = useCallback(() => {
    shiftToast();
  }, [shiftToast]);

  if (!current) return null;

  return (
    <div
      key={current.id}
      className="fixed top-20 z-50 pointer-events-none toast-animate"
      style={{ left: '50%' }}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="bg-black/85 text-white text-xl font-bold px-8 py-4 rounded-2xl shadow-2xl text-center whitespace-nowrap border border-white/20">
        {current.text}
      </div>
    </div>
  );
}

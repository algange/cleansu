import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  points: number;
  label: string;
  onDone: () => void;
}

export default function EcoPointToast({ points, label, onDone }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => { setVisible(false); setTimeout(onDone, 300); }, 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.9 }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-xl text-white text-sm font-bold"
          style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
        >
          <span className="text-lg">🌱</span>
          <span>+{points}P</span>
          <span className="text-green-200 font-normal text-xs">{label}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

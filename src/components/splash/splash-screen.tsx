import { motion } from 'framer-motion';

export function SplashScreen() {
  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center bg-background"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.img
        src="/logo.png"
        alt="App Logo"
        className="w-32 h-32"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          duration: 0.7,
          ease: 'easeOut',
          repeat: Infinity,
          repeatType: 'reverse',
          repeatDelay: 0.5,
        }}
      />
    </motion.div>
  );
}

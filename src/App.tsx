/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TreePine, Trophy, Play, RotateCcw, ChevronLeft, ChevronRight, TriangleAlert } from 'lucide-react';
import { Side, GameState, Branch, TREE_WIDTH, BRANCH_SPACING, PLAYER_SIZE } from './constants';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('tree-climber-highscore');
    return saved ? parseInt(saved, 10) : 0;
  });
  
  const [playerSide, setPlayerSide] = useState<Side>(Side.LEFT);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [cameraY, setCameraY] = useState(0);
  const [energy, setEnergy] = useState(100);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const gameLoopRef = useRef<number>(null);
  const energyRef = useRef(100);
  const lastClimbTime = useRef(Date.now());

  // Generate initial branches
  const initBranches = () => {
    const newBranches: Branch[] = [];
    for (let i = 1; i < 10; i++) {
      newBranches.push({
        id: i,
        side: Math.random() > 0.5 ? Side.LEFT : Side.RIGHT,
        heightOffset: i * BRANCH_SPACING,
      });
    }
    setBranches(newBranches);
  };

  const startGame = () => {
    setGameState('PLAYING');
    setScore(0);
    setPlayerSide(Side.LEFT);
    setCameraY(0);
    setEnergy(100);
    energyRef.current = 100;
    lastClimbTime.current = Date.now();
    initBranches();
  };

  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const gameOver = () => {
    setGameState('GAME_OVER');
    triggerShake();
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('tree-climber-highscore', score.toString());
    }
  };

  const handleClimb = useCallback((side: Side) => {
    if (gameState !== 'PLAYING') return;

    // Check collision with branches at current scroll level
    const nextBranch = branches.find(b => b.heightOffset > score * 50 && b.heightOffset < (score + 1) * 50 + 100);
    
    if (nextBranch && nextBranch.side === side && Math.abs(nextBranch.heightOffset - (score + 1) * 50) < 60) {
      gameOver();
      return;
    }

    setPlayerSide(side);
    setScore(prev => prev + 1);
    setEnergy(prev => Math.min(100, prev + 8));
    energyRef.current = Math.min(100, energyRef.current + 8);
    
    if (score % 2 === 0) {
      setBranches(prev => [
        ...prev.slice(-20),
        {
          id: Date.now() + Math.random(),
          side: Math.random() > 0.5 ? Side.LEFT : Side.RIGHT,
          heightOffset: (score + 15) * 50,
        }
      ]);
    }
  }, [gameState, branches, score, highScore]);

  // Energy depletion and collision check loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const interval = setInterval(() => {
      // Energy depletes faster as you go higher
      const depletionRate = 0.5 + (score / 100);
      energyRef.current = Math.max(0, energyRef.current - depletionRate);
      setEnergy(energyRef.current);

      if (energyRef.current <= 0) {
        gameOver();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [gameState, score]);

  // Handle keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleClimb(Side.LEFT);
      if (e.key === 'ArrowRight') handleClimb(Side.RIGHT);
      if (e.key === ' ' || e.key === 'Enter') {
        if (gameState === 'START' || gameState === 'GAME_OVER') startGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleClimb]);

  return (
    <motion.div 
      animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
      className="relative w-full h-screen bg-[#1a2e1a] overflow-hidden font-sans select-none text-white"
    >
      {/* Background Leaves/Sky */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 w-full h-full bg-gradient-to-b from-[#2d4d2d] to-[#1a2e1a]" />
      </div>

      {/* Game World */}
      <div className="absolute inset-0 flex justify-center items-end pb-20">
        <div className="relative h-full w-full max-w-md flex justify-center">
          
          {/* Tree Trunk */}
          <div 
            className="absolute bottom-0 h-[200%] bg-[#42281a] shadow-xl border-x-4 border-[#2d1b11] z-10"
            style={{ width: TREE_WIDTH }}
          >
            {/* Texture/Knots */}
            {[...Array(20)].map((_, i) => (
              <div 
                key={i} 
                className="absolute w-4 h-8 bg-[#2d1b11] opacity-20 rounded-full"
                style={{ 
                  top: `${i * 15}%`, 
                  left: i % 2 === 0 ? '10%' : '60%',
                  transform: `scale(${0.5 + Math.random()})`
                }}
              />
            ))}
          </div>

          {/* Branches */}
          <AnimatePresence>
            {branches.map((branch) => {
              const relativePos = branch.heightOffset - (score * 50);
              // Only render branches within view
              if (relativePos < -200 || relativePos > 1000) return null;

              return (
                <motion.div
                  key={branch.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={`absolute z-20 h-8 flex items-center ${branch.side === Side.LEFT ? 'right-[calc(50%+40px)] flex-row-reverse' : 'left-[calc(50%+40px)]'}`}
                  style={{ bottom: 200 + relativePos }}
                >
                  {/* Branch Main */}
                  <div className={`h-6 bg-[#42281a] border-y-2 border-[#2d1b11] relative ${branch.side === Side.LEFT ? 'w-32 rounded-l-full' : 'w-32 rounded-r-full'}`}>
                    {/* Leaves on branch */}
                    <div className={`absolute top-[-10px] w-full flex justify-around ${branch.side === Side.LEFT ? 'right-0' : 'left-0'}`}>
                      <TreePine className="text-[#2d4d2d] w-10 h-10 -rotate-12 fill-current" />
                      <TreePine className="text-[#3a633a] w-8 h-8 rotate-45 fill-current" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Player (The Man) */}
          <motion.div
            className="absolute z-30 pointer-events-none"
            animate={{ 
              x: playerSide === Side.LEFT ? -70 : 70,
              bottom: 200,
              rotate: playerSide === Side.LEFT ? -5 : 5
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <div className="relative group">
              {/* Man Representation */}
              <div className="w-16 h-20 bg-[#f4a460] rounded-xl flex items-center justify-center border-4 border-[#8b4513] shadow-lg">
                 {/* Face */}
                 <div className="flex flex-col items-center">
                    <div className="flex space-x-2">
                       <div className="w-2 h-2 bg-black rounded-full" />
                       <div className="w-2 h-2 bg-black rounded-full" />
                    </div>
                    <div className="w-6 h-2 bg-[#8b4513] rounded-full mt-2" />
                 </div>
              </div>
              {/* Climbing Arms/Legs effect */}
              <motion.div 
                className="absolute inset-x-[-10px] top-4 h-2 bg-[#d2691e]" 
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
              />
              <motion.div 
                className="absolute inset-x-[-10px] bottom-4 h-2 bg-[#d2691e]" 
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none p-6">
        {/* HUD */}
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <div className="text-sm font-medium uppercase tracking-[0.2em] text-[#8fa78f]">Current Height</div>
            <div className="text-5xl font-black tabular-nums tracking-tighter drop-shadow-md">
              {score}<span className="text-xl ml-1 text-[#8fa78f]">m</span>
            </div>
          </div>
          
          <div className="text-right">
            <div className="text-sm font-medium uppercase tracking-[0.2em] text-[#8fa78f]">Personal Best</div>
            <div className="flex items-center justify-end space-x-2 text-2xl font-bold">
               <Trophy className="w-5 h-5 text-yellow-500 fill-current" />
               <span>{highScore}m</span>
            </div>
          </div>
        </div>

        {/* Energy Bar */}
        <div className="mt-8">
           <div className="w-full h-3 bg-black/40 rounded-full border border-white/10 overflow-hidden backdrop-blur-sm">
              <motion.div 
                className={`h-full ${energy < 30 ? 'bg-red-500' : 'bg-[#4ade80]'}`}
                animate={{ width: `${energy}%` }}
                transition={{ type: 'spring', bounce: 0 }}
              />
           </div>
           <div className="flex justify-between mt-1 px-1">
             <span className="text-[10px] font-bold uppercase tracking-widest text-[#8fa78f]">Energy</span>
             {energy < 30 && (
               <motion.span 
                 animate={{ opacity: [1, 0, 1] }} 
                 transition={{ repeat: Infinity, duration: 0.5 }}
                 className="text-[10px] font-bold text-red-400 flex items-center"
               >
                 <TriangleAlert className="w-3 h-3 mr-1" /> CLIMB FASTER!
               </motion.span>
             )}
           </div>
        </div>
      </div>

      {/* Controls Area */}
      <div className="absolute inset-x-0 bottom-0 p-8 flex justify-between space-x-4 pointer-events-auto">
        <button 
          onPointerDown={(e) => {
            e.preventDefault();
            handleClimb(Side.LEFT);
          }}
          className="flex-1 h-32 bg-white/5 hover:bg-white/10 active:bg-white/20 rounded-3xl border-2 border-white/10 flex items-center justify-center transition-all focus:outline-none touch-none"
        >
          <ChevronLeft className="w-12 h-12 text-[#8fa78f]" />
        </button>
        <button 
          onPointerDown={(e) => {
            e.preventDefault();
            handleClimb(Side.RIGHT);
          }}
          className="flex-1 h-32 bg-white/5 hover:bg-white/10 active:bg-white/20 rounded-3xl border-2 border-white/10 flex items-center justify-center transition-all focus:outline-none touch-none"
        >
          <ChevronRight className="w-12 h-12 text-[#8fa78f]" />
        </button>
      </div>

      {/* Screens */}
      <AnimatePresence>
        {gameState === 'START' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-[#1a2e1a]/95 flex flex-col items-center justify-center p-8 text-center backdrop-blur-md"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="space-y-8"
            >
              <div className="relative inline-block">
                <TreePine className="w-24 h-24 text-[#4ade80] mb-4" />
                <motion.div 
                  animate={{ scale: [1, 1.2, 1] }} 
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-500 rounded-full border-4 border-[#1a2e1a]" 
                />
              </div>
              <div>
                <h1 className="text-6xl font-black mb-2 tracking-tighter">TREE CLIMBER</h1>
                <p className="text-[#8fa78f] max-w-sm mx-auto leading-relaxed">
                  Climb as high as you can! Use left and right arrows or buttons to switch sides and avoid branches.
                </p>
              </div>
              
              <button 
                onClick={startGame}
                className="group relative px-12 py-4 bg-[#4ade80] text-[#1a2e1a] rounded-full font-black text-xl hover:scale-105 active:scale-95 transition-all flex items-center space-x-3 mx-auto"
              >
                <Play className="w-6 h-6 fill-current" />
                <span>START CLIMBING</span>
              </button>
              
              <div className="pt-8 grid grid-cols-2 gap-4 text-sm font-bold uppercase tracking-widest text-[#8fa78f]">
                 <div className="flex flex-col items-center space-y-2">
                    <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex space-x-2">
                       <kbd className="px-2 py-1 bg-white/10 rounded">←</kbd>
                       <kbd className="px-2 py-1 bg-white/10 rounded">→</kbd>
                    </div>
                    <span>Switch Side</span>
                 </div>
                 <div className="flex flex-col items-center space-y-2">
                    <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                       <kbd className="px-2 py-1 bg-white/10 rounded">SPACE</kbd>
                    </div>
                    <span>Quick Start</span>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {gameState === 'GAME_OVER' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-red-950/95 flex flex-col items-center justify-center p-8 text-center backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="space-y-6"
            >
              <div className="p-4 bg-white/10 rounded-full inline-block mb-4">
                 <TriangleAlert className="w-16 h-16 text-white" />
              </div>
              
              <div>
                <h2 className="text-5xl font-black mb-1 tracking-tighter">GAME OVER</h2>
                <p className="text-red-300 font-medium">You hit a branch!</p>
              </div>

              <div className="bg-black/20 p-8 rounded-3xl border border-white/10 space-y-4">
                 <div>
                    <div className="text-xs uppercase tracking-[0.3em] text-red-300 mb-1">Final Score</div>
                    <div className="text-7xl font-black tracking-tighter">{score}m</div>
                 </div>
                 {score >= highScore && score > 0 && (
                   <motion.div 
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className="text-yellow-400 font-bold text-sm uppercase tracking-widest pt-2"
                   >
                     New Personal Best!
                   </motion.div>
                 )}
              </div>
              
              <div className="flex flex-col space-y-4 pt-4">
                <button 
                  onClick={startGame}
                  className="px-12 py-4 bg-white text-red-950 rounded-full font-black text-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center space-x-3"
                >
                  <RotateCcw className="w-6 h-6" />
                  <span>TRY AGAIN</span>
                </button>
                <button 
                  onClick={() => setGameState('START')}
                  className="px-12 py-4 border-2 border-white/20 text-white rounded-full font-black text-lg hover:bg-white/10 active:scale-95 transition-all"
                >
                  MAIN MENU
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}


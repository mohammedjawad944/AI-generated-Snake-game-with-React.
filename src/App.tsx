import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Trophy, Gamepad2, Music } from 'lucide-react';

// --- Constants & Types ---
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 1, y: 0 };
const GAME_SPEED = 70;

type Point = { x: number; y: number };

const TRACKS = [
  { id: 1, title: 'SIGNAL_01.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'SIGNAL_02.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'SIGNAL_03.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

// --- Hooks ---
function useSnakeGame() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 15, y: 10 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const directionRef = useRef(INITIAL_DIRECTION);
  const lastMoveDirectionRef = useRef(INITIAL_DIRECTION);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = useCallback(() => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    lastMoveDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setFood(generateFood(INITIAL_SNAKE));
  }, [generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver) {
        if (e.key === ' ') {
          resetGame();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastMoveDirectionRef.current.y === 0) {
            directionRef.current = { x: 0, y: -1 };
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastMoveDirectionRef.current.y === 0) {
            directionRef.current = { x: 0, y: 1 };
          }
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastMoveDirectionRef.current.x === 0) {
            directionRef.current = { x: -1, y: 0 };
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastMoveDirectionRef.current.x === 0) {
            directionRef.current = { x: 1, y: 0 };
          }
          break;
        case ' ':
          setIsPaused(p => !p);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, resetGame]);

  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        lastMoveDirectionRef.current = directionRef.current;
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y,
        };

        // Check collision with walls
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check collision with self
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(intervalId);
  }, [food, gameOver, isPaused, generateFood]);

  return { snake, food, score, gameOver, isPaused, resetGame };
}

// --- Components ---
const SnakeCanvas = ({ snake, food, gameOver, isPaused }: { snake: Point[], food: Point, gameOver: boolean, isPaused: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas with slight transparency to create a motion trail effect
    ctx.fillStyle = 'rgba(5, 5, 5, 0.3)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid (drawn after clear to stay visible but subtle)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_SIZE, i);
      ctx.stroke();
    }

    // Draw food with a pulsing glow
    const pulse = Math.sin(Date.now() / 200) * 5 + 15;
    ctx.shadowBlur = pulse;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2 - 2,
      0,
      2 * Math.PI
    );
    ctx.fill();

    // Draw snake with glowing trail effect
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      const opacity = Math.max(0.2, 1 - (index / snake.length) * 0.5);
      
      ctx.shadowBlur = isHead ? 20 : 10;
      ctx.shadowColor = isHead ? '#00ffff' : '#ff00ff';
      ctx.fillStyle = isHead ? '#00ffff' : `rgba(255, 0, 255, ${opacity})`;
      
      // Slightly taper the tail
      const sizeOffset = isHead ? 1 : 1 + (index / snake.length) * 2;
      
      ctx.fillRect(
        segment.x * CELL_SIZE + sizeOffset,
        segment.y * CELL_SIZE + sizeOffset,
        CELL_SIZE - (sizeOffset * 2),
        CELL_SIZE - (sizeOffset * 2)
      );
    });

    ctx.shadowBlur = 0;

    if (gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.fillStyle = '#ff00ff';
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ff00ff';
      ctx.font = 'bold 40px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CRITICAL_FAILURE', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 10);
      
      ctx.font = '20px "VT323", monospace';
      ctx.fillStyle = '#00ffff';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ffff';
      ctx.fillText('REBOOT_REQUIRED: [SPACE]', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 30);
    } else if (isPaused) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.fillStyle = '#00ffff';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00ffff';
      ctx.font = 'bold 40px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PROCESS_SUSPENDED', CANVAS_SIZE / 2, CANVAS_SIZE / 2);
    }

  }, [snake, food, gameOver, isPaused]);

  return (
    <div className="relative p-1 bg-magenta border-4 border-cyan shadow-[0_0_50px_rgba(255,0,255,0.5)] tear">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="bg-black block"
        style={{ width: '100%', maxWidth: `${CANVAS_SIZE}px`, height: 'auto', aspectRatio: '1/1' }}
      />
    </div>
  );
};

const MusicPlayer = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(err => console.error("Audio play failed:", err));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    nextTrack();
  };

  return (
    <div className="bg-black border-4 border-magenta p-6 shadow-[0_0_30px_rgba(255,0,255,0.3)] w-full max-w-sm flex flex-col gap-5 tear">
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 bg-cyan flex items-center justify-center shadow-[0_0_20px_rgba(0,255,255,0.6)] ${isPlaying ? 'animate-pulse' : ''}`}>
          <Music className="w-8 h-8 text-black" />
        </div>
        <div className="flex-1 overflow-hidden">
          <h3 className="text-magenta font-digital text-2xl tracking-tighter truncate">
            {currentTrack.title}
          </h3>
          <p className="text-cyan text-sm font-digital uppercase tracking-widest mt-1">
            SIGNAL_STREAM_0{currentTrackIndex + 1}
          </p>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={currentTrack.url}
        onEnded={handleEnded}
        preload="auto"
      />

      <div className="flex items-center justify-center gap-8 mt-4">
        <button onClick={prevTrack} className="text-cyan hover:text-magenta transition-all hover:scale-110 drop-shadow-[0_0_12px_rgba(0,255,255,0.8)]">
          <SkipBack className="w-10 h-10" />
        </button>
        <button 
          onClick={togglePlay} 
          className="text-magenta hover:text-cyan transition-all hover:scale-110 drop-shadow-[0_0_15px_rgba(255,0,255,0.9)]"
        >
          {isPlaying ? <Pause className="w-14 h-14" fill="currentColor" /> : <Play className="w-14 h-14" fill="currentColor" />}
        </button>
        <button onClick={nextTrack} className="text-cyan hover:text-magenta transition-all hover:scale-110 drop-shadow-[0_0_12px_rgba(0,255,255,0.8)]">
          <SkipForward className="w-10 h-10" />
        </button>
      </div>

      <div className="flex flex-col gap-2 mt-2">
        <div className="flex justify-between font-digital text-xs text-cyan">
          <span>VOL_MIN</span>
          <span>VOL_MAX</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-full h-4 bg-magenta appearance-none cursor-pointer border-2 border-cyan"
        />
      </div>
    </div>
  );
};

export default function App() {
  const { snake, food, score, gameOver, isPaused } = useSnakeGame();

  return (
    <div className="min-h-screen bg-black text-cyan font-digital overflow-hidden flex flex-col relative">
      {/* Visual Overlays */}
      <div className="scanlines"></div>
      <div className="noise"></div>

      {/* Header */}
      <header className="w-full p-6 flex items-center justify-between relative z-10 border-b-4 border-magenta bg-black">
        <div className="flex items-center gap-4">
          <Gamepad2 className="w-10 h-10 text-cyan drop-shadow-[0_0_15px_rgba(0,255,255,0.8)]" />
          <div className="glitch-wrapper">
            <h1 className="glitch text-6xl" data-text="NEON_SNAKE_V0.1">
              NEON_SNAKE_V0.1
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4 bg-magenta px-6 py-2 border-4 border-cyan shadow-[0_0_20px_rgba(255,0,255,0.5)]">
          <Trophy className="w-8 h-8 text-black" />
          <div className="glitch-wrapper">
            <span className="glitch text-5xl text-black" data-text={score.toString().padStart(4, '0')}>
              {score.toString().padStart(4, '0')}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-16 p-6 relative z-10">
        
        {/* Left: Music Player */}
        <div className="w-full lg:w-auto flex justify-center lg:justify-end order-2 lg:order-1">
          <MusicPlayer />
        </div>

        {/* Center: Game */}
        <div className="flex flex-col items-center gap-8 order-1 lg:order-2">
          <SnakeCanvas snake={snake} food={food} gameOver={gameOver} isPaused={isPaused} />
          
          <div className="flex flex-col items-center gap-4 bg-black border-2 border-cyan p-4 shadow-[0_0_15px_rgba(0,255,255,0.2)]">
            <div className="text-magenta text-lg tracking-[0.2em]">INPUT_PROTOCOLS_ACTIVE</div>
            <div className="flex gap-8 text-xl text-cyan">
              <span className="flex items-center gap-2">[WASD] MOVE</span>
              <span className="flex items-center gap-2">[SPACE] SUSPEND/REBOOT</span>
            </div>
          </div>
        </div>

      </main>

      {/* Footer / Status Bar */}
      <footer className="w-full p-4 border-t-4 border-magenta bg-black relative z-10 flex justify-between items-center text-xs tracking-widest">
        <div>CORE_TEMP: OPTIMAL // MEMORY_ALLOCATION: 98.4%</div>
        <div className="animate-pulse text-magenta">SYSTEM_STATUS: ENCRYPTED</div>
      </footer>
    </div>
  );
}

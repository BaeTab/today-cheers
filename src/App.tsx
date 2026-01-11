import { useState, useRef, useEffect } from 'react';
import { auth, db, storage, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { collection, addDoc, query, where, orderBy, getDocs, Timestamp, limit, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import {
  LogIn, LogOut, Image as ImageIcon, Send, LayoutDashboard,
  History, User as UserIcon, Sparkles, Beer, MapPin,
  Quote, Calendar, MessageCircle, AlertCircle, Trash2,
  Share, PlusSquare, X, Smartphone, Lock, Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

// --- Types ---
interface Memory {
  id: string;
  userId: string;
  userEmail: string;
  walkPhotoUrl: string;
  beerPhotoUrl: string;
  emotion: string;
  bartenderNote: string;
  createdAt: any;
  isTimeCapsule?: boolean;
  unlockAt?: any;
  emotionColor?: string;
  beerCapId?: string;
}

interface Bubble {
  id: number;
  x: number;
  y: number;
  size: number;
}

const ADMIN_EMAIL = 'bhwoo48@gmail.com';

const getUserRank = (count: number) => {
  if (count >= 25) return { name: 'Lounge Master', color: '#ffd700', icon: '👑' };
  if (count >= 10) return { name: 'VVIP Guest', color: '#f59e0b', icon: '💎' };
  if (count >= 3) return { name: 'Regular', color: '#c5a059', icon: '🍸' };
  return { name: 'New Guest', color: '#64748b', icon: '✨' };
};

const CondensationDecorator = () => (
  <div className="water-drops">
    <div className="drop" style={{ top: '15%', left: '10%' }} />
    <div className="drop" style={{ top: '40%', left: '85%' }} />
    <div className="drop drop-large" style={{ top: '25%', left: '70%' }} />
    <div className="drop drop-large drop-drip" style={{ top: '10%', left: '30%' }} />
    <div className="drop" style={{ top: '70%', left: '20%' }} />
    <div className="drop drop-large" style={{ top: '60%', left: '75%' }} />
    <div className="drop drop-drip" style={{ top: '5%', left: '60%', animationDelay: '2s' }} />
    <div className="drop" style={{ top: '85%', left: '50%' }} />
  </div>
);

const BEER_CAPS = {
  classic: { color: '#c5a059', name: 'Classic Gold', icon: '⭐' },
  midnight: { color: '#1e293b', name: 'Midnight Navy', icon: '🌙' },
  nature: { color: '#16a34a', name: 'Emerald Nature', icon: '🌿' },
  heart: { color: '#dc2626', name: 'Lounge Passion', icon: '❤️' },
  ocean: { color: '#2563eb', name: 'Ocean Breeze', icon: '🌊' },
  luxury: { color: '#94a3b8', name: 'Diamond Silver', icon: '💎' },
  sunset: { color: '#f59e0b', name: 'Sunset Glow', icon: '🌇' },
  mystic: { color: '#7c3aed', name: 'Mystic Purple', icon: '🔮' },
  forest: { color: '#064e3b', name: 'Deep Forest', icon: '🌲' },
  cherry: { color: '#be123c', name: 'Cherry Blossom', icon: '🌸' },
  snow: { color: '#94a3b8', name: 'Winter Snow', icon: '❄️' },
  fire: { color: '#ea580c', name: 'Warm Amber', icon: '🔥' }
};

const BeerCap = ({ id, size = 60, showName = false }: { id: string, size?: number, showName?: boolean }) => {
  const cap = BEER_CAPS[id as keyof typeof BEER_CAPS] || BEER_CAPS.classic;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <div style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: `linear-gradient(135deg, ${cap.color}, #000)`,
        border: `3px solid ${cap.color}`,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 5px 15px rgba(0,0,0,0.5), inset 0 0 10px rgba(255,255,255,0.2)`,
        cursor: 'pointer'
      }}>
        {/* Cap Scalloped Edge Effect */}
        {[...Array(12)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            width: '15%',
            height: '100%',
            background: cap.color,
            top: 0,
            left: '42.5%',
            transform: `rotate(${i * 30}deg)`,
            zIndex: -1,
            borderRadius: '2px'
          }} />
        ))}
        <span style={{ fontSize: size * 0.4 }}>{cap.icon}</span>
      </div>
      {showName && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>{cap.name}</span>}
    </div>
  );
};

// --- Sub-Components ---
const MemoryCard = ({ m, idx, isAdmin, currentUserId, onDelete }: { m: Memory, idx: number, isAdmin: boolean, currentUserId?: string, onDelete: (id: string) => void }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const isOwner = currentUserId === m.userId;

  const isLocked = m.isTimeCapsule && m.unlockAt?.toDate() > new Date();

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("이 소중한 추억을 정말 삭제하시겠습니까?")) {
      onDelete(m.id);
    }
  };

  const handleFlip = () => {
    if (isLocked) return;
    setIsFlipped(!isFlipped);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.05 }}
      className={`coaster-card ${isFlipped ? 'flipped' : ''}`}
      onClick={handleFlip}
    >
      <div className="coaster-inner">
        {/* Front Side */}
        <div className="coaster-front">
          <div style={{ position: 'relative', height: '100%' }}>
            {isLocked && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.6)',
                backdropFilter: 'blur(8px)',
                zIndex: 20,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                textAlign: 'center',
                padding: '2rem'
              }}>
                <Lock size={48} style={{ marginBottom: '1.5rem', opacity: 0.8 }} />
                <div style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: '0.5rem' }}>타임캡슐 봉인됨</div>
                <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                  {m.unlockAt.toDate().toLocaleDateString('ko-KR')}에 잠금이 해제됩니다.
                </div>
              </div>
            )}
            <div style={{ display: 'flex', gap: '2px', background: 'rgba(0,0,0,0.2)', height: '100%', position: 'relative' }} className="condensation-glass">
              {m.walkPhotoUrl && <img src={m.walkPhotoUrl} style={{ width: m.beerPhotoUrl ? '50%' : '100%', height: '100%', objectFit: 'cover' }} />}
              {m.beerPhotoUrl && <img src={m.beerPhotoUrl} style={{ width: m.walkPhotoUrl ? '50%' : '100%', height: '100%', objectFit: 'cover' }} />}
              <CondensationDecorator />
              {!m.walkPhotoUrl && !m.beerPhotoUrl && (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  <ImageIcon size={40} opacity={0.2} />
                </div>
              )}
            </div>
            <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
              {(isOwner || isAdmin) && (
                <button
                  onClick={handleDelete}
                  className="glass-card"
                  style={{
                    padding: '0.5rem',
                    borderRadius: '50%',
                    background: 'rgba(239, 68, 68, 0.2)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px'
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {m.beerCapId && (
              <div style={{ position: 'absolute', top: '1.2rem', left: '1.2rem', zIndex: 10, filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.5))' }}>
                <BeerCap id={m.beerCapId} size={40} />
              </div>
            )}

            <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', padding: '2rem', background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                <Calendar size={14} style={{ color: 'rgba(255,255,255,0.7)' }} />
                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>
                  {m.createdAt?.toDate ? m.createdAt.toDate().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '날짜 정보 없음'}
                </span>
                {m.emotionColor && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: m.emotionColor, boxShadow: `0 0 10px ${m.emotionColor}` }} title="Emotion Color" />
                )}
              </div>
              {isAdmin && <div style={{ fontSize: '0.75rem', color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: 600 }}>{m.userEmail}</div>}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div className="stat-tag" style={{ fontSize: '0.65rem', padding: '0.2rem 0.5rem' }}><Sparkles size={10} /> Memory</div>
                <div className="stat-tag" style={{ fontSize: '0.65rem', padding: '0.2rem 0.5rem' }}><Beer size={10} /> Tap to Read</div>
              </div>
            </div>
          </div>
        </div>

        {/* Back Side */}
        <div className="coaster-back">
          <Quote size={40} style={{ opacity: 0.1, marginBottom: '1.5rem', color: 'var(--primary)' }} />
          <p style={{ fontSize: '1.1rem', color: 'white', lineHeight: 1.6, marginBottom: '2rem', fontStyle: 'italic' }}>
            "{m.emotion}"
          </p>
          <div className="divider" style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', marginBottom: '2rem' }} />
          <div style={{ width: '100%' }}>
            <div style={{ fontWeight: 800, color: 'var(--primary)', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
              <MessageCircle size={16} /> Bartender's Note
            </div>
            <p style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.6 }}>{m.bartenderNote}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'lounge' | 'history' | 'admin' | 'collection' | 'constellation' | 'polaroid'>('lounge');

  // Lounge State
  const [walkFile, setWalkFile] = useState<File | null>(null);
  const [beerFile, setBeerFile] = useState<File | null>(null);
  const [walkPreview, setWalkPreview] = useState<string | null>(null);
  const [beerPreview, setBeerPreview] = useState<string | null>(null);
  const [emotion, setEmotion] = useState('');
  const [emotionColor, setEmotionColor] = useState('#c5a059');
  const [isTimeCapsule, setIsTimeCapsule] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [bartenderNote, setBartenderNote] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Data Store
  const [memories, setMemories] = useState<Memory[]>([]);
  const [allMemories, setAllMemories] = useState<Memory[]>([]);

  const walkInputRef = useRef<HTMLInputElement>(null);
  const beerInputRef = useRef<HTMLInputElement>(null);

  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [selectedConstellationMemory, setSelectedConstellationMemory] = useState<Memory | null>(null);

  const handleDeleteMemory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'memories', id));
      if (user) {
        fetchUserMemories(user.uid);
        if (user.email === ADMIN_EMAIL) fetchAllMemories();
      }
    } catch (error) {
      console.error("Delete failed:", error);
      alert("삭제 중 오류가 발생했습니다.");
    }
  };

  useEffect(() => {
    const messages = [
      "누군가 방금 맥주 한 잔을 비웠습니다 🍺",
      "어딘가에서 산책 중인 손님이 있습니다 🌳",
      "누군가 오늘 하루의 감정을 비워냈습니다 ✨",
      "라운지에 새로운 위로가 도착했습니다 👔"
    ];

    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setToastMsg(messages[Math.floor(Math.random() * messages.length)]);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 4000);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Android Install Prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    // iOS Detection
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;

    if (isIos && !isStandalone) {
      setTimeout(() => setShowIosGuide(true), 3000);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBanner(false);
    }
    setDeferredPrompt(null);
  };


  const getEmotionColor = () => {
    if (emotion.length > 50) return 'rgba(236, 72, 153, 0.15)';
    if (emotion.length > 20) return 'rgba(139, 92, 246, 0.15)';
    return 'rgba(255, 215, 0, 0.05)';
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchUserMemories(currentUser.uid);
        if (currentUser.email === ADMIN_EMAIL) fetchAllMemories();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const fetchUserMemories = async (uid: string) => {
    const q = query(collection(db, 'memories'), where('userId', '==', uid), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Memory));
    setMemories(data);
  };

  const fetchAllMemories = async () => {
    const q = query(collection(db, 'memories'), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Memory));
    setAllMemories(data);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'walk' | 'beer') => {
    const file = e.target.files?.[0];
    if (file) {
      const options = { maxSizeMB: 0.5, maxWidthOrHeight: 1200, useWebWorker: true };
      try {
        const compressedFile = await imageCompression(file, options);
        const url = URL.createObjectURL(compressedFile);
        if (type === 'walk') {
          setWalkFile(compressedFile);
          setWalkPreview(url);
        } else {
          setBeerFile(compressedFile);
          setBeerPreview(url);
        }
      } catch (error) {
        console.error("Compression error:", error);
      }
    }
  };

  const createBubbles = () => {
    const newBubbles: Bubble[] = [];
    for (let i = 0; i < 15; i++) {
      newBubbles.push({ id: Math.random(), x: Math.random() * 90 + 5, y: 100, size: Math.random() * 20 + 8 });
    }
    setBubbles(prev => [...prev.slice(-40), ...newBubbles]);
  };

  useEffect(() => {
    let interval: any;
    if (isProcessing) interval = setInterval(createBubbles, 150);
    else setTimeout(() => setBubbles([]), 2000);
    return () => clearInterval(interval);
  }, [isProcessing]);

  const handleSubmit = async () => {
    if (!user) {
      alert("로그인이 필요합니다. 먼저 로그인해주세요.");
      return;
    }
    if (!walkFile && !beerFile) {
      alert("산책 사진이나 맥주 사진 중 최소 한 장은 등록해주세요.");
      return;
    }
    if (!emotion.trim()) {
      alert("지우고 싶은 오늘의 감정을 한 줄이라도 적어주세요.");
      return;
    }

    setIsProcessing(true);
    setBartenderNote(null);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#FFD700', '#FFFFFF', '#facc15']
    });

    try {
      let walkUrl = "";
      let beerUrl = "";

      // Conditional Uploading
      const uploadPromises = [];
      if (walkFile) {
        const walkRef = ref(storage, `memories/${user.uid}/walk_${Date.now()}`);
        uploadPromises.push(uploadBytes(walkRef, walkFile).then(res => getDownloadURL(res.ref)).then(url => walkUrl = url));
      }
      if (beerFile) {
        const beerRef = ref(storage, `memories/${user.uid}/beer_${Date.now()}`);
        uploadPromises.push(uploadBytes(beerRef, beerFile).then(res => getDownloadURL(res.ref)).then(url => beerUrl = url));
      }

      await Promise.all(uploadPromises);

      const notes = [
        "오늘 산책길의 풍경이 시원한 라거와 참 잘 어울리네요. 유독 마음 쓰이는 일이 많았던 하루였겠지만, 이 잔을 비우는 순간만큼은 당신이 세상에서 가장 소중한 주인공입니다.",
        "복잡했던 생각들도 이 거품처럼 금방 사라질 거예요. 당신의 오늘이 맥주의 첫 목넘김처럼 시원하게 마무리되길 바랄게요.",
        "오늘 하루도 타인을 위해 애쓰느라 정말 고생 많으셨어요. 이제는 오직 당신만의 호흡으로 숨 쉬며 편안한 밤 보내시길 바랍니다.",
        "한 걸음 한 걸음 내디뎠던 그 산책길이 당신의 마음을 조금이나마 달래주었기를. 지금 마시는 맥주 한 잔이 그 모든 수고에 대한 최고의 보상이 될 거예요.",
        "심야 바의 조명이 당신의 지친 어깨를 따뜻하게 감싸주길 바랍니다. 오늘 털어놓은 그 마음, 제가 이 잔과 함께 모두 씻어내 드릴게요.",
        "맥주 잔에 맺힌 이슬처럼, 당신의 걱정들도 자연스럽게 녹아내려 사라지길. 당신은 충분히 잘 해내고 있고, 또 충분히 사랑스러운 사람입니다.",
        "산책길에서 마주친 작은 꽃 하나처럼, 당신의 내일도 뜻밖의 기쁨으로 가득하길 빌어요. 오늘은 그저 이 시원함에만 집중하세요.",
        "오늘 유독 길게 느껴졌던 시간이 이 맥주 한 잔으로 부드럽게 매듭지어지길 바랍니다. 당신의 밤이 별보다 더 평온했으면 좋겠습니다.",
        "타인의 시선에 맞추느라 소홀했던 '나'를 만나는 시간. 이 거품의 부드러움만큼이나 당신 자신에게도 너그러운 밤이 되길 바랍니다.",
        "오늘을 버텨낸 당신의 인내심에 경의를 표합니다. 쌉싸름한 맥주 뒤에 오는 깔끔한 끝맛처럼, 당신의 일주일도 끝내 상쾌하게 마무리될 거예요.",
        "어둠이 깊을수록 별은 더 밝게 빛나는 법이죠. 오늘 당신의 우울함이 내일 더 큰 빛으로 돌아오리라 믿어 의심치 않습니다. 힘내세요.",
        "때로는 아무것도 하지 않아도 괜찮습니다. 그저 숨 쉬고, 걷고, 이렇게 한 잔 즐기는 것만으로도 당신은 이미 훌륭한 하루를 보낸 것이니까요.",
        "당신이 적어준 고단함들을 거품 속에 가두어 멀리 날려 보냈습니다. 이제 당신의 마음 공간에는 평온함만 가득 채우시길.",
        "노을 아래 걷던 그 마음을 제가 기억할게요. 세상이 당신을 몰라줘도, 여기 이 공간과 이 맥주는 당신의 편입니다.",
        "차가운 맥주가 목을 타고 넘어갈 때, 당신 안에 맺혀있던 응어리들도 함께 씻겨 내려가길 바랍니다. 참 고생 많으셨습니다.",
        "오늘 당신의 발걸음이 머물렀던 그곳의 공기를 기억하세요. 당신이 버텨낸 오늘 하루는 충분히 가치 있었습니다. 이 잔에 모든 피로를 흘려보내세요.",
        "누군가의 기대에 부응하느라 조금은 숨가빴을 당신에게, 이 시원한 목넘김이 잠시나마 자유를 선물했으면 좋겠습니다.",
        "오늘 하루, 스스로에게 '고생했다'는 말을 몇 번이나 해주셨나요? 당신은 타인에게는 관대하면서 왜 자신에게는 그토록 엄격했나요. 이 밤만큼은 스스로를 마음껏 칭찬해 주세요.",
        "비워낸 잔만큼 당신의 근심도 덜어졌기를 바랍니다. 당신의 내일은 오늘보다 조금 더 가볍고, 조금 더 따뜻할 거예요.",
        "세상의 소음에서 벗어나 오직 당신의 심장 소리에 귀 기울이는 시간. 이 맥주의 쌉싸름함이 당신의 단단한 내일을 응원할 것입니다.",
        "완벽하지 않아도 괜찮습니다. 오늘 산책하며 마주한 흔들리는 풀잎처럼, 우리 삶도 흔들리며 피어나는 것이니까요. 참 잘 살아내셨습니다.",
        "남들은 모르는 당신만의 치열한 하루를 제가 알고 있습니다. 말하지 않아도 느껴지는 그 무게감을 이 거품이 부드럽게 감싸 안아줄 거예요.",
        "달그락거리는 얼음 소리처럼 당신의 걱정들도 경쾌하게 부서지길 바랍니다. 당신은 충분히 빛나고 있고, 앞으로 더 빛날 사람입니다.",
        "어둠이 깔린 창밖을 보며 마시는 이 한 잔이 당신에게 작은 쉼표가 되길. 마침표가 아닌 쉼표이기에 당신의 이야기는 더 아름답게 이어질 것입니다.",
        "오늘따라 유독 길게 느껴졌던 퇴근길, 그 끝에 기다리는 이 시원함이 당신을 다시 웃게 만들었으면 좋겠습니다. 당신의 미소는 무엇보다 아름답습니다.",
        "모든 짐을 혼자 짊어지려 하지 마세요. 여기 잠시 내려두고 가셔도 좋습니다. 내일 아침엔 한결 가벼워진 어깨로 기지개를 켤 수 있을 거예요.",
        "당신의 눈동자에 비친 오늘 하루의 노고에 경의를 표합니다. 이 차가운 맥주가 당신의 지친 영혼에 활력을 채워주길 바랍니다.",
        "때로는 침묵 속에서의 한 잔이 수만 마디 말보다 더 깊은 위로가 되기도 하죠. 지금 이 순간, 당신이 느끼는 평온함이 영원했으면 좋겠습니다.",
        "바람에 실려 온 오늘의 고단함을 제가 모두 낚아챘습니다. 당신의 밤하늘엔 이제 평화로운 별빛만 가득할 거예요. 편안히 쉬세요.",
        "맥주 거품이 입가에 닿는 그 부드러움처럼, 세상이 당신에게 조금 더 다정해지기를 진심으로 기도합니다. 당신은 그럴 자격이 충분합니다."
      ];
      const note = notes[Math.floor(Math.random() * notes.length)];

      const docData = {
        userId: user.uid,
        userEmail: user.email,
        walkPhotoUrl: walkUrl,
        beerPhotoUrl: beerUrl,
        emotion,
        bartenderNote: note,
        isTimeCapsule,
        unlockAt: isTimeCapsule ? Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)) : null,
        emotionColor,
        beerCapId: Object.keys(BEER_CAPS)[Math.floor(Math.random() * Object.keys(BEER_CAPS).length)],
        createdAt: Timestamp.now()
      };

      await addDoc(collection(db, 'memories'), docData);

      setTimeout(() => {
        setBartenderNote(note);
        setEmotion('');
        setEmotionColor('#c5a059');
        setIsTimeCapsule(false);
        setWalkPreview(null);
        setBeerPreview(null);
        setWalkFile(null);
        setBeerFile(null);
        setIsProcessing(false);
        fetchUserMemories(user.uid);
        if (user.email === ADMIN_EMAIL) fetchAllMemories();
      }, 2500);

    } catch (error) {
      console.error("Saving failure:", error);
      setIsProcessing(false);
      alert("저장 중 오류가 발생했습니다.");
    }
  };

  const renderLounge = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="grid-2"
      style={{ flexGrow: 1 }}
    >
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontWeight: 700, fontSize: '1.4rem', color: 'white', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Sparkles size={24} className="floating" style={{ color: '#ffd700' }} /> 시선과 한 잔의 페어링
          </h3>
          <div className="stat-tag">
            <Calendar size={14} /> Today's Record
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`photo-slot ${walkPreview ? 'condensation-glass' : ''}`}
            onClick={() => walkInputRef.current?.click()}
            style={{ boxShadow: '0 10px 20px rgba(0,0,0,0.2)' }}
          >
            {walkPreview ? (
              <>
                <img src={walkPreview} className="photo-preview" alt="Walk" />
                <CondensationDecorator />
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🌳</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>산책 중의 풍경</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>오늘 나를 멈추게 한 순간</div>
              </div>
            )}
            <input type="file" ref={walkInputRef} hidden onChange={(e) => handlePhotoUpload(e, 'walk')} accept="image/*" />
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`photo-slot ${beerPreview ? 'condensation-glass' : ''}`}
            onClick={() => beerInputRef.current?.click()}
            style={{ boxShadow: '0 10px 20px rgba(0,0,0,0.2)' }}
          >
            {beerPreview ? (
              <>
                <img src={beerPreview} className="photo-preview" alt="Beer" />
                <CondensationDecorator />
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🍺</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>지금의 맥주</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>나를 위로해줄 한 잔</div>
              </div>
            )}
            <input type="file" ref={beerInputRef} hidden onChange={(e) => handlePhotoUpload(e, 'beer')} accept="image/*" />
          </motion.div>
        </div>
      </section>

      <section style={{ position: 'relative' }}>
        <h3 style={{ marginBottom: '1.5rem', fontWeight: 700, fontSize: '1.4rem', color: 'white', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <MessageCircle size={24} style={{ color: 'var(--secondary)' }} /> 마음 비워내기
        </h3>
        <div
          className="glass-card"
          style={{
            padding: '2rem',
            background: getEmotionColor(),
            border: '1px solid rgba(255,255,255,0.08)',
            position: 'relative',
            overflow: 'hidden',
            transition: 'background 0.5s ease'
          }}
        >
          {/* Beer Filling Animation Overlay */}
          <div className="beer-fill-container" style={{ opacity: isProcessing ? 1 : 0 }}>
            <div className="beer-liquid" style={{ height: isProcessing ? '100%' : '0%' }}>
              <div className="beer-foam" />
              <div className="beer-wave" />
              {isProcessing && [...Array(15)].map((_, i) => (
                <div
                  key={i}
                  className="beer-bubble"
                  style={{
                    left: `${Math.random() * 100}%`,
                    width: `${Math.random() * 8 + 4}px`,
                    height: `${Math.random() * 8 + 4}px`,
                    animationDelay: `${Math.random() * 2}s`,
                    animationDuration: `${Math.random() * 2 + 1}s`
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1.2rem', padding: '0 0.5rem' }}>
            {[
              { color: '#c5a059', label: 'Classic' },
              { color: '#2563eb', label: 'Blue' },
              { color: '#dc2626', label: 'Red' },
              { color: '#16a34a', label: 'Green' },
              { color: '#9333ea', label: 'Purple' }
            ].map(chip => (
              <motion.div
                key={chip.color}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setEmotionColor(chip.color)}
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: chip.color,
                  cursor: 'pointer',
                  border: emotionColor === chip.color ? '2px solid white' : '2px solid transparent',
                  boxShadow: emotionColor === chip.color ? `0 0 15px ${chip.color}` : 'none',
                  transition: 'all 0.3s ease'
                }}
                title={chip.label}
              />
            ))}
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '0.5rem', alignSelf: 'center' }}>오늘의 감정 색채</span>
          </div>

          <textarea
            className={`emotion-input ${isProcessing ? 'shaking' : ''}`}
            rows={7}
            placeholder="오늘 당신을 지치게 한 일들이 있나요? 여기에 적고 거품과 함께 털어버리세요..."
            value={emotion}
            onChange={(e) => setEmotion(e.target.value)}
            disabled={isProcessing}
            style={{ background: 'rgba(0,0,0,0.3)', border: 'none', borderRadius: '12px', fontSize: '1.05rem', lineHeight: 1.6, position: 'relative', zIndex: 5 }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem', color: isTimeCapsule ? 'var(--primary)' : 'var(--text-muted)', fontSize: '0.9rem', cursor: 'pointer', userSelect: 'none' }} onClick={() => setIsTimeCapsule(!isTimeCapsule)}>
            <div style={{
              width: '40px',
              height: '24px',
              background: isTimeCapsule ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
              borderRadius: '20px',
              position: 'relative',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}>
              <div style={{
                position: 'absolute',
                top: '2px',
                left: isTimeCapsule ? '18px' : '2px',
                width: '20px',
                height: '20px',
                background: 'white',
                borderRadius: '50%',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
              }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Lock size={14} /> 타임캡슐로 봉인하기 (30일 뒤 공개)
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="btn-primary glow-btn"
            style={{ width: '100%', padding: '1.2rem', fontSize: '1.1rem', letterSpacing: '1px', position: 'relative', zIndex: 5 }}
            onClick={handleSubmit}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', justifyContent: 'center', width: '100%' }}>
                <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>⏳</motion.span>
                깨끗하게 비워내는 중...
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', justifyContent: 'center', width: '100%', fontWeight: 800 }}>
                <Send size={18} /> {user ? '감정 분리수거 시작하기' : '로그인 후 시작하기'}
              </span>
            )}
          </motion.button>

          <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6 }}>
            <AnimatePresence>
              {bubbles.map(b => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, scale: 0.5, y: 0 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 1.5], y: -300 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2, ease: "easeOut" }}
                  className="bubble"
                  style={{ left: `${b.x}%`, width: `${b.size}px`, height: `${b.size}px` }}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
        {!user && (
          <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--secondary)', fontSize: '0.85rem', justifyContent: 'center' }}>
            <AlertCircle size={14} /> 로그인을 해야 감정을 비워낼 수 있습니다.
          </div>
        )}
      </section>
    </motion.div>
  );

  const renderHistory = (data: Memory[], isAdmin: boolean = false) => {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '3rem' }}>
        {data.map((m, idx) => (
          <MemoryCard
            key={m.id}
            m={m}
            idx={idx}
            isAdmin={isAdmin}
            currentUserId={user?.uid}
            onDelete={handleDeleteMemory}
          />
        ))}
        {data.length === 0 && (
          <div style={{ textAlign: 'center', gridColumn: '1/-1', padding: '8rem 2rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.3 }}>🏮</div>
            <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>아직 기록된 추억이 없습니다.</div>
            <button onClick={() => setView('lounge')} className="btn-primary" style={{ marginTop: '2rem', background: 'none', border: '1px solid var(--primary)', color: 'var(--primary)', borderRadius: '50px', display: 'inline-flex', justifyContent: 'center' }}>라운지로 돌아가기</button>
          </div>
        )}
      </div>
    );
  };

  const renderCollection = () => {
    const collectedIds = Array.from(new Set(memories.map(m => m.beerCapId).filter(Boolean)));

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center' }}
      >
        <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', padding: '3rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--primary)' }}>
            <Sparkles size={24} style={{ marginRight: '0.8rem' }} /> 병뚜껑 도감
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>오늘의 감정을 비워내고 획득한 나만의 컬렉션입니다.</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '3rem', justifyContent: 'center' }}>
            {Object.keys(BEER_CAPS).map(id => {
              const isCollected = collectedIds.includes(id);
              return (
                <div key={id} style={{ opacity: isCollected ? 1 : 0.2, filter: isCollected ? 'none' : 'grayscale(1)', transition: 'all 0.5s' }}>
                  <BeerCap id={id} size={80} showName />
                  {!isCollected && <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>?????</div>}
                </div>
              );
            })}
          </div>

          <button onClick={() => setView('lounge')} className="btn-primary" style={{ marginTop: '4rem' }}>
            새로운 뚜껑 찾으러 가기
          </button>
        </div>
      </motion.div>
    );
  };

  const renderConstellation = () => {
    return (
      <div style={{ position: 'relative', width: '100%', height: '70vh', overflow: 'hidden', background: 'rgba(0,0,0,0.2)', borderRadius: '32px', border: '1px solid var(--glass-border)' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.3, background: 'radial-gradient(circle at center, var(--primary) 0%, transparent 70%)', filter: 'blur(100px)' }} />

        {memories.map((m, idx) => {
          // Deterministic random positions based on ID
          const seed = m.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
          const top = (seed % 80) + 10;
          const left = ((seed * 1.5) % 80) + 10;
          const size = (seed % 15) + 5;

          return (
            <motion.div
              key={m.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: idx * 0.05, type: 'spring' }}
              whileHover={{ scale: 1.5, zIndex: 100 }}
              onClick={() => setSelectedConstellationMemory(m)}
              style={{
                position: 'absolute',
                top: `${top}%`,
                left: `${left}%`,
                width: `${size}px`,
                height: `${size}px`,
                background: m.emotionColor || 'white',
                borderRadius: '50%',
                boxShadow: `0 0 ${size * 2}px ${m.emotionColor || 'white'}`,
                cursor: 'pointer'
              }}
            >
              <div style={{
                position: 'absolute',
                inset: -size,
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '50%',
                animation: `pulse ${2 + (seed % 3)}s infinite alternate`
              }} />
            </motion.div>
          );
        })}

        <AnimatePresence>
          {selectedConstellationMemory && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, x: '-50%', y: '-50%' }}
              animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
              exit={{ opacity: 0, scale: 0.9, x: '-50%', y: '-50%' }}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                zIndex: 200,
                width: '320px',
                pointerEvents: 'auto'
              }}
            >
              <div className="glass-card" style={{ padding: '1.5rem', border: `2px solid ${selectedConstellationMemory.emotionColor}` }}>
                <button
                  onClick={() => setSelectedConstellationMemory(null)}
                  style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.8rem' }}>
                  {selectedConstellationMemory.createdAt?.toDate?.().toLocaleDateString()}
                </div>
                <p style={{ fontSize: '1rem', marginBottom: '1.5rem', lineHeight: 1.4 }}>"{selectedConstellationMemory.emotion}"</p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => { setView('history'); setSelectedConstellationMemory(null); }} className="btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}>상세보기</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {memories.length === 0 && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.5 }}>
            <Star size={48} style={{ marginBottom: '1rem' }} />
            <p>아직 밤하늘에 별이 없습니다.</p>
          </div>
        )}

        <div style={{ position: 'absolute', bottom: '2rem', left: '2rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          별을 클릭하여 그날의 조각을 확인하세요
        </div>
      </div>
    );
  };

  const renderPolaroidGallery = () => {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="polaroid-gallery"
      >
        {memories.map((m) => {
          // Deterministic random rotation based on ID
          const seed = m.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
          const rotation = (seed % 12) - 6; // -6 to 6 degrees

          return (
            <motion.div
              key={m.id}
              initial={{ scale: 0.8, opacity: 0, rotate: rotation }}
              animate={{ scale: 1, opacity: 1, rotate: rotation }}
              whileHover={{ scale: 1.05, rotate: 0, zIndex: 10 }}
              className="polaroid-item"
              onClick={() => setView('history')}
            >
              <img
                src={m.beerPhotoUrl || m.walkPhotoUrl || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400&q=80'}
                className="polaroid-image"
                alt="Memory"
              />
              <div className="polaroid-caption">
                {m.createdAt?.toDate?.().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              {m.beerCapId && (
                <div style={{ position: 'absolute', top: '-10px', right: '-10px', transform: 'scale(0.6)' }}>
                  <BeerCap id={m.beerCapId} size={30} />
                </div>
              )}
            </motion.div>
          );
        })}
        {memories.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '5rem', color: 'var(--text-muted)' }}>
            <ImageIcon size={64} style={{ marginBottom: '1.5rem', opacity: 0.2 }} />
            <p>전시할 수 있는 추억 사진이 아직 없습니다.</p>
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>

      <div
        className="flicker-light"
        style={{
          background: `radial-gradient(circle, ${emotionColor}15 0%, transparent 70%)`
        }}
      />

      {/* PWA Android Install Banner */}
      <AnimatePresence>
        {showInstallBanner && (
          <motion.div
            initial={{ y: 100, x: '-50%' }}
            animate={{ y: 0, x: '-50%' }}
            exit={{ y: 100, x: '-50%' }}
            className="pwa-banner"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <Smartphone size={20} />
              <span>앱으로 더 편하게 즐겨보세요!</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleInstallClick}>설치</button>
              <button
                onClick={() => setShowInstallBanner(false)}
                style={{ background: 'transparent', color: 'var(--bg-darker)', padding: '0.4rem' }}
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PWA iOS Guide */}
      <AnimatePresence>
        {showIosGuide && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, x: '-50%' }}
            className="ios-instructions"
          >
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowIosGuide(false)}
                style={{ position: 'absolute', top: '-0.5rem', right: '-0.5rem', background: 'none', border: 'none', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
              <h4><Smartphone size={18} /> iPhone 앱 설치 방법</h4>
              <div className="ios-step">
                <div className="ios-step-icon"><Share size={14} /></div>
                <span>하단 도구바의 '공유' 버튼을 누릅니다.</span>
              </div>
              <div className="ios-step">
                <div className="ios-step-icon"><PlusSquare size={14} /></div>
                <span>스크롤을 내려 '홈 화면에 추가'를 선택합니다.</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Anonymous Cheers Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            className="cheers-toast"
          >
            <Sparkles size={18} />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="main-nav">
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="nav-links"
        >
          <button
            onClick={() => setView('lounge')}
            className={`nav-btn ${view === 'lounge' ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} /> LOUNGE
          </button>
          {user && (
            <>
              <button
                onClick={() => setView('history')}
                className={`nav-btn ${view === 'history' ? 'active' : ''}`}
              >
                <History size={18} /> MEMORIES
              </button>
              <button
                onClick={() => setView('collection')}
                className={`nav-btn ${view === 'collection' ? 'active' : ''}`}
              >
                <Sparkles size={18} /> COLLECTION
              </button>
              <button
                onClick={() => setView('polaroid')}
                className={`nav-btn ${view === 'polaroid' ? 'active' : ''}`}
              >
                <ImageIcon size={18} /> GALLERY
              </button>
              <button
                onClick={() => setView('constellation')}
                className={`nav-btn ${view === 'constellation' ? 'active' : ''}`}
              >
                <Star size={18} /> GALAXY
              </button>
            </>
          )}
          {user?.email === ADMIN_EMAIL && (
            <button
              onClick={() => setView('admin')}
              className={`nav-btn ${view === 'admin' ? 'active' : ''}`}
              style={{ color: view === 'admin' ? 'var(--secondary)' : undefined }}
            >
              <UserIcon size={18} /> ADMIN
            </button>
          )}
        </motion.div>

        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="nav-user"
        >
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
              <div className="user-info-block">
                <div className="user-name-line">
                  <span style={{ color: getUserRank(memories.length).color }}>{getUserRank(memories.length).icon} {getUserRank(memories.length).name}</span>
                  {user.displayName}
                </div>
                <div className="user-stats-line">{memories.length} Memories Shared</div>
              </div>
              <button
                onClick={handleLogout}
                className="glass-card"
                style={{
                  padding: '0.6rem 0.6rem',
                  borderRadius: '50px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  background: 'rgba(197, 160, 89, 0.15)', /* Gold tint instead of white */
                  border: '1px solid rgba(197, 160, 89, 0.3)',
                  color: 'var(--primary)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button onClick={handleLogin} className="btn-primary glow-btn" style={{ padding: '0.7rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem', borderRadius: '50px', fontWeight: 700, fontSize: '0.9rem' }}>
              <LogIn size={18} /> SIGN IN
            </button>
          )}
        </motion.div>
      </nav>

      <header style={{ textAlign: 'center', marginBottom: view === 'lounge' ? '6rem' : '4rem' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="gradient-text" style={{ fontSize: view === 'lounge' ? '4.5rem' : '3rem', fontWeight: 800, marginBottom: '1.2rem', letterSpacing: '-2px' }}>
              {view === 'lounge' ? 'Midnight Lounge' :
                view === 'history' ? 'Treasured Memories' :
                  view === 'collection' ? 'Beer Cap Collection' :
                    view === 'polaroid' ? 'Polaroid Gallery' :
                      view === 'constellation' ? 'Memory Constellation' :
                        'Curator Dashboard'}
            </h1>
            {view === 'lounge' && (
              <p style={{ color: 'var(--text-muted)', fontSize: '1.25rem', maxWidth: '600px', margin: '0 auto', lineHeight: 1.6, fontWeight: 300 }}>
                지친 하루의 끝, 맥주 한 잔에 서린 당신의 감정을 <span style={{ color: 'var(--primary)', fontWeight: 600 }}>정제</span>하는 시간.
                오직 당신만을 위해 준비된 심야의 은신처입니다.
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </header>

      <main style={{ minHeight: '500px' }}>
        {view === 'lounge' ? renderLounge() :
          view === 'history' ? renderHistory(memories) :
            view === 'collection' ? renderCollection() :
              view === 'polaroid' ? renderPolaroidGallery() :
                view === 'constellation' ? renderConstellation() :
                  renderHistory(allMemories, true)}
      </main>

      <AnimatePresence>
        {view === 'lounge' && bartenderNote && (
          <motion.section
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ marginTop: '5rem' }}
          >
            <div className="glass-card" style={{
              border: '1px solid rgba(139, 92, 246, 0.3)',
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(236, 72, 153, 0.05))',
              padding: '2.5rem',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <Quote size={80} style={{ position: 'absolute', right: '2rem', bottom: '-1rem', opacity: 0.05, transform: 'rotate(180deg)' }} />
              <h4 style={{ color: 'var(--primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.4rem', fontWeight: 800 }}>
                <Beer size={24} /> 바텐더의 따뜻한 쪽지
              </h4>
              <p className="bartender-quote" style={{ fontSize: '1.2rem', color: '#f1f5f9', maxWidth: '800px' }}>
                {bartenderNote}
              </p>
              <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
                <div className="stat-tag"><Sparkles size={14} /> Healing Complete</div>
                <div className="stat-tag"><MapPin size={14} /> Private Shelter</div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <footer style={{ marginTop: '8rem', padding: '4rem 0', borderTop: '1px solid var(--glass-border)', textAlign: 'center', color: 'var(--text-muted)' }}>
        <p style={{ fontSize: '0.95rem', fontWeight: 500, letterSpacing: '1px' }}>&copy; 2026 TODAY CHEERS. ALL RIGHTS RESERVED.</p>
        <p style={{ fontSize: '0.8rem', marginTop: '0.8rem', opacity: 0.6 }}>당신의 가장 솔직한 밤을 응원합니다.</p>
      </footer>
    </div>
  );
}

export default App;

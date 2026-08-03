import React, { useState, useEffect, useMemo } from "react";
import {
  Search, ChevronLeft, X, Plus, Trash2,
  LogOut, Crown, Users, Package, Home,
  Star, Camera, Check, Edit2, ChevronRight,
  Sparkles, Mail, Send, UserPlus
} from "lucide-react";
import { supabase } from "./supabaseClient";

// ════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════
type MainCategory = "일반/미니/중없뽑" | "콜라보/이벤트/한국제작" | "VIP 라운지 현질템" | "접속 보상" | "레벨업 보상" | "룰렛/시즌제/마향" | "상점";
type Category = "스타일" | "악세사리" | "룸" | "행성";
type Grade = "슈퍼레어" | "레어" | "노말";
type ItemStatus = "owned" | "duplicate" | "wishlist";
type NavTab = "browse" | "mypage" | "friends" | "admin";
type LabelColor = "red" | "orange" | "yellow" | "green" | "blue" | "indigo" | "violet";

interface ItemRecord {
  count: number;    // 0–99, 0=미보유, 1=보유, 2+=중복
  wishlist: boolean;
  labels: LabelColor[];
  memo: string;
}

interface Theme {
  id: string; year: number; month: number;
  category: Category; title: string; mainCategory: MainCategory;
  imageUrl?: string; description?: string;
  startDate?: string; endDate?: string;
}
interface Item {
  id: string; themeId: string; name: string;
  imageUrl: string; grade: Grade;
}
interface UserProfile { id: string; nickname: string; miniCode: string; }
interface InquiryMessage {
  id: string; fromId: string; fromNickname: string; fromMiniCode: string;
  content: string; timestamp: number; read: boolean;
}
interface FriendRecord {
  id: string; friendId: string; friendNickname: string; friendMiniCode: string;
  status: "pending" | "accepted"; direction: "sent" | "received";
}
interface GlobalFriendRequest {
  id: string; fromId: string; fromNickname: string; fromMiniCode: string;
  toId: string; toNickname: string; toMiniCode: string;
}

// ════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════
const CATS: Category[] = ["스타일", "악세사리", "룸", "행성"];
const GRADES: Grade[] = ["슈퍼레어", "레어", "노말"];
const YEARS = Array.from({ length: 12 }, (_, i) => 2015 + i);
const MAIN_CATS: MainCategory[] = ["일반/미니/중없뽑","콜라보/이벤트/한국제작","VIP 라운지 현질템","접속 보상","레벨업 보상","룰렛/시즌제/마향","상점"];
const MAIN_CAT_EMOJI: Record<MainCategory, string> = {
  "일반/미니/중없뽑": "👗",
  "콜라보/이벤트/한국제작": "🎭",
  "VIP 라운지 현질템": "👑",
  "접속 보상": "📅",
  "레벨업 보상": "⬆️",
  "룰렛/시즌제/마향": "🎰",
  "상점": "🛍️",
};
const MAIN_CAT_COLOR: Record<MainCategory, string> = {
  "일반/미니/중없뽑": "from-pink-400 to-rose-500",
  "콜라보/이벤트/한국제작": "from-purple-400 to-indigo-500",
  "VIP 라운지 현질템": "from-amber-400 to-orange-500",
  "접속 보상": "from-cyan-400 to-blue-500",
  "레벨업 보상": "from-emerald-400 to-teal-500",
  "룰렛/시즌제/마향": "from-violet-500 to-purple-700",
  "상점": "from-rose-400 to-pink-600",
};
const MONTH_KR = ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"];

const CAT_EMOJI: Record<Category, string> = { 스타일:"👗", 악세사리:"💍", 룸:"🏠", 행성:"🪐" };
const CAT_GRADIENT: Record<Category, string> = {
  스타일: "from-pink-400 to-rose-500",
  악세사리: "from-violet-400 to-purple-600",
  룸: "from-cyan-400 to-blue-500",
  행성: "from-indigo-400 to-violet-700",
};
const CAT_LIGHT: Record<Category, string> = {
  스타일: "bg-pink-50 text-pink-700 border-pink-200",
  악세사리: "bg-violet-50 text-violet-700 border-violet-200",
  룸: "bg-cyan-50 text-cyan-700 border-cyan-200",
  행성: "bg-indigo-50 text-indigo-700 border-indigo-200",
};
const GRADE_BADGE: Record<Grade, string> = {
  슈퍼레어: "bg-amber-50 text-amber-700 border border-amber-300 font-bold",
  레어: "bg-violet-50 text-violet-600 border border-violet-300 font-semibold",
  노말: "bg-gray-50 text-gray-500 border border-gray-200",
};
const GRADE_GLOW: Record<Grade, string> = {
  슈퍼레어: "ring-2 ring-amber-300/50 shadow-amber-100",
  레어: "ring-2 ring-violet-300/50 shadow-violet-100",
  노말: "",
};
const STATUS_META: Record<ItemStatus, { label: string; active: string; inactive: string }> = {
  owned:     { label: "보유중", active: "bg-emerald-500 text-white shadow-sm",   inactive: "bg-gray-100 text-gray-400 hover:bg-emerald-50 hover:text-emerald-600" },
  duplicate: { label: "중복",   active: "bg-orange-400 text-white shadow-sm",    inactive: "bg-gray-100 text-gray-400 hover:bg-orange-50  hover:text-orange-600"  },
  wishlist:  { label: "위시♥",  active: "bg-pink-500 text-white shadow-sm",      inactive: "bg-gray-100 text-gray-400 hover:bg-pink-50   hover:text-pink-600"    },
};
const STATUS_CHIP: Record<ItemStatus, string> = {
  owned:     "bg-emerald-100 text-emerald-700 border border-emerald-200",
  duplicate: "bg-orange-100 text-orange-700 border border-orange-200",
  wishlist:  "bg-pink-100 text-pink-700 border border-pink-200",
};
const LABEL_COLORS: LabelColor[] = ["red","orange","yellow","green","blue","indigo","violet"];
const LABEL_META: Record<LabelColor, { label: string; hex: string }> = {
  red:    { label: "빨강", hex: "#ef4444" },
  orange: { label: "주황", hex: "#f97316" },
  yellow: { label: "노랑", hex: "#eab308" },
  green:  { label: "초록", hex: "#22c55e" },
  blue:   { label: "파랑", hex: "#3b82f6" },
  indigo: { label: "남색", hex: "#6366f1" },
  violet: { label: "보라", hex: "#a855f7" },
};

// ════════════════════════════════════════════════════════
// HELPERS
// ════════════════════════════════════════════════════════
function readLS<T>(key: string, init: T): T {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
  catch { return init; }
}

function useLS<T>(key: string, init: T) {
  const [v, sv] = useState<T>(() => readLS(key, init));
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)); }, [key, v]);
  return [v, sv] as const;
}

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

// 미니코드 → Supabase Auth용 가짜 이메일 (사용자는 이메일을 몰라도 됨)
function miniCodeToEmail(miniCode: string) {
  return `${miniCode.trim().toLowerCase()}@pocketmini.app`;
}

// Supabase 에러 메시지를 한국어로 변환
function authErrorMessage(mode: "login"|"register", message: string): string {
  const m = message.toLowerCase();
  if (mode === "login" && (m.includes("invalid login credentials") || m.includes("invalid"))) {
    return "미니코드 또는 비밀번호가 올바르지 않습니다";
  }
  if (mode === "register" && (m.includes("already registered") || m.includes("already exists") || m.includes("duplicate"))) {
    return "이미 등록된 미니코드입니다";
  }
  if (m.includes("password") && m.includes("6")) {
    return "비밀번호는 최소 6자 이상이어야 합니다";
  }
  return "오류가 발생했습니다: " + message;
}

function getStatus(r?: ItemRecord): ItemStatus | null {
  if (!r) return null;
  if (r.count >= 2) return "duplicate";
  if (r.count === 1) return "owned";
  if (r.wishlist) return "wishlist";
  return null;
}

async function cloudinaryUpload(file: File): Promise<string> {
  const cn = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const up = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cn || !up) throw new Error("Cloudinary 환경변수를 설정해주세요");
  const fd = new FormData();
  fd.append("file", file); fd.append("upload_preset", up);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cn}/image/upload`, {method:"POST",body:fd});
  const d = await r.json();
  if (!d.secure_url) throw new Error(d.error?.message || "업로드 실패");
  return d.secure_url;
}


// ════════════════════════════════════════════════════════
// ITEM CARD
// ════════════════════════════════════════════════════════
function ItemCard({ item, status, onStatus, readOnly = false, category }: {
  item: Item; status: ItemStatus | null;
  onStatus: (s: ItemStatus | null) => void;
  readOnly?: boolean; category: Category;
}) {
  return (
    <div className={`rounded-2xl bg-white border border-border overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 ${GRADE_GLOW[item.grade]}`}>
      <div className="aspect-square bg-gradient-to-br from-purple-50 to-pink-50 relative flex items-center justify-center overflow-hidden">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${CAT_GRADIENT[category]} opacity-20 absolute inset-0`} />
        )}
        <span className={`text-4xl ${item.imageUrl ? "hidden" : "relative z-10 drop-shadow"}`}>
          {CAT_EMOJI[category]}
        </span>
        {status && (
          <div className={`absolute top-1.5 right-1.5 text-[9px] px-1.5 py-0.5 rounded-full font-bold ${STATUS_CHIP[status]}`}>
            {STATUS_META[status].label}
          </div>
        )}
        {item.grade !== "노말" && (
          <div className="absolute top-1.5 left-1.5">
            <Star className={`w-3.5 h-3.5 ${item.grade === "슈퍼레어" ? "fill-amber-400 text-amber-400" : "fill-violet-400 text-violet-400"}`} />
          </div>
        )}
      </div>
      <div className="p-2.5">
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${GRADE_BADGE[item.grade]}`}>
          {item.grade}
        </span>
        <p className="text-xs font-semibold mt-1.5 leading-tight line-clamp-2 text-foreground">{item.name}</p>
        {!readOnly && (
          <div className="flex gap-1 mt-2">
            {(["owned","duplicate","wishlist"] as ItemStatus[]).map(s => (
              <button
                key={s}
                onClick={() => onStatus(status === s ? null : s)}
                className={`flex-1 text-[9px] py-1 rounded-lg transition-all duration-150 ${status === s ? STATUS_META[s].active : STATUS_META[s].inactive}`}
              >
                {STATUS_META[s].label}
              </button>
            ))}
          </div>
        )}
        {readOnly && status && (
          <div className={`mt-2 text-[10px] px-2 py-1 rounded-lg text-center font-semibold ${STATUS_CHIP[status]}`}>
            {STATUS_META[status].label}
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// ONBOARDING
// ════════════════════════════════════════════════════════
function OnboardingView({ onDone, registeredAccounts, onRegister }: {
  onDone: (u: UserProfile) => void;
  registeredAccounts: UserProfile[];
  onRegister: (u: UserProfile) => void;
}) {
  const [mode, setMode] = useState<"login"|"register">("login");
  const [showTerms, setShowTerms] = useState(false);
  const [nick, setNick] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [err, setErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    if (!nick.trim() || !code.trim() || !password) { setErr("닉네임, 미니코드, 비밀번호를 모두 입력해주세요"); return; }
    const c = code.trim();
    setErr(""); setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: miniCodeToEmail(c), password
      });
      if (error) { setErr(authErrorMessage("login", error.message)); return; }
      const uid = data.user?.id;
      if (!uid) { setErr("로그인에 실패했습니다"); return; }
      const { data: profile, error: profileError } = await supabase
        .from("profiles").select("id, nickname, mini_code").eq("id", uid).single();
      if (profileError || !profile) { setErr("프로필 정보를 불러오지 못했습니다"); return; }
      // 등록된 계정은 저장된 id 그대로 사용 (매번 새 id를 만들면 친구 요청 매칭 불가)
      onDone({ id: profile.id, nickname: profile.nickname, miniCode: profile.mini_code });
    } catch (e: any) {
      setErr(authErrorMessage("login", e?.message ?? String(e)));
    } finally {
      setLoading(false);
    }
  }

  async function register() {
    if (!nick.trim() || !code.trim() || !password || !passwordConfirm) { setErr("모든 항목을 입력해주세요"); return; }
    if (password.length < 6) { setErr("비밀번호는 최소 6자 이상이어야 합니다"); return; }
    if (password !== passwordConfirm) { setErr("비밀번호가 일치하지 않습니다"); return; }
    const n = nick.trim(); const c = code.trim();
    setErr(""); setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: miniCodeToEmail(c), password
      });
      if (error) { setErr(authErrorMessage("register", error.message)); return; }
      const uid = data.user?.id;
      if (!uid) { setErr("계정 등록에 실패했습니다"); return; }
      const { error: insertError } = await supabase
        .from("profiles").insert({ id: uid, nickname: n, mini_code: c });
      if (insertError) { setErr(authErrorMessage("register", insertError.message)); return; }
      const newUser: UserProfile = { id: uid, nickname: n, miniCode: c };
      onRegister(newUser);
      setSuccessMsg("계정이 등록되었습니다! 이제 로그인하세요.");
      setNick(""); setCode(""); setPassword(""); setPasswordConfirm(""); setErr("");
      setMode("login");
    } catch (e: any) {
      setErr(authErrorMessage("register", e?.message ?? String(e)));
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === "login";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-accent mx-auto mb-4 flex items-center justify-center shadow-lg shadow-primary/30">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground" style={{fontFamily:"Quicksand,sans-serif"}}>
            agit collection
          </h1>
          <p className="text-sm text-muted-foreground mt-1">아이템 컬렉션을 관리하고 친구와 공유하세요</p>
        </div>

        {/* Mode tabs */}
        <div className="flex gap-1.5 mb-3">
          {[["login","로그인"],["register","계정 등록"]].map(([k,label])=>(
            <button key={k} onClick={()=>{ setMode(k as any); setErr(""); setSuccessMsg(""); setPassword(""); setPasswordConfirm(""); }}
              className={`flex-1 py-2 rounded-2xl text-sm font-bold transition-all ${mode===k?"bg-primary text-white shadow-md":"bg-card border border-border text-muted-foreground hover:text-foreground"}`}
            >{label}</button>
          ))}
        </div>

        <div className="bg-card rounded-3xl p-6 shadow-xl shadow-primary/10 border border-border space-y-4">
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">닉네임</label>
            <input
              className="w-full px-4 py-3 rounded-2xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40 transition"
              placeholder="닉네임을 입력하세요"
              value={nick} onChange={e=>setNick(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&(isLogin?login():register())}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">미니코드 (게임 내 아이디)</label>
            <input
              className="w-full px-4 py-3 rounded-2xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40 transition"
              placeholder="미니코드를 입력하세요"
              value={code} onChange={e=>setCode(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&(isLogin?login():register())}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">비밀번호</label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-2xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40 transition"
              placeholder="비밀번호를 입력하세요 (6자 이상)"
              value={password} onChange={e=>setPassword(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&(isLogin?login():register())}
            />
          </div>
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">비밀번호 확인</label>
              <input
                type="password"
                className="w-full px-4 py-3 rounded-2xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40 transition"
                placeholder="비밀번호를 다시 입력하세요"
                value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&register()}
              />
            </div>
          )}
          {err && <p className="text-xs text-destructive text-center">{err}</p>}
          {successMsg && <p className="text-xs text-emerald-600 text-center font-semibold">{successMsg}</p>}
          <button
            onClick={isLogin ? login : register}
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-primary to-accent text-white font-bold shadow-lg shadow-primary/30 hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading
              ? "처리 중..."
              : isLogin ? <><Sparkles className="w-4 h-4" />시작하기</> : <><UserPlus className="w-4 h-4" />계정 등록</>}
          </button>
        </div>
        <button
          onClick={()=>setShowTerms(true)}
          className="w-full text-center text-xs text-primary/70 hover:text-primary mt-4 underline underline-offset-2 transition"
        >
          이용약관 및 서비스 안내
        </button>
      </div>

      {/* Terms modal */}
      {showTerms && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-end">
          <div className="w-full bg-card rounded-t-3xl shadow-2xl flex flex-col max-h-[88%]">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border shrink-0">
              <h3 className="font-extrabold text-base">이용약관 및 서비스 안내</h3>
              <button onClick={()=>setShowTerms(false)} className="p-1.5 rounded-xl hover:bg-muted transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-sm leading-relaxed">
              <section>
                <h4 className="font-extrabold text-foreground mb-1.5">1. 서비스의 목적 및 비영리 명시</h4>
                <p className="text-muted-foreground text-xs">
                  본 애플리케이션(이하 '본 앱')은 ENSAPIA가 제작 및 배급하는 모바일 게임 '포켓미니'를 즐기는 유저들이 보다 편리하고 즐겁게 서비스를 이용할 수 있도록, 순수한 팬심과 유저 편의를 위해 개발된 비공식 팬메이드 앱입니다.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  본 앱은 광고 게재, 앱 내 결제 등 어떠한 형태로도 수익 창출을 일절 하지 않는 순수 비영리 서비스임을 명시합니다.
                </p>
              </section>
              <section>
                <h4 className="font-extrabold text-foreground mb-1.5">2. 저작권 및 권리 귀속 고지</h4>
                <p className="text-muted-foreground text-xs">
                  본 앱 내에서 사용된 모든 아이템 디자인, 이미지, 캐릭터, UI, 상표 및 관련 리소스의 저작권과 모든 권리는 원작사인 ENSAPIA에 귀속됩니다.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  본 앱은 ENSAPIA의 지식재산권(IP)과 저작권을 침해할 의도가 전혀 없으며, 공식 게임과 개발사의 가치를 존중하려는 의도로 개발되었습니다.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  만약 ENSAPIA의 공식 요청이나 권리 침해 관련 권고가 있을 경우, 본 앱은 즉시 서비스를 수정하거나 중단할 수 있습니다.
                </p>
              </section>
              <section>
                <h4 className="font-extrabold text-foreground mb-1.5">3. 책임의 제한 (면책 조항)</h4>
                <p className="text-muted-foreground text-xs">
                  본 앱은 ENSAPIA에서 공식적으로 운영, 개발, 승인, 또는 보증하는 앱이 아닙니다.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  개발자는 본 앱의 이용으로 인해 이용자에게 발생할 수 있는 데이터 손실, 기기 오류, 또는 기타 유무형의 손해에 대해 어떠한 법적 책임도 지지 않습니다.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  본 앱에서 제공하는 정보나 기능은 공식 게임의 업데이트 상태에 따라 오차가 발생하거나 정상적으로 작동하지 않을 수 있습니다.
                </p>
              </section>
              <section>
                <h4 className="font-extrabold text-foreground mb-1.5">4. 서비스의 변경 및 중단</h4>
                <p className="text-muted-foreground text-xs">
                  본 앱은 개발자의 개인 사정, 유지보수, 또는 ENSAPIA의 요청에 따라 예고 없이 서비스의 전부 또는 일부가 변경되거나 중단될 수 있습니다.
                </p>
              </section>
            </div>
            <div className="px-5 pb-5 pt-2 shrink-0">
              <button onClick={()=>setShowTerms(false)}
                className="w-full py-3 rounded-2xl bg-primary text-white font-bold text-sm hover:opacity-80 transition"
              >확인</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// GAME ITEM CARD (3-col grid style like actual game)
// ════════════════════════════════════════════════════════
function GameItemCard({ item, category, record, onClick }: {
  item: Item; category: Category; record: ItemRecord | undefined; onClick?: ()=>void;
}) {
  const status = getStatus(record);
  const isOwned = (record?.count ?? 0) > 0;
  return (
    <button
      onClick={onClick}
      className={`relative rounded-xl border-2 p-1 text-left w-full transition-all duration-150 hover:scale-105 active:scale-95 ${
        isOwned ? "border-amber-400 bg-amber-50 ring-2 ring-amber-300/60 shadow-md shadow-amber-200/70" : "border-gray-200 bg-gray-50 hover:border-primary/40"
      }`}
    >
      {/* Grade ribbon top-left */}
      {item.grade !== "노말" && (
        <div className={`absolute -top-1.5 -left-1.5 z-10 px-1.5 py-0.5 rounded-lg text-[8px] font-black text-white shadow ${
          item.grade === "슈퍼레어" ? "bg-gradient-to-r from-amber-400 to-orange-500" : "bg-gradient-to-r from-violet-400 to-purple-500"
        }`}>
          {item.grade}
        </div>
      )}
      {/* Image area */}
      <div className={`aspect-square rounded-lg relative flex items-center justify-center overflow-hidden ${
        isOwned ? "bg-amber-100/60" : "bg-white border border-gray-100"
      }`}>
        {item.imageUrl
          ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          : <span className="text-3xl opacity-70">{CAT_EMOJI[category]}</span>
        }
        {/* Status badge top-right */}
        {isOwned && (
          <div className="absolute top-0.5 right-0.5 w-4 h-4 bg-pink-500 rounded-full flex items-center justify-center shadow">
            <Check className="w-2.5 h-2.5 text-white" />
          </div>
        )}
        {status === "wishlist" && (
          <div className="absolute top-0.5 right-0.5 w-4 h-4 bg-pink-300 rounded-full flex items-center justify-center text-white text-[8px] font-bold shadow">
            ♥
          </div>
        )}
      </div>
      {/* Item name */}
      <p className="text-[9px] text-center mt-1 leading-tight line-clamp-2 break-keep px-0.5 text-gray-700 font-medium">{item.name}</p>
      {record?.labels && record.labels.length > 0 && (
        <div className="flex justify-center gap-0.5 mt-0.5">
          {record.labels.map(l => (
            <span key={l} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: LABEL_META[l].hex }} />
          ))}
        </div>
      )}
    </button>
  );
}

// ════════════════════════════════════════════════════════
// ITEM DETAIL MODAL
// ════════════════════════════════════════════════════════
function ItemDetailModal({ item, category, record, onRecord, onClose }: {
  item: Item; category: Category;
  record: ItemRecord; onRecord: (r: ItemRecord) => void; onClose: () => void;
}) {
  const count = record.count;
  const isWish = record.wishlist;
  const labels = record.labels ?? [];
  const memo = record.memo ?? "";

  function setCount(n: number) {
    onRecord({ ...record, count: Math.max(0, Math.min(99, n)) });
  }
  function toggleWish() {
    onRecord({ ...record, wishlist: !isWish });
  }
  function toggleLabel(l: LabelColor) {
    const has = labels.includes(l);
    onRecord({ ...record, labels: has ? labels.filter(x=>x!==l) : [...labels, l] });
  }
  function setMemo(m: string) {
    onRecord({ ...record, memo: m });
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col overflow-hidden">
      {/* Dreamy gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-pink-200 via-blue-400 to-purple-700" />
      {/* Star decorations */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[["top-6 left-6","text-lg"],["top-14 right-8","text-sm"],["top-28 left-14","text-xs"],
          ["top-10 right-20","text-base"],["top-36 right-6","text-xs"],["top-20 left-32","text-sm"]
        ].map(([pos,size],i)=>(
          <div key={i} className={`absolute ${pos} ${size} text-yellow-300 animate-pulse`} style={{animationDelay:`${i*0.4}s`}}>✦</div>
        ))}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-purple-900/80 to-transparent" />
        <div className="absolute -bottom-4 -left-8 w-40 h-24 bg-purple-300/40 rounded-full blur-2xl" />
        <div className="absolute -bottom-4 right-4 w-32 h-20 bg-pink-200/30 rounded-full blur-2xl" />
      </div>

      {/* Close */}
      <button onClick={onClose}
        className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/25 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/40 transition"
      >
        <X className="w-4 h-4 text-white" />
      </button>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center flex-1 px-4 pt-8 pb-6 overflow-y-auto">
        {/* Large item image */}
        <div className="w-full aspect-square rounded-3xl bg-blue-300/20 backdrop-blur-sm border border-white/20 flex items-center justify-center mb-5 shadow-2xl shadow-blue-900/30">
          {item.imageUrl
            ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain rounded-3xl" />
            : <span className="text-7xl drop-shadow-lg">{CAT_EMOJI[category]}</span>
          }
        </div>

        {/* Grade badge + star */}
        <div className="flex items-center gap-2 mb-2">
          {item.grade === "슈퍼레어" && <span className="text-xs px-3 py-1 rounded-full bg-amber-400 text-amber-900 font-black border-2 border-amber-300 shadow-lg">슈퍼레어</span>}
          {item.grade === "레어"     && <span className="text-xs px-3 py-1 rounded-full bg-violet-500 text-white font-bold border-2 border-violet-300 shadow-lg">레어</span>}
          {item.grade === "노말"     && <span className="text-xs px-3 py-1 rounded-full bg-gray-400 text-white font-semibold border-2 border-gray-300">노말</span>}
          <Star className="w-5 h-5 fill-pink-400 text-pink-400 drop-shadow" />
        </div>

        {/* Item name */}
        <h2 className="text-white font-extrabold text-lg text-center leading-tight break-keep mb-4 drop-shadow-md">{item.name}</h2>

        {/* ── Count stepper ── */}
        <p className="text-white/70 text-xs font-semibold mb-2 tracking-wide">현재 보유 갯수</p>
        <div className="flex items-center gap-5 mb-6">
          <button
            onClick={()=>setCount(count-1)} disabled={count===0}
            className="w-10 h-10 rounded-full bg-white/25 border border-white/40 text-white text-2xl font-bold flex items-center justify-center disabled:opacity-30 hover:bg-white/40 active:scale-90 transition-all"
          >−</button>
          <span className="text-white font-black text-4xl w-14 text-center tabular-nums drop-shadow-lg">
            {count}
          </span>
          <button
            onClick={()=>setCount(count+1)} disabled={count===99}
            className="w-10 h-10 rounded-full bg-white/25 border border-white/40 text-white text-2xl font-bold flex items-center justify-center disabled:opacity-30 hover:bg-white/40 active:scale-90 transition-all"
          >+</button>
        </div>

        {/* count label */}
        {count >= 2 && <p className="text-orange-300 text-xs font-bold mb-4 -mt-4">중복 보유 중!</p>}
        {count === 0 && <p className="text-white/50 text-xs mb-4 -mt-4">미보유</p>}
        {count === 1 && <p className="text-emerald-300 text-xs font-bold mb-4 -mt-4">보유 중</p>}

        {/* ── Wishlist button ── */}
        <button onClick={toggleWish}
          className={`flex items-center gap-2 px-7 py-3 rounded-2xl text-sm font-bold border-2 transition-all ${
            isWish
              ? "bg-pink-500 text-white border-pink-300 shadow-lg shadow-pink-500/40"
              : "bg-white/15 text-white/80 border-white/25 hover:bg-white/25"
          }`}
        >
          <span className="text-base">{isWish ? "♥" : "♡"}</span>
          {isWish ? "위시리스트 등록됨" : "위시리스트에 추가"}
        </button>

        {/* ── Label picker ── */}
        <div className="w-full max-w-xs mt-6">
          <p className="text-white/70 text-xs font-semibold mb-2 tracking-wide text-center">라벨</p>
          <div className="flex justify-center gap-2 flex-wrap">
            {LABEL_COLORS.map(l => {
              const active = labels.includes(l);
              return (
                <button key={l} onClick={()=>toggleLabel(l)} title={LABEL_META[l].label}
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                    active ? "border-white scale-110 shadow-lg" : "border-white/30 opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: LABEL_META[l].hex }}
                >
                  {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Memo ── */}
        <div className="w-full max-w-xs mt-5">
          <p className="text-white/70 text-xs font-semibold mb-2 tracking-wide text-center">메모</p>
          <textarea
            className="w-full px-3 py-2 rounded-2xl bg-white/15 border border-white/25 text-white text-xs placeholder-white/40 outline-none focus:bg-white/20 focus:border-white/40 transition resize-none"
            rows={2} maxLength={200}
            placeholder="메모를 입력하세요"
            value={memo}
            onChange={e=>setMemo(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// ADMIN THEME MODAL (add theme directly from browse)
// ════════════════════════════════════════════════════════
function DateSelect({ label, value, onChange }: {
  label: string; value: string; onChange: (v:string)=>void;
}) {
  const [y, m, d] = value ? value.split("-").map(Number) : [2026, 1, 1];
  const days = new Date(y, m, 0).getDate();
  return (
    <div>
      <label className="text-[10px] font-bold text-muted-foreground">{label}</label>
      <div className="flex gap-1 mt-0.5">
        <select className="flex-1 px-1.5 py-2 rounded-xl bg-muted border border-border text-xs outline-none"
          value={y} onChange={e=>onChange(`${e.target.value}-${String(m).padStart(2,"0")}-${String(Math.min(d,new Date(Number(e.target.value),m,0).getDate())).padStart(2,"0")}`)}>
          {YEARS.map(yr=><option key={yr} value={yr}>{yr}년</option>)}
        </select>
        <select className="flex-1 px-1.5 py-2 rounded-xl bg-muted border border-border text-xs outline-none"
          value={m} onChange={e=>onChange(`${y}-${String(e.target.value).padStart(2,"0")}-${String(Math.min(d,new Date(y,Number(e.target.value),0).getDate())).padStart(2,"0")}`)}>
          {Array.from({length:12},(_,i)=>i+1).map(mo=><option key={mo} value={mo}>{mo}월</option>)}
        </select>
        <select className="flex-1 px-1.5 py-2 rounded-xl bg-muted border border-border text-xs outline-none"
          value={d} onChange={e=>onChange(`${y}-${String(m).padStart(2,"0")}-${String(e.target.value).padStart(2,"0")}`)}>
          {Array.from({length:days},(_,i)=>i+1).map(dd=><option key={dd} value={dd}>{dd}일</option>)}
        </select>
      </div>
    </div>
  );
}

function AdminThemeModal({ initial, mainCat, onAdd, onUpdate, onClose }: {
  initial?: Theme;
  mainCat: MainCategory;
  onAdd: (t: Theme) => Promise<void>;
  onUpdate: (themeId: string, updates: {title:string;imageUrl:string;description:string;startDate:string;endDate:string;year:number;month:number}) => Promise<void>;
  onClose: ()=>void;
}) {
  const today = new Date();
  const fmt = (d:Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const [tf, setTf] = useState<{year:number;month:number;category:Category;title:string;description:string}>(
    initial
      ? { year: initial.year, month: initial.month, category: initial.category, title: initial.title, description: initial.description ?? "" }
      : { year: today.getFullYear(), month: today.getMonth()+1, category:"스타일", title:"", description:"" }
  );
  const [startDate, setStartDate] = useState(initial?.startDate || fmt(today));
  const [endDate, setEndDate] = useState(initial?.endDate || fmt(new Date(today.getTime() + 30*86400000)));
  const [preview, setPreview] = useState(initial?.imageUrl || "");
  const [imgFile, setImgFile] = useState<File|null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  function syncYearMonth(sd: string) {
    const [y, m] = sd.split("-").map(Number);
    setTf(p=>({...p, year:y, month:m}));
    setStartDate(sd);
  }

  async function save() {
    if (!tf.title.trim()) { setMsg("제목을 입력하세요"); return; }
    if (startDate > endDate) { setMsg("시작일이 종료일보다 늦을 수 없습니다"); return; }
    setLoading(true); setMsg("");
    try {
      let imageUrl = initial?.imageUrl ?? "";
      if (imgFile) imageUrl = await cloudinaryUpload(imgFile);
      const description = tf.description || `${tf.year}년 ${tf.month}월 ${tf.category} 테마`;
      if (initial) {
        await onUpdate(initial.id, { title: tf.title, imageUrl, description, startDate, endDate, year: tf.year, month: tf.month });
      } else {
        await onAdd({ id:`at-${genId()}`, ...tf, mainCategory: mainCat, imageUrl, startDate, endDate, description });
      }
      onClose();
    } catch(e:any) { setMsg("오류: " + e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="absolute inset-0 z-50 bg-black/50 flex items-end">
      <div className="w-full bg-card rounded-t-3xl p-5 space-y-3 shadow-2xl max-h-[90%] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base">{initial ? "테마 수정" : "새 테마 추가"}</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-muted transition"><X className="w-4 h-4" /></button>
        </div>

        <DateSelect label="시작일" value={startDate} onChange={syncYearMonth} />
        <DateSelect label="종료일" value={endDate} onChange={setEndDate} />

        <div>
          <label className="text-[10px] font-bold text-muted-foreground">카테고리</label>
          {initial ? (
            <div className="mt-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-muted text-xs font-semibold text-muted-foreground">
              {CAT_EMOJI[tf.category]}{tf.category} <span className="text-[9px] opacity-70">(수정 불가)</span>
            </div>
          ) : (
            <div className="flex gap-1.5 mt-1">
              {CATS.map(c=>(
                <button key={c} onClick={()=>setTf(p=>({...p,category:c}))}
                  className={`flex-1 text-xs py-1.5 rounded-xl border font-semibold transition-all ${tf.category===c?"bg-primary text-white border-primary":"bg-muted text-muted-foreground border-border"}`}
                >{CAT_EMOJI[c]}{c}</button>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-muted-foreground">테마 제목</label>
          <input className="w-full mt-0.5 px-3 py-2 rounded-xl bg-muted border border-border text-xs outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="테마 제목" value={tf.title} onChange={e=>setTf(p=>({...p,title:e.target.value}))} />
        </div>
        <div>
          <label className="text-[10px] font-bold text-muted-foreground">대표 이미지 (선택)</label>
          <label className="mt-1 flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 cursor-pointer hover:bg-primary/10 transition">
            <Camera className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary font-semibold">{preview ? "이미지 변경" : "이미지 업로드"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(f){setImgFile(f);setPreview(URL.createObjectURL(f));}}} />
          </label>
          {preview && <img src={preview} className="mt-2 w-full h-auto max-h-56 object-contain rounded-xl" alt="preview" />}
        </div>
        {msg && <p className={`text-xs text-center font-semibold ${msg.startsWith("오류")?"text-destructive":"text-emerald-600"}`}>{msg}</p>}
        <button onClick={save} disabled={loading}
          className="w-full py-2.5 rounded-2xl bg-primary text-white font-bold text-sm hover:opacity-80 transition disabled:opacity-50"
        >{loading ? (initial?"수정 중...":"등록 중...") : (initial?"수정 완료":"테마 등록")}</button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// ADMIN ITEM MODAL (add / edit item in browse)
// ════════════════════════════════════════════════════════
function AdminItemModal({ initial, onSave, onClose }: {
  initial?: Partial<Item>;
  onSave: (name: string, grade: Grade, imageUrl: string) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [grade, setGrade] = useState<Grade>(initial?.grade ?? "노말");
  const [preview, setPreview] = useState(initial?.imageUrl ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPreview(URL.createObjectURL(f));
    setUploading(true);
    try { const url = await cloudinaryUpload(f); setImageUrl(url); }
    catch(e:any) { setErr("이미지 업로드 실패: " + e.message); }
    finally { setUploading(false); }
  }

  async function submit() {
    if (!name.trim()) { setErr("아이템 이름을 입력하세요"); return; }
    setSaving(true); setErr("");
    try {
      await onSave(name.trim(), grade, imageUrl);
      onClose();
    } catch(e:any) { setErr("오류: " + e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="absolute inset-0 z-50 bg-black/50 flex items-end">
      <div className="w-full bg-card rounded-t-3xl p-5 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-extrabold text-base">{initial?.id ? "아이템 수정" : "아이템 추가"}</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-muted transition"><X className="w-4 h-4" /></button>
        </div>
        <div>
          <label className="text-[10px] font-bold text-muted-foreground">이름</label>
          <input className="w-full mt-0.5 px-3 py-2 rounded-xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="아이템 이름" value={name} onChange={e=>setName(e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold text-muted-foreground">등급</label>
          <div className="flex gap-1.5 mt-1">
            {GRADES.map(g=>(
              <button key={g} onClick={()=>setGrade(g)}
                className={`flex-1 text-xs py-1.5 rounded-xl border font-semibold transition-all ${grade===g?"bg-primary text-white border-primary":"bg-muted text-muted-foreground border-border"}`}
              >{g}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[10px] font-bold text-muted-foreground">이미지 (선택)</label>
          <label className="mt-1 flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 cursor-pointer hover:bg-primary/10 transition">
            <Camera className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary font-semibold">{uploading ? "업로드 중..." : preview ? "이미지 변경" : "이미지 업로드"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
          {preview && <img src={preview} className="mt-2 w-full h-20 object-cover rounded-xl" alt="preview" />}
        </div>
        {err && <p className="text-xs text-destructive text-center">{err}</p>}
        <button onClick={submit} disabled={uploading || saving}
          className="w-full py-2.5 rounded-2xl bg-primary text-white font-bold text-sm hover:opacity-80 transition disabled:opacity-50"
        >{saving ? "저장 중..." : initial?.id ? "수정 완료" : "추가"}</button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// BROWSE VIEW — 분류 → 테마 목록 → 카테고리+아이템 → 상세
// ════════════════════════════════════════════════════════
function BrowseView({
  allThemes, allItems, records, onRecord,
  isAdmin, adminThemes, adminItems,
  onAddTheme, onUpdateTheme, onDeleteAdminTheme,
  onAddItem, onUpdateItem, onDeleteAdminItem,
  hiddenThemeIds, onHideTheme, hiddenItemIds, onHideItem,
  hiddenCatTabIds, onHideCatTab, onRestoreCatTab
}: {
  allThemes: Theme[]; allItems: Item[];
  records: Record<string,ItemRecord>; onRecord: (id:string, r:ItemRecord)=>void;
  isAdmin: boolean;
  adminThemes: Theme[]; adminItems: Item[];
  onAddTheme: (t: Theme) => Promise<void>;
  onUpdateTheme: (themeId: string, updates: {title:string;imageUrl:string;description:string;startDate:string;endDate:string;year:number;month:number}) => Promise<void>;
  onDeleteAdminTheme: (themeId: string) => Promise<void>;
  onAddItem: (i: Item) => Promise<void>;
  onUpdateItem: (itemId: string, name: string, grade: Grade, imageUrl: string) => Promise<void>;
  onDeleteAdminItem: (itemId: string) => Promise<void>;
  hiddenThemeIds: string[]; onHideTheme: (id:string)=>void;
  hiddenItemIds: string[]; onHideItem: (id:string)=>void;
  hiddenCatTabIds: string[]; onHideCatTab: (id:string)=>void; onRestoreCatTab: (id:string)=>void;
}) {
  const [level, setLevel] = useState<"maincat"|"themes"|"items">("maincat");
  const [mainCat, setMainCat] = useState<MainCategory|null>(null);
  const [selYear, setSelYear] = useState<number|null>(null);
  const [selMonth, setSelMonth] = useState<number|null>(null);
  const [cat, setCat] = useState<Category>("스타일");
  const [gradeFilter, setGradeFilter] = useState<Grade|null>(null);
  const [themeSearch, setThemeSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<number|null>(null);
  const [detailItem, setDetailItem] = useState<Item|null>(null);
  const [adminItemModal, setAdminItemModal] = useState<{item?:Item}|null>(null);
  const [adminThemeModal, setAdminThemeModal] = useState(false);
  const [editingTheme, setEditingTheme] = useState<Theme|null>(null);
  const [showRestoreCats, setShowRestoreCats] = useState(false);

  function deleteTheme(themeId: string) {
    if (adminThemes.some(t=>t.id===themeId)) onDeleteAdminTheme(themeId);
    else onHideTheme(themeId);
  }
  function deleteItem(itemId: string) {
    if (adminItems.some(i=>i.id===itemId)) onDeleteAdminItem(itemId);
    else onHideItem(itemId);
  }

  // Themes scoped to the currently selected main category
  const themesInMainCat = useMemo(() =>
    allThemes.filter(t=>t.mainCategory===mainCat)
  , [allThemes, mainCat]);

  // All theme groups sorted newest first, with search+year filter
  const themeGroups = useMemo(() => {
    const map = new Map<string, {year:number;month:number;baseName:string;themes:Theme[];coverImg:string}>();
    themesInMainCat.forEach(t => {
      const key = `${t.year}-${t.month}`;
      if (!map.has(key)) map.set(key, {
        year: t.year, month: t.month,
        baseName: t.title.replace(/\s*(스타일|악세사리|룸|행성)\s*$/,"").trim(),
        themes: [], coverImg: ""
      });
      const g = map.get(key)!;
      g.themes.push(t);
      if (!g.coverImg && t.imageUrl) g.coverImg = t.imageUrl;
    });
    let list = Array.from(map.values()).sort((a,b)=>(b.year*100+b.month)-(a.year*100+a.month));
    if (yearFilter) list = list.filter(g=>g.year===yearFilter);
    if (themeSearch.trim()) {
      const q = themeSearch.toLowerCase();
      list = list.filter(g=>g.baseName.toLowerCase().includes(q)||String(g.year).includes(q));
    }
    return list;
  }, [themesInMainCat, yearFilter, themeSearch]);

  const availableYears = useMemo(() => {
    const ys = new Set(themesInMainCat.map(t=>t.year));
    return [...ys].sort((a,b)=>b-a);
  }, [themesInMainCat]);

  const currentTheme = useMemo(() =>
    (selYear && selMonth) ? themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===cat)||null : null
  , [selYear, selMonth, cat, themesInMainCat]);

  const currentItems = useMemo(() => {
    if (!currentTheme) return [];
    const all = allItems.filter(i=>i.themeId===currentTheme.id);
    return gradeFilter ? all.filter(i=>i.grade===gradeFilter) : all;
  }, [currentTheme, allItems, gradeFilter]);

  const monthStats = useMemo(() => {
    if (!selYear || !selMonth) return { total: 0, obtained: 0 };
    const monthItems = allItems.filter(i => {
      const t = themesInMainCat.find(th=>th.id===i.themeId);
      return t?.year===selYear && t?.month===selMonth;
    });
    return { total: monthItems.length, obtained: monthItems.filter(i=>(records[i.id]?.count??0)>0).length };
  }, [selYear, selMonth, allItems, themesInMainCat, records]);

  // ── MAIN CATEGORY ──
  if (level === "maincat") return (
    <div className="flex flex-col h-full">
      <div className="text-center py-4 px-4 shrink-0">
        <h2 className="text-xl font-bold">분류 선택</h2>
        <p className="text-xs text-muted-foreground mt-1">아이템 분류를 선택하세요</p>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2.5">
        {MAIN_CATS.map(mc=>(
          <button key={mc} onClick={()=>{ setMainCat(mc); setThemeSearch(""); setYearFilter(null); setLevel("themes"); }}
            className={`w-full flex items-center gap-3 py-4 px-5 rounded-2xl bg-gradient-to-r ${MAIN_CAT_COLOR[mc]} text-white font-bold text-sm hover:opacity-90 transition-all duration-200 shadow-sm`}
          >
            <span className="text-xl">{MAIN_CAT_EMOJI[mc]}</span>
            <span>{mc}</span>
            <ChevronRight className="w-4 h-4 ml-auto opacity-70" />
          </button>
        ))}
      </div>
    </div>
  );

  // ── THEME LIST ──
  if (level === "themes") return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 flex items-center gap-2 shrink-0 border-b border-border bg-card">
        <button onClick={()=>{ setLevel("maincat"); setMainCat(null); }} className="p-1.5 rounded-xl hover:bg-muted transition">
          <ChevronLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-base">테마 목록</h2>
          <p className="text-[10px] text-muted-foreground truncate">{mainCat}</p>
        </div>
        {isAdmin && (
          <button onClick={()=>setAdminThemeModal(true)}
            className="flex items-center gap-1 text-[10px] px-2.5 py-1.5 rounded-xl bg-primary text-white font-bold hover:opacity-80 transition">
            <Plus className="w-3 h-3" />테마 추가
          </button>
        )}
      </div>
      {/* Search + year filter */}
      <div className="px-4 py-2 space-y-2 shrink-0 bg-muted/20 border-b border-border/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="테마명 검색"
            value={themeSearch} onChange={e=>setThemeSearch(e.target.value)}
          />
          {themeSearch && <button onClick={()=>setThemeSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={()=>setYearFilter(null)}
            className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${!yearFilter?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
          >전체</button>
          {availableYears.map(y=>(
            <button key={y} onClick={()=>setYearFilter(yearFilter===y?null:y)}
              className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${yearFilter===y?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
            >{y}년</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {themeGroups.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">테마가 없습니다</div>
        ) : themeGroups.map(({year, month, baseName, themes, coverImg})=>{
          const themeIds = themes.map(t=>t.id);
          const isAdminGroup = themes.some(t=>adminThemes.some(at=>at.id===t.id));
          return (
            <div key={`${year}-${month}`} className="border-b border-border">
              <div className="flex items-center gap-3 px-4 py-3">
                <button
                  onClick={()=>{ setSelYear(year); setSelMonth(month); setCat("스타일"); setGradeFilter(null); setLevel("items"); }}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-80 transition active:opacity-60"
                >
                  {coverImg
                    ? <img src={coverImg} className="w-28 h-auto max-h-40 object-contain rounded-xl shrink-0" alt={baseName} />
                    : <div className={`w-28 aspect-square rounded-xl overflow-hidden shrink-0 bg-gradient-to-br ${CAT_GRADIENT["스타일"]} flex items-center justify-center`}><span className="text-3xl">🌟</span></div>
                  }
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm leading-snug break-keep">{baseName}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {(() => {
                        const sd = themes.find(t=>t.startDate)?.startDate;
                        const ed = themes.find(t=>t.endDate)?.endDate;
                        if (sd && ed) return `${sd.replace(/-/g,".")}. ~ ${ed.replace(/-/g,".")}.`;
                        return `${year}.${String(month).padStart(2,"0")}.01. ~`;
                      })()}
                    </p>
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {CATS.filter(c=>themes.some(t=>t.category===c)).map(c=><span key={c} className={`text-[9px] px-1.5 py-0.5 rounded-full border ${CAT_LIGHT[c]}`}>[{c}]</span>)}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </button>
                {isAdmin && (
                  <div className="flex flex-col gap-1 shrink-0">
                    {isAdminGroup && (
                      <button onClick={e=>{ e.stopPropagation(); const t=themes.find(th=>adminThemes.some(at=>at.id===th.id)); if(t) setEditingTheme(t); }}
                        className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 border border-blue-200 flex items-center justify-center hover:bg-blue-100 transition"
                      ><Edit2 className="w-3 h-3" /></button>
                    )}
                    <button onClick={e=>{ e.stopPropagation(); themeIds.forEach(deleteTheme); }}
                      className="w-7 h-7 rounded-lg bg-red-50 text-red-500 border border-red-200 flex items-center justify-center hover:bg-red-100 transition"
                    ><Trash2 className="w-3 h-3" /></button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {adminThemeModal && mainCat && (
        <AdminThemeModal mainCat={mainCat} onAdd={onAddTheme} onUpdate={onUpdateTheme} onClose={()=>setAdminThemeModal(false)} />
      )}
      {editingTheme && (
        <AdminThemeModal initial={editingTheme} mainCat={editingTheme.mainCategory} onAdd={onAddTheme} onUpdate={onUpdateTheme} onClose={()=>setEditingTheme(null)} />
      )}
    </div>
  );

  // ── ITEMS ──
  const baseName = currentTheme?.title.replace(/\s*(스타일|악세사리|룸|행성)\s*$/,"").trim()||"";
  const missingCats = CATS.filter(c => !themesInMainCat.some(t=>t.year===selYear&&t.month===selMonth&&t.category===c));
  const hiddenCatsInGroup = CATS.filter(c => {
    const id = themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===c)?.id;
    return id ? hiddenCatTabIds.includes(id) : false;
  });
  function addMissingCategory(category: Category) {
    const sibling = themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth);
    if (!sibling || !selYear || !selMonth) return;
    onAddTheme({
      id: `at-${genId()}`, year: selYear, month: selMonth, category, mainCategory: sibling.mainCategory,
      title: sibling.title, imageUrl: sibling.imageUrl, description: sibling.description,
      startDate: sibling.startDate, endDate: sibling.endDate,
    });
    setCat(category);
  }
  return (
    <div className="flex flex-col h-full relative">
      <div className="px-4 py-3 flex items-center gap-2 shrink-0 border-b border-border bg-card">
        <button onClick={()=>{ setLevel("themes"); setSelYear(null); setSelMonth(null); setGradeFilter(null); setDetailItem(null); }} className="p-1.5 rounded-xl hover:bg-muted transition">
          <ChevronLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-sm truncate">{baseName}</h2>
          <p className="text-[10px] text-muted-foreground">총 {monthStats.total} · 획득 {monthStats.obtained}</p>
        </div>
      </div>
      <div className="flex border-b border-border shrink-0 bg-card relative">
        {CATS.map(c => {
          const themeId = themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===c)?.id;
          if (!themeId) return null; // 이 카테고리엔 테마 데이터 자체가 없음 — 표시할 게 없으니 탭도 숨김
          const isHidden = hiddenCatTabIds.includes(themeId);
          if (isHidden) return null;
          return (
            <div key={c} className="relative flex-1">
              <button onClick={()=>{ setCat(c); setGradeFilter(null); setShowRestoreCats(false); }}
                className={`w-full py-2 text-[10px] font-bold transition-all border-b-2 leading-tight ${cat===c?"border-primary text-primary":"border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                <span className="block text-base leading-none">{CAT_EMOJI[c]}</span>{c}
              </button>
              {isAdmin && themeId && (
                <button onClick={e=>{ e.stopPropagation(); onHideCatTab(themeId); if(cat===c){const first=CATS.find(x=>{ const id=themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===x)?.id; return id&&!hiddenCatTabIds.includes(id)&&x!==c;}); if(first) setCat(first);}}}
                  className="absolute -top-1.5 right-0.5 w-6 h-6 p-1 bg-red-500 rounded-full flex items-center justify-center shadow-sm hover:bg-red-600 active:scale-90 transition z-20"
                ><X className="w-3.5 h-3.5 text-white" /></button>
              )}
            </div>
          );
        })}
        {isAdmin && (missingCats.length>0 || hiddenCatsInGroup.length>0) && (
          <div className="relative">
            <button onClick={()=>setShowRestoreCats(v=>!v)} className="h-full px-2 text-[10px] font-bold text-muted-foreground hover:text-primary transition flex flex-col items-center justify-center gap-0.5">
              <span className="w-4 h-4 border-2 border-dashed border-current rounded-full flex items-center justify-center text-[10px]">+</span>
              <span>카테고리</span>
            </button>
            {showRestoreCats && (
              <div className="absolute right-0 top-full z-30 bg-card border border-border rounded-2xl shadow-xl p-2 min-w-[120px]">
                {hiddenCatsInGroup.map(c=>{
                  const id=themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===c)?.id!;
                  return <button key={c} onClick={()=>{ onRestoreCatTab(id); setShowRestoreCats(false); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-muted transition text-xs font-semibold"><span>{CAT_EMOJI[c]}</span>{c} 복원</button>;
                })}
                {missingCats.map(c=>(
                  <button key={c} onClick={()=>{ addMissingCategory(c); setShowRestoreCats(false); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-muted transition text-xs font-semibold"><span>{CAT_EMOJI[c]}</span>{c} 추가</button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex gap-1.5 px-3 py-2 shrink-0 overflow-x-auto border-b border-border/50 bg-muted/30">
        {[null,...GRADES].map(g=>(
          <button key={g||"all"} onClick={()=>setGradeFilter(g)}
            className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition-all ${gradeFilter===g?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
          >{g?`⭐ ${g}`:"전체"}</button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3 pb-4">
        {currentItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">아이템이 없습니다</div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {currentItems.map(item=>(
              <div key={item.id} className="relative group">
                <GameItemCard item={item} category={cat} record={records[item.id]} onClick={()=>setDetailItem(item)} />
                {isAdmin && (
                  <>
                    <button onClick={e=>{ e.stopPropagation(); setAdminItemModal({item}); }}
                      title="아이템 수정"
                      className="absolute top-1 right-1 z-20 w-6 h-6 rounded-full bg-blue-500 text-white shadow-md flex items-center justify-center hover:bg-blue-600 active:scale-90 transition"
                    ><Edit2 className="w-3 h-3" /></button>
                    <button onClick={e=>{ e.stopPropagation(); deleteItem(item.id); }}
                      title="아이템 삭제"
                      className="absolute top-1 left-1 z-20 w-6 h-6 rounded-full bg-red-500 text-white shadow-md flex items-center justify-center hover:bg-red-600 active:scale-90 transition"
                    ><Trash2 className="w-3 h-3" /></button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        {isAdmin && currentTheme && (
          <button onClick={()=>setAdminItemModal({})} className="mt-3 w-full py-2.5 rounded-2xl border-2 border-dashed border-primary/40 text-primary text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-primary/5 transition">
            <Plus className="w-4 h-4" />아이템 추가
          </button>
        )}
      </div>
      {detailItem && (
        <ItemDetailModal item={detailItem} category={cat} record={records[detailItem.id]??{count:0,wishlist:false,labels:[],memo:""}} onRecord={r=>onRecord(detailItem.id,r)} onClose={()=>setDetailItem(null)} />
      )}
      {adminItemModal && currentTheme && (
        <AdminItemModal
          initial={adminItemModal.item}
          onSave={async (name,grade,imageUrl)=>{
            if(adminItemModal.item) await onUpdateItem(adminItemModal.item.id,name,grade,imageUrl);
            else await onAddItem({id:`ai-${genId()}`,themeId:currentTheme.id,name,imageUrl,grade});
            setAdminItemModal(null);
          }}
          onClose={()=>setAdminItemModal(null)}
        />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// COLLECTION BROWSER — shared by MyPage and FriendMyPage
// ════════════════════════════════════════════════════════
function CollectionBrowser({
  allThemes, allItems, getRecord, onRecord, topBar, profileArea
}: {
  allThemes: Theme[]; allItems: Item[];
  getRecord: (id: string) => ItemRecord | undefined;
  onRecord?: (id: string, r: ItemRecord) => void;
  topBar: React.ReactNode;
  profileArea: React.ReactNode;
}) {
  const [level, setLevel] = useState<"maincat"|"themes"|"items">("maincat");
  const [mainCat, setMainCat] = useState<MainCategory|null>(null);
  const [selYear, setSelYear] = useState<number|null>(null);
  const [selMonth, setSelMonth] = useState<number|null>(null);
  const [cat, setCat] = useState<Category>("스타일");
  const [gradeFilter, setGradeFilter] = useState<Grade|null>(null);
  const [statusFilter, setStatusFilter] = useState<"all"|ItemStatus>("all");
  const [labelFilter, setLabelFilter] = useState<LabelColor[]>([]);
  const [themeSearch, setThemeSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<number|null>(null);
  const [detailItem, setDetailItem] = useState<Item|null>(null);

  function toggleLabelFilter(l: LabelColor) {
    setLabelFilter(prev => prev.includes(l) ? prev.filter(x=>x!==l) : [...prev, l]);
  }

  const themesInMainCat = useMemo(() =>
    allThemes.filter(t=>t.mainCategory===mainCat)
  , [allThemes, mainCat]);

  const themeGroups = useMemo(() => {
    const map = new Map<string, {year:number;month:number;baseName:string;themes:Theme[];coverImg:string}>();
    themesInMainCat.forEach(t => {
      const key = `${t.year}-${t.month}`;
      if (!map.has(key)) map.set(key, { year:t.year, month:t.month, baseName:t.title.replace(/\s*(스타일|악세사리|룸|행성)\s*$/,"").trim(), themes:[], coverImg:"" });
      const g = map.get(key)!;
      g.themes.push(t);
      if (!g.coverImg && t.imageUrl) g.coverImg = t.imageUrl;
    });
    let list = Array.from(map.values()).sort((a,b)=>(b.year*100+b.month)-(a.year*100+a.month));
    if (yearFilter) list = list.filter(g=>g.year===yearFilter);
    if (themeSearch.trim()) { const q=themeSearch.toLowerCase(); list=list.filter(g=>g.baseName.toLowerCase().includes(q)||String(g.year).includes(q)); }
    return list;
  }, [themesInMainCat, yearFilter, themeSearch]);

  const availableYears = useMemo(() => {
    const ys = new Set(themesInMainCat.map(t=>t.year));
    return [...ys].sort((a,b)=>b-a);
  }, [themesInMainCat]);

  const currentTheme = useMemo(() =>
    (selYear&&selMonth) ? themesInMainCat.find(t=>t.year===selYear&&t.month===selMonth&&t.category===cat)||null : null
  , [selYear,selMonth,cat,themesInMainCat]);

  const currentItems = useMemo(() => {
    if (!currentTheme) return [];
    return allItems.filter(i => {
      if (i.themeId !== currentTheme.id) return false;
      if (gradeFilter && i.grade !== gradeFilter) return false;
      if (statusFilter !== "all") {
        const r = getRecord(i.id);
        if (statusFilter==="owned" && (r?.count??0)!==1) return false;
        if (statusFilter==="duplicate" && (r?.count??0)<2) return false;
        if (statusFilter==="wishlist" && !r?.wishlist) return false;
      }
      if (labelFilter.length > 0) {
        const r = getRecord(i.id);
        if (!r?.labels?.some(l=>labelFilter.includes(l))) return false;
      }
      return true;
    });
  }, [currentTheme, allItems, gradeFilter, statusFilter, labelFilter, getRecord]);

  // ── MAINCAT ──
  if (level === "maincat") return (
    <div className="flex flex-col h-full">
      {topBar}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pt-3 pb-2">
          {profileArea}
          {/* 상태 필터 — 선택 시 테마/아이템 화면까지 유지 */}
          <div className="flex gap-2 mb-3">
            {([["all","전체"],["owned","보유중"],["duplicate","중복"],["wishlist","위시"]] as const).map(([s,label])=>(
              <button key={s} onClick={()=>setStatusFilter(s)}
                className={`flex-1 py-2 rounded-2xl text-xs font-bold border transition-all ${
                  statusFilter===s
                    ? s==="all" ? "bg-foreground text-background border-foreground" : STATUS_META[s as ItemStatus].active+" border-transparent"
                    : "bg-card text-muted-foreground border-border hover:opacity-80"
                }`}
              >{label}</button>
            ))}
          </div>
          <p className="text-xs font-bold text-muted-foreground mb-2 px-1">분류 선택</p>
        </div>
        <div className="px-4 pb-4 space-y-2">
          {MAIN_CATS.map(mc=>(
            <button key={mc} onClick={()=>{ setMainCat(mc); setThemeSearch(""); setYearFilter(null); setLevel("themes"); }}
              className={`w-full flex items-center gap-3 py-3.5 px-4 rounded-2xl bg-gradient-to-r ${MAIN_CAT_COLOR[mc]} text-white font-bold text-sm hover:opacity-90 transition shadow-sm`}
            >
              <span className="text-lg">{MAIN_CAT_EMOJI[mc]}</span>
              <span className="flex-1 text-left">{mc}</span>
              <ChevronRight className="w-4 h-4 opacity-70" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ── THEMES ──
  if (level === "themes") return (
    <div className="flex flex-col h-full">
      {topBar}
      <div className="px-4 py-3 flex items-center gap-2 shrink-0 border-b border-border bg-card">
        <button onClick={()=>{ setLevel("maincat"); setMainCat(null); }} className="p-1.5 rounded-xl hover:bg-muted transition">
          <ChevronLeft className="w-5 h-5 text-primary" />
        </button>
        <div>
          <h2 className="font-bold text-sm">{mainCat}</h2>
          <p className="text-[10px] text-muted-foreground">테마 선택</p>
        </div>
      </div>
      <div className="px-4 py-2 space-y-2 shrink-0 bg-muted/20 border-b border-border/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="테마명 검색" value={themeSearch} onChange={e=>setThemeSearch(e.target.value)}
          />
          {themeSearch && <button onClick={()=>setThemeSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={()=>setYearFilter(null)} className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${!yearFilter?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}>전체</button>
          {availableYears.map(y=>(
            <button key={y} onClick={()=>setYearFilter(yearFilter===y?null:y)} className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${yearFilter===y?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}>{y}년</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {themeGroups.length===0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">테마가 없습니다</div>
        ) : themeGroups.map(({year,month,baseName,themes,coverImg})=>(
          <button key={`${year}-${month}`}
            onClick={()=>{ setSelYear(year); setSelMonth(month); setCat("스타일"); setGradeFilter(null); setLevel("items"); }}
            className="w-full border-b border-border flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition text-left"
          >
            {coverImg
              ? <img src={coverImg} className="w-24 h-auto max-h-32 object-contain rounded-xl shrink-0" alt={baseName} />
              : <div className={`w-24 aspect-square rounded-xl overflow-hidden shrink-0 bg-gradient-to-br ${CAT_GRADIENT["스타일"]} flex items-center justify-center`}><span className="text-2xl">🌟</span></div>
            }
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm break-keep">{baseName}</p>
              <p className="text-[10px] text-muted-foreground">{year}년 {MONTH_KR[month-1]}</p>
              <div className="flex gap-1 mt-1 flex-wrap">
                {CATS.filter(c=>themes.some(t=>t.category===c)).map(c=><span key={c} className={`text-[9px] px-1.5 py-0.5 rounded-full border ${CAT_LIGHT[c]}`}>[{c}]</span>)}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );

  // ── ITEMS ──
  const baseName = currentTheme?.title.replace(/\s*(스타일|악세사리|룸|행성)\s*$/,"").trim()||"";
  return (
    <div className="flex flex-col h-full relative">
      {topBar}
      <div className="px-4 py-3 flex items-center gap-2 shrink-0 border-b border-border bg-card">
        <button onClick={()=>{ setLevel("themes"); setSelYear(null); setSelMonth(null); setDetailItem(null); }} className="p-1.5 rounded-xl hover:bg-muted transition">
          <ChevronLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-sm truncate">{baseName}</h2>
          <p className="text-[10px] text-muted-foreground">{selYear}년 {selMonth ? MONTH_KR[selMonth-1] : ""}</p>
        </div>
      </div>
      <div className="flex border-b border-border shrink-0 bg-card">
        {CATS.filter(c=>themesInMainCat.some(t=>t.year===selYear&&t.month===selMonth&&t.category===c)).map(c=>(
          <button key={c} onClick={()=>{ setCat(c); setGradeFilter(null); }}
            className={`flex-1 py-2 text-[10px] font-bold transition-all border-b-2 leading-tight ${cat===c?"border-primary text-primary":"border-transparent text-muted-foreground"}`}
          >
            <span className="block text-base leading-none">{CAT_EMOJI[c]}</span>{c}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 px-3 py-2 shrink-0 overflow-x-auto border-b border-border/50 bg-muted/20">
        {[null,...GRADES].map(g=>(
          <button key={g||"all"} onClick={()=>setGradeFilter(g)}
            className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${gradeFilter===g?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
          >{g?`⭐ ${g}`:"전체"}</button>
        ))}
        <div className="w-px bg-border shrink-0 self-stretch mx-0.5" />
        {([["all","전체"],["owned","보유"],["duplicate","중복"],["wishlist","위시"]] as const).map(([s,label])=>(
          <button key={s} onClick={()=>setStatusFilter(s)}
            className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition ${statusFilter===s?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
          >{label}</button>
        ))}
      </div>
      <div className="flex items-center gap-1.5 px-3 py-2 shrink-0 overflow-x-auto border-b border-border/50 bg-muted/10">
        <span className="text-[10px] font-bold text-muted-foreground shrink-0 mr-0.5">라벨</span>
        {LABEL_COLORS.map(l=>{
          const active = labelFilter.includes(l);
          return (
            <button key={l} onClick={()=>toggleLabelFilter(l)} title={LABEL_META[l].label}
              className={`shrink-0 w-6 h-6 rounded-full border-2 transition-all ${active?"border-foreground scale-110":"border-border opacity-50 hover:opacity-100"}`}
              style={{ backgroundColor: LABEL_META[l].hex }}
            />
          );
        })}
        {labelFilter.length > 0 && (
          <button onClick={()=>setLabelFilter([])} className="shrink-0 text-[10px] px-2 py-1 rounded-full font-semibold border border-border text-muted-foreground hover:text-foreground transition">초기화</button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-3 pb-4">
        {currentItems.length===0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">아이템이 없습니다</div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {currentItems.map(item=>{
              const r = getRecord(item.id);
              const status = r ? getStatus(r) : null;
              return (
                <div key={item.id} className="relative cursor-pointer" onClick={()=>onRecord && setDetailItem(item)}>
                  <GameItemCard item={item} category={cat} record={r} onClick={onRecord?()=>setDetailItem(item):undefined} />
                  {status && (
                    <div className={`absolute bottom-0 left-0 right-0 text-[8px] font-bold py-0.5 rounded-b-xl text-center ${STATUS_META[status].active}`}>
                      {STATUS_META[status].label}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {detailItem && onRecord && (
        <ItemDetailModal
          item={detailItem} category={currentTheme?.category||"스타일"}
          record={getRecord(detailItem.id)??{count:0,wishlist:false,labels:[],memo:""}}
          onRecord={r=>onRecord(detailItem.id,r)}
          onClose={()=>setDetailItem(null)}
        />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// MY PAGE VIEW
// ════════════════════════════════════════════════════════
function MyPageView({
  user, allThemes, allItems, records, onRecord, onLogout
}: {
  user: UserProfile; allThemes: Theme[]; allItems: Item[];
  records: Record<string,ItemRecord>; onRecord: (id:string,r:ItemRecord)=>void; onLogout: ()=>void;
}) {
  return (
    <CollectionBrowser
      allThemes={allThemes} allItems={allItems}
      getRecord={id=>records[id]}
      onRecord={onRecord}
      topBar={null}
      profileArea={
        <div className="bg-gradient-to-r from-primary to-accent rounded-3xl p-4 text-white mb-3 shadow-lg shadow-primary/20 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-xl">{user.nickname.slice(0,1)}</div>
          <div className="flex-1">
            <p className="font-extrabold text-base">{user.nickname}</p>
            <p className="text-xs opacity-80">미니코드 #{user.miniCode}</p>
          </div>
          <button onClick={onLogout} className="p-2 rounded-xl bg-white/20 hover:bg-white/30 transition"><LogOut className="w-4 h-4" /></button>
        </div>
      }
    />
  );
}

// ════════════════════════════════════════════════════════
// FRIEND MYPAGE VIEW
// ════════════════════════════════════════════════════════
function FriendMyPage({ friend, allItems, allThemes, onBack }: {
  friend: FriendRecord; allItems: Item[]; allThemes: Theme[]; onBack: ()=>void;
}) {
  // 친구의 라벨/메모는 item_notes RLS로 애초에 조회 불가 — count/wishlist만 표시
  const [friendRecords, setFriendRecords] = useState<Record<string, ItemRecord>>({});

  useEffect(() => {
    let active = true;
    supabase.from("item_records").select("item_id,count,wishlist").eq("user_id", friend.friendId)
      .then(({ data }) => {
        if (!active) return;
        const map: Record<string, ItemRecord> = {};
        (data ?? []).forEach((r: any) => {
          map[r.item_id] = { count: r.count, wishlist: r.wishlist, labels: [], memo: "" };
        });
        setFriendRecords(map);
      });
    return () => { active = false; };
  }, [friend.friendId]);

  return (
    <CollectionBrowser
      allThemes={allThemes} allItems={allItems}
      getRecord={id=>friendRecords[id]}
      topBar={
        <div className="px-4 py-3 flex items-center gap-2 shrink-0 border-b border-border bg-card">
          <button onClick={onBack} className="p-1.5 rounded-xl hover:bg-muted transition">
            <ChevronLeft className="w-5 h-5 text-primary" />
          </button>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-sm shrink-0">
            {friend.friendNickname.slice(0,1)}
          </div>
          <div>
            <p className="font-extrabold text-sm">{friend.friendNickname}</p>
            <p className="text-[10px] text-muted-foreground">미니코드 #{friend.friendMiniCode}</p>
          </div>
        </div>
      }
      profileArea={null}
    />
  );
}

// ════════════════════════════════════════════════════════
// FRIENDS VIEW
// ════════════════════════════════════════════════════════
function FriendsView({
  user, allThemes, allItems
}: {
  user: UserProfile; allThemes: Theme[]; allItems: Item[];
}) {
  const [tab, setTab] = useState<"list"|"search"|"pending">("list");
  const [reqSub, setReqSub] = useState<"received"|"sent">("received");
  const [searchMode, setSearchMode] = useState<"nickname"|"minicode">("nickname");
  const [searchQ, setSearchQ] = useState("");
  const [viewingFriend, setViewingFriend] = useState<FriendRecord|null>(null);
  const [accepted, setAccepted] = useState<FriendRecord[]>([]);
  const [receivedReqs, setReceivedReqs] = useState<GlobalFriendRequest[]>([]);
  const [sentReqs, setSentReqs] = useState<GlobalFriendRequest[]>([]);
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);

  async function refreshFriends() {
    const { data } = await supabase.from("friendships")
      .select("id,friend_id,friend_nickname,friend_mini_code").eq("user_id", user.id);
    setAccepted((data ?? []).map((row: any) => ({
      id: row.id, friendId: row.friend_id,
      friendNickname: row.friend_nickname, friendMiniCode: row.friend_mini_code,
      status: "accepted" as const, direction: "sent" as const,
    })));
  }

  async function refreshRequests() {
    const { data } = await supabase.from("friend_requests")
      .select("id,from_id,from_nickname,from_mini_code,to_id,to_nickname,to_mini_code")
      .or(`from_id.eq.${user.id},to_id.eq.${user.id}`);
    const rows: GlobalFriendRequest[] = (data ?? []).map((r: any) => ({
      id: r.id, fromId: r.from_id, fromNickname: r.from_nickname, fromMiniCode: r.from_mini_code,
      toId: r.to_id, toNickname: r.to_nickname, toMiniCode: r.to_mini_code,
    }));
    setReceivedReqs(rows.filter(r=>r.toId===user.id));
    setSentReqs(rows.filter(r=>r.fromId===user.id));
  }

  useEffect(() => {
    refreshFriends();
    refreshRequests();
    const id = setInterval(refreshRequests, 5000);
    return () => clearInterval(id);
  }, [user.id]);

  // 닉네임/미니코드 검색 (300ms 디바운스)
  useEffect(() => {
    const q = searchQ.trim();
    if (!q) { setSearchResults([]); return; }
    let active = true;
    const t = setTimeout(async () => {
      let query = supabase.from("profiles").select("id,nickname,mini_code").neq("id", user.id).limit(20);
      query = searchMode === "nickname" ? query.ilike("nickname", `%${q}%`) : query.ilike("mini_code", `%${q}%`);
      const { data } = await query;
      if (!active) return;
      const results = (data ?? [])
        .filter((u: any) => !accepted.some(f=>f.friendId===u.id))
        .map((u: any) => ({ id: u.id, nickname: u.nickname, miniCode: u.mini_code }));
      setSearchResults(results);
    }, 300);
    return () => { active = false; clearTimeout(t); };
  }, [searchQ, searchMode, accepted, user.id]);

  async function sendRequest(target: UserProfile) {
    if (sentReqs.some(r=>r.toId===target.id)) return;
    if (receivedReqs.some(r=>r.fromId===target.id)) return;
    if (accepted.some(f=>f.friendId===target.id)) return;
    const { error } = await supabase.from("friend_requests").insert({
      from_id: user.id, from_nickname: user.nickname, from_mini_code: user.miniCode,
      to_id: target.id, to_nickname: target.nickname, to_mini_code: target.miniCode,
    });
    if (!error) refreshRequests();
  }

  async function acceptRequest(req: GlobalFriendRequest) {
    // 나(수락자)→상대, 상대→나 두 방향 모두 생성
    await supabase.from("friendships").insert([
      { user_id: user.id, friend_id: req.fromId, friend_nickname: req.fromNickname, friend_mini_code: req.fromMiniCode },
      { user_id: req.fromId, friend_id: user.id, friend_nickname: user.nickname, friend_mini_code: user.miniCode },
    ]);
    await supabase.from("friend_requests").delete().eq("id", req.id);
    await Promise.all([refreshFriends(), refreshRequests()]);
  }

  async function declineRequest(reqId: string) {
    await supabase.from("friend_requests").delete().eq("id", reqId);
    refreshRequests();
  }

  async function cancelSent(reqId: string) {
    await supabase.from("friend_requests").delete().eq("id", reqId);
    refreshRequests();
  }

  async function removeFriend(fid: string) {
    await supabase.from("friendships").delete().eq("id", fid);
    refreshFriends();
  }

  if (viewingFriend) {
    return <FriendMyPage friend={viewingFriend} allItems={allItems} allThemes={allThemes} onBack={()=>setViewingFriend(null)} />;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 pb-2 shrink-0">
        <h2 className="text-xl font-extrabold mb-3">친구</h2>

        {/* Tabs */}
        <div className="flex gap-1.5 mb-3">
          {([["list","친구 목록"],["search","친구 검색"],["pending","요청"]] as const).map(([k,label])=>(
            <button key={k} onClick={()=>{ setTab(k); setSearchQ(""); }}
              className={`relative text-xs px-3 py-1.5 rounded-full font-semibold border transition-all ${tab===k?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
            >
              {label}
              {k==="pending" && receivedReqs.length>0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[8px] text-white flex items-center justify-center font-black">!</span>
              )}
            </button>
          ))}
        </div>

        {tab==="search" && (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              {([["nickname","닉네임"],["minicode","미니코드"]] as const).map(([m,label])=>(
                <button key={m} onClick={()=>{ setSearchMode(m); setSearchQ(""); }}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${searchMode===m?"bg-primary text-white border-primary":"bg-card text-muted-foreground border-border"}`}
                >{label}으로 검색</button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-card border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40"
                placeholder={searchMode==="nickname" ? "닉네임을 입력하세요" : "미니코드를 입력하세요"}
                value={searchQ} onChange={e=>setSearchQ(e.target.value)}
              />
              {searchQ && (
                <button onClick={()=>setSearchQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
        {/* ── 친구 목록 ── */}
        {tab==="list" && (
          accepted.length===0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">아직 친구가 없어요. 검색으로 찾아보세요!</div>
          ) : accepted.map(f=>(
            <div key={f.id} className="bg-card rounded-2xl p-3.5 border border-border flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-sm shrink-0">
                {f.friendNickname.slice(0,1)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{f.friendNickname}</p>
                <p className="text-xs text-muted-foreground">#{f.friendMiniCode}</p>
              </div>
              <button onClick={()=>setViewingFriend(f)}
                className="text-xs px-3 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary hover:text-white transition"
              >마이페이지</button>
              <button onClick={()=>removeFriend(f.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}

        {/* ── 검색 결과 ── */}
        {tab==="search" && (
          searchQ.trim()==="" ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              {searchMode==="nickname" ? "닉네임으로 친구를 검색하세요" : "미니코드로 친구를 검색하세요"}
            </div>
          ) : searchResults.length===0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">검색 결과가 없습니다</div>
          ) : searchResults.map(u=>(
            <div key={u.id} className="bg-card rounded-2xl p-3.5 border border-border flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-muted to-secondary flex items-center justify-center font-bold text-sm shrink-0">
                {u.nickname.slice(0,1)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{u.nickname}</p>
                <p className="text-xs text-muted-foreground">#{u.miniCode}</p>
              </div>
              {sentReqs.some(r=>r.toId===u.id) ? (
                <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1.5 rounded-xl">요청중</span>
              ) : (
                <button onClick={()=>sendRequest(u)}
                  className="text-xs px-3 py-1.5 rounded-xl bg-primary text-white font-semibold hover:opacity-80 transition"
                >친구 추가</button>
              )}
            </div>
          ))
        )}

        {/* ── 친구 요청 ── */}
        {tab==="pending" && (
          <>
            {/* 서브탭 */}
            <div className="flex gap-2 mb-3">
              <button onClick={()=>setReqSub("received")}
                className={`relative flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${reqSub==="received"?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
              >
                받은 요청
                {receivedReqs.length>0 && (
                  <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-black ${reqSub==="received"?"bg-white/20 text-white":"bg-red-500 text-white"}`}>
                    {receivedReqs.length}
                  </span>
                )}
              </button>
              <button onClick={()=>setReqSub("sent")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${reqSub==="sent"?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
              >
                보낸 요청
                {sentReqs.length>0 && (
                  <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-black ${reqSub==="sent"?"bg-white/20 text-white":"bg-muted text-muted-foreground"}`}>
                    {sentReqs.length}
                  </span>
                )}
              </button>
            </div>

            {/* 받은 요청 */}
            {reqSub==="received" && (
              receivedReqs.length===0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">받은 친구 요청이 없습니다</div>
              ) : receivedReqs.map(req=>(
                <div key={req.id} className="bg-card rounded-2xl p-3.5 border border-border flex items-center gap-3 shadow-sm mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/30 to-primary/30 flex items-center justify-center font-bold text-sm shrink-0">
                    {req.fromNickname.slice(0,1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{req.fromNickname}</p>
                    <p className="text-xs text-muted-foreground">#{req.fromMiniCode}</p>
                  </div>
                  <button onClick={()=>acceptRequest(req)}
                    className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center transition shadow-sm shrink-0"
                    title="수락"
                  >
                    <Check className="w-4 h-4 text-white stroke-[3]" />
                  </button>
                  <button onClick={()=>declineRequest(req.id)}
                    className="w-9 h-9 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition shadow-sm shrink-0"
                    title="거절"
                  >
                    <X className="w-4 h-4 text-white stroke-[3]" />
                  </button>
                </div>
              ))
            )}

            {/* 보낸 요청 */}
            {reqSub==="sent" && (
              sentReqs.length===0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">보낸 친구 요청이 없습니다</div>
              ) : sentReqs.map(req=>{
                return (
                  <div key={req.id} className="bg-card rounded-2xl p-3.5 border border-border flex items-center gap-3 shadow-sm mb-2">
                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center font-bold text-sm shrink-0">
                      {(req.toNickname ?? "?").slice(0,1)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{req.toNickname ?? "알 수 없음"}</p>
                      <p className="text-xs text-muted-foreground">#{req.toMiniCode ?? "—"}</p>
                    </div>
                    <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1.5 rounded-xl shrink-0">대기중</span>
                    <button onClick={()=>cancelSent(req.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition shrink-0" title="요청 취소">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// ADMIN VIEW — 계정 관리 + 쪽지함
// ════════════════════════════════════════════════════════
function AdminView({ hiddenUserIds, setHiddenUserIds, registeredAccounts, messages, onMarkRead, onDeleteMsg }: {
  hiddenUserIds: string[]; setHiddenUserIds: (ids:string[])=>void;
  registeredAccounts: UserProfile[];
  messages: InquiryMessage[];
  onMarkRead: (id:string)=>void;
  onDeleteMsg: (id:string)=>void;
}) {
  const [tab, setTab] = useState<"accounts"|"messages">("accounts");
  const [openMsg, setOpenMsg] = useState<InquiryMessage|null>(null);

  const allAccounts = registeredAccounts.filter(u=>!hiddenUserIds.includes(u.id));
  const unread = messages.filter(m=>!m.read).length;

  return (
    <div className="flex flex-col h-full relative">
      {/* Message detail overlay */}
      {openMsg && (
        <div className="absolute inset-0 z-40 bg-black/40 flex items-end">
          <div className="w-full bg-card rounded-t-3xl p-5 shadow-2xl max-h-[70%] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-extrabold text-sm">{openMsg.fromNickname}</p>
                <p className="text-[10px] text-muted-foreground">#{openMsg.fromMiniCode} · {new Date(openMsg.timestamp).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</p>
              </div>
              <button onClick={()=>setOpenMsg(null)} className="p-1.5 rounded-xl hover:bg-muted transition"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto bg-muted rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap">{openMsg.content}</div>
            <button onClick={()=>{ onDeleteMsg(openMsg.id); setOpenMsg(null); }}
              className="mt-3 w-full py-2.5 rounded-2xl bg-red-50 text-red-500 border border-red-200 font-bold text-sm hover:bg-red-100 transition flex items-center justify-center gap-1.5"
            ><Trash2 className="w-4 h-4" />삭제</button>
          </div>
        </div>
      )}

      <div className="p-4 pb-2 border-b border-border">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="w-5 h-5 text-amber-500" />
          <h2 className="text-xl font-extrabold">관리자 패널</h2>
        </div>
        <div className="flex gap-1.5">
          {([["accounts","계정 관리"],["messages","쪽지함"]] as const).map(([k,label])=>(
            <button key={k} onClick={()=>setTab(k)}
              className={`relative text-xs px-3 py-1.5 rounded-full font-semibold border transition-all ${tab===k?"bg-foreground text-background border-foreground":"bg-card text-muted-foreground border-border"}`}
            >
              {label}
              {k==="messages" && unread>0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full text-[8px] text-white flex items-center justify-center font-bold">{unread}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {/* ── 계정 관리 ── */}
        {tab==="accounts" && (
          <>
            {allAccounts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">등록된 계정이 없습니다</div>
            ) : allAccounts.map(u => (
              <div key={u.id} className="bg-card rounded-2xl p-3.5 border border-border flex items-center gap-3 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center font-bold text-sm shrink-0 text-primary">
                  {u.nickname.slice(0,1)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{u.nickname}</p>
                  <p className="text-xs text-muted-foreground">미니코드 #{u.miniCode}</p>
                </div>
                <button onClick={()=>setHiddenUserIds([...hiddenUserIds, u.id])}
                  className="flex items-center gap-1 text-[10px] px-2.5 py-1.5 rounded-xl bg-red-50 text-red-500 border border-red-200 font-bold hover:bg-red-100 transition"
                ><Trash2 className="w-3 h-3" />삭제</button>
              </div>
            ))}
            {hiddenUserIds.length > 0 && (
              <div className="mt-4">
                <p className="text-[10px] font-bold text-muted-foreground mb-2 px-1">삭제된 계정 ({hiddenUserIds.length})</p>
                {registeredAccounts.filter(u=>hiddenUserIds.includes(u.id)).map(u=>(
                  <div key={u.id} className="bg-muted rounded-2xl p-3 border border-border flex items-center gap-3 mb-2 opacity-60">
                    <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center font-bold text-xs shrink-0 text-gray-500">{u.nickname.slice(0,1)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xs truncate text-muted-foreground">{u.nickname}</p>
                      <p className="text-[10px] text-muted-foreground">#{u.miniCode}</p>
                    </div>
                    <button onClick={()=>setHiddenUserIds(hiddenUserIds.filter(id=>id!==u.id))}
                      className="text-[10px] px-2 py-1 rounded-lg bg-card border border-border text-muted-foreground font-semibold hover:text-foreground transition"
                    >복원</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── 쪽지함 ── */}
        {tab==="messages" && (
          messages.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">받은 쪽지가 없습니다</div>
          ) : [...messages].sort((a,b)=>b.timestamp-a.timestamp).map(m=>(
            <button key={m.id} onClick={()=>{ onMarkRead(m.id); setOpenMsg(m); }}
              className={`w-full text-left bg-card rounded-2xl p-3.5 border shadow-sm flex items-start gap-3 transition hover:opacity-80 ${m.read?"border-border":"border-primary/40 bg-primary/5"}`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${m.read?"bg-muted text-muted-foreground":"bg-primary text-white"}`}>
                {m.fromNickname.slice(0,1)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`text-sm truncate font-bold ${m.read?"text-muted-foreground":"text-foreground"}`}>{m.fromNickname}</p>
                  {!m.read && <span className="shrink-0 text-[8px] px-1.5 py-0.5 rounded-full bg-primary text-white font-bold">NEW</span>}
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{m.content}</p>
                <p className="text-[9px] text-muted-foreground/60 mt-0.5">{new Date(m.timestamp).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}


// ════════════════════════════════════════════════════════
// BOTTOM NAV
// ════════════════════════════════════════════════════════
function BottomNav({ tab, setTab, onHome, isAdmin, friendPendingCount }: {
  tab: NavTab; setTab:(t:NavTab)=>void; onHome:()=>void; isAdmin: boolean; friendPendingCount: number;
}) {
  const items = isAdmin
    ? [
        { key:"browse" as NavTab, icon: Home, label:"홈" },
        { key:"admin" as NavTab, icon: Crown, label:"관리" },
      ]
    : [
        { key:"browse" as NavTab, icon: Home, label:"홈" },
        { key:"mypage" as NavTab, icon: Package, label:"마이" },
        { key:"friends" as NavTab, icon: Users, label:"친구" },
      ];
  return (
    <div className="bg-card/90 backdrop-blur-sm border-t border-border z-20 shrink-0">
      <div className="max-w-lg mx-auto flex">
        {items.map(({key,icon:Icon,label})=>(
          <button key={key} onClick={()=>{ if(key==="browse") onHome(); setTab(key); }}
            className={`flex-1 flex flex-col items-center gap-0.5 py-3 transition-all ${tab===key?"text-primary":"text-muted-foreground hover:text-foreground"}`}
          >
            <div className="relative">
              <Icon className={`w-5 h-5 ${tab===key?"stroke-[2.5]":""}`} />
              {key==="friends" && friendPendingCount>0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-black text-[9px] leading-none">!</span>
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold">{label}</span>
            {tab===key && <div className="w-1 h-1 rounded-full bg-primary mt-0.5" />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// LOGGED-IN APP (user-scoped state)
// ════════════════════════════════════════════════════════
function LoggedInApp({ user, onLogout, hiddenUserIds, setHiddenUserIds,
  registeredAccounts, messages, setMessages,
}: {
  user: UserProfile; onLogout: ()=>void;
  hiddenUserIds: string[]; setHiddenUserIds: (v:string[])=>void;
  registeredAccounts: UserProfile[];
  messages: InquiryMessage[]; setMessages: (m:InquiryMessage[])=>void;
}) {
  // ── 보유 아이템: item_records(count/wishlist, 친구도 조회 가능) + item_notes(labels/memo, 본인만) ──
  const [records, setRecords] = useState<Record<string,ItemRecord>>({});
  const [friendPendingCount, setFriendPendingCount] = useState(0);

  // ── 관리자 카탈로그: 테마/아이템 추가 및 숨김목록 — 전부 Supabase에 저장되어 모든 유저에게 공유됨 ──
  const [adminThemes, setAdminThemes] = useState<Theme[]>([]);
  const [adminItems, setAdminItems] = useState<Item[]>([]);
  const [hiddenThemeIds, setHiddenThemeIds] = useState<string[]>([]);
  const [hiddenItemIds, setHiddenItemIds] = useState<string[]>([]);
  const [hiddenCatTabIds, setHiddenCatTabIds] = useState<string[]>([]);

  const [tab, setTab] = useState<NavTab>("browse");
  const [browseKey, setBrowseKey] = useState(0);
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryText, setInquiryText] = useState("");
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const unreadCount = messages.filter(m=>!m.read).length;
  const isAdmin = user.nickname === "아지트팸" && user.miniCode === "agit0701";

  const allThemes = useMemo(() =>
    adminThemes.filter(t=>!hiddenThemeIds.includes(t.id)),
  [adminThemes, hiddenThemeIds]);
  const allItems = useMemo(() =>
    adminItems.filter(i=>!hiddenItemIds.includes(i.id)),
  [adminItems, hiddenItemIds]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      const [{ data: themesData }, { data: itemsData }, { data: hiddenData }] = await Promise.all([
        supabase.from("admin_themes").select("*"),
        supabase.from("admin_items").select("*"),
        supabase.from("hidden_ids").select("id,scope"),
      ]);
      if (!active) return;
      setAdminThemes((themesData ?? []).map((t: any) => ({
        id: t.id, year: t.year, month: t.month, category: t.category, title: t.title,
        mainCategory: (t.main_category ?? "일반/미니/중없뽑") as MainCategory,
        imageUrl: t.image_url, description: t.description, startDate: t.start_date, endDate: t.end_date,
      })));
      setAdminItems((itemsData ?? []).map((i: any) => ({
        id: i.id, themeId: i.theme_id, name: i.name, imageUrl: i.image_url, grade: i.grade,
      })));
      setHiddenThemeIds((hiddenData ?? []).filter((h: any) => h.scope==="theme").map((h: any) => h.id));
      setHiddenItemIds((hiddenData ?? []).filter((h: any) => h.scope==="item").map((h: any) => h.id));
      setHiddenCatTabIds((hiddenData ?? []).filter((h: any) => h.scope==="cattab").map((h: any) => h.id));
    }
    loadCatalog();
    return () => { active = false; };
  }, []);

  async function addAdminTheme(theme: Theme) {
    setAdminThemes(prev => [...prev, theme]);
    const { error } = await supabase.from("admin_themes").insert({
      id: theme.id, year: theme.year, month: theme.month, category: theme.category, title: theme.title,
      main_category: theme.mainCategory,
      image_url: theme.imageUrl ?? "", description: theme.description ?? "",
      start_date: theme.startDate ?? "", end_date: theme.endDate ?? "",
    });
    if (error) { setAdminThemes(prev => prev.filter(t => t.id !== theme.id)); throw error; }
  }
  async function updateAdminTheme(themeId: string, updates: {title:string;imageUrl:string;description:string;startDate:string;endDate:string;year:number;month:number}) {
    const prevTheme = adminThemes.find(t => t.id === themeId);
    setAdminThemes(prev => prev.map(t => t.id===themeId ? {...t, ...updates} : t));
    const { error } = await supabase.from("admin_themes").update({
      title: updates.title, image_url: updates.imageUrl, description: updates.description,
      start_date: updates.startDate, end_date: updates.endDate, year: updates.year, month: updates.month,
    }).eq("id", themeId);
    if (error) { if (prevTheme) setAdminThemes(prev => prev.map(t => t.id===themeId ? prevTheme : t)); throw error; }
  }
  async function deleteAdminTheme(themeId: string) {
    const prevTheme = adminThemes.find(t => t.id === themeId);
    setAdminThemes(prev => prev.filter(t => t.id !== themeId));
    const { error } = await supabase.from("admin_themes").delete().eq("id", themeId);
    if (error) { if (prevTheme) setAdminThemes(prev => [...prev, prevTheme]); throw error; }
  }
  async function addAdminItem(item: Item) {
    setAdminItems(prev => [...prev, item]);
    const { error } = await supabase.from("admin_items").insert({
      id: item.id, theme_id: item.themeId, name: item.name, image_url: item.imageUrl ?? "", grade: item.grade,
    });
    if (error) { setAdminItems(prev => prev.filter(i => i.id !== item.id)); throw error; }
  }
  async function updateAdminItem(itemId: string, name: string, grade: Grade, imageUrl: string) {
    const prevItem = adminItems.find(i => i.id === itemId);
    setAdminItems(prev => prev.map(i => i.id===itemId ? {...i, name, grade, imageUrl} : i));
    const { error } = await supabase.from("admin_items").update({ name, grade, image_url: imageUrl }).eq("id", itemId);
    if (error) { if (prevItem) setAdminItems(prev => prev.map(i => i.id===itemId ? prevItem : i)); throw error; }
  }
  async function deleteAdminItem(itemId: string) {
    const prevItem = adminItems.find(i => i.id === itemId);
    setAdminItems(prev => prev.filter(i => i.id !== itemId));
    const { error } = await supabase.from("admin_items").delete().eq("id", itemId);
    if (error) { if (prevItem) setAdminItems(prev => [...prev, prevItem]); throw error; }
  }
  async function hideThemeId(id: string) {
    setHiddenThemeIds(prev => [...prev, id]);
    await supabase.from("hidden_ids").insert({ id, scope: "theme" });
  }
  async function hideItemId(id: string) {
    setHiddenItemIds(prev => [...prev, id]);
    await supabase.from("hidden_ids").insert({ id, scope: "item" });
  }
  async function hideCatTabId(id: string) {
    setHiddenCatTabIds(prev => [...prev, id]);
    await supabase.from("hidden_ids").insert({ id, scope: "cattab" });
  }
  async function restoreCatTabId(id: string) {
    setHiddenCatTabIds(prev => prev.filter(x => x !== id));
    await supabase.from("hidden_ids").delete().eq("id", id).eq("scope", "cattab");
  }

  useEffect(() => {
    let active = true;
    async function loadRecords() {
      const [{ data: recData }, { data: noteData }] = await Promise.all([
        supabase.from("item_records").select("item_id,count,wishlist").eq("user_id", user.id),
        supabase.from("item_notes").select("item_id,labels,memo").eq("user_id", user.id),
      ]);
      if (!active) return;
      const merged: Record<string, ItemRecord> = {};
      (recData ?? []).forEach((r: any) => {
        merged[r.item_id] = { count: r.count, wishlist: r.wishlist, labels: [], memo: "" };
      });
      (noteData ?? []).forEach((n: any) => {
        const base = merged[n.item_id] ?? { count: 0, wishlist: false, labels: [], memo: "" };
        merged[n.item_id] = { ...base, labels: n.labels ?? [], memo: n.memo ?? "" };
      });
      setRecords(merged);
    }
    loadRecords();
    return () => { active = false; };
  }, [user.id]);

  useEffect(() => {
    let active = true;
    async function loadPending() {
      const { count } = await supabase.from("friend_requests")
        .select("id", { count: "exact", head: true }).eq("to_id", user.id);
      if (active) setFriendPendingCount(count ?? 0);
    }
    loadPending();
    const id = setInterval(loadPending, 5000);
    return () => { active = false; clearInterval(id); };
  }, [user.id]);

  async function handleRecord(itemId: string, r: ItemRecord) {
    const normalized: ItemRecord = { count: r.count, wishlist: r.wishlist, labels: r.labels ?? [], memo: r.memo ?? "" };
    setRecords(prev => {
      const next = { ...prev };
      const isEmpty = normalized.count === 0 && !normalized.wishlist && normalized.labels.length === 0 && !normalized.memo.trim();
      if (isEmpty) delete next[itemId]; else next[itemId] = normalized;
      return next;
    });
    await Promise.all([
      supabase.from("item_records").upsert(
        { user_id: user.id, item_id: itemId, count: normalized.count, wishlist: normalized.wishlist },
        { onConflict: "user_id,item_id" }
      ),
      supabase.from("item_notes").upsert(
        { user_id: user.id, item_id: itemId, labels: normalized.labels, memo: normalized.memo },
        { onConflict: "user_id,item_id" }
      ),
    ]);
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-[390px] h-[844px] bg-background rounded-[50px] shadow-2xl overflow-hidden border-4 border-gray-800 relative flex flex-col">
        {/* Header */}
        <div className="bg-card/80 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center gap-2 shrink-0 z-10">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-sm" style={{fontFamily:"Quicksand,sans-serif"}}>agit collection</span>
          {isAdmin && (
            <span className="ml-1 text-[9px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300 font-bold flex items-center gap-0.5">
              <Crown className="w-2.5 h-2.5" />관리자
            </span>
          )}
          <div className="ml-auto flex items-center gap-1">
            <span className="text-xs text-muted-foreground font-semibold">{user.nickname}</span>
            {!isAdmin && (
              <button onClick={()=>setShowInquiry(true)}
                className="relative p-1.5 rounded-xl hover:bg-muted transition text-muted-foreground hover:text-foreground"
              >
                <Mail className="w-4 h-4" />
              </button>
            )}
            {isAdmin && unreadCount > 0 && (
              <button onClick={()=>setTab("admin")}
                className="relative p-1.5 rounded-xl hover:bg-muted transition text-primary"
              >
                <Mail className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-accent rounded-full text-[7px] text-white flex items-center justify-center font-bold">{unreadCount}</span>
              </button>
            )}
            <button onClick={()=>setLogoutConfirm(true)}
              className="p-1.5 rounded-xl hover:bg-muted transition text-muted-foreground hover:text-foreground"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inquiry compose overlay */}
        {showInquiry && (
          <div className="absolute inset-0 z-50 bg-black/40 flex items-end">
            <div className="w-full bg-card rounded-t-3xl p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base flex items-center gap-2"><Mail className="w-4 h-4 text-primary" />관리자에게 쪽지</h3>
                <button onClick={()=>{ setShowInquiry(false); setInquiryText(""); }} className="p-1.5 rounded-xl hover:bg-muted transition"><X className="w-4 h-4" /></button>
              </div>
              <textarea
                className="w-full px-3 py-2.5 rounded-2xl bg-muted border border-border text-sm outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                rows={5} placeholder="문의 내용을 입력하세요..."
                value={inquiryText} onChange={e=>setInquiryText(e.target.value)}
              />
              <button
                onClick={()=>{
                  if (!inquiryText.trim()) return;
                  setMessages([...messages, {
                    id: genId(), fromId: user.id,
                    fromNickname: user.nickname, fromMiniCode: user.miniCode,
                    content: inquiryText.trim(), timestamp: Date.now(), read: false
                  }]);
                  setInquiryText(""); setShowInquiry(false);
                }}
                disabled={!inquiryText.trim()}
                className="w-full py-2.5 rounded-2xl bg-primary text-white font-bold text-sm hover:opacity-80 transition disabled:opacity-40 flex items-center justify-center gap-2"
              ><Send className="w-4 h-4" />보내기</button>
            </div>
          </div>
        )}

        {/* Logout confirm overlay */}
        {logoutConfirm && (
          <div className="absolute inset-0 z-50 bg-black/40 flex items-center justify-center px-8">
            <div className="bg-card rounded-3xl p-6 shadow-2xl w-full border border-border">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                  <LogOut className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="font-extrabold text-base">로그아웃 하시겠습니까?</p>
                <p className="text-xs text-muted-foreground">로그아웃하면 다시 로그인해야 합니다</p>
              </div>
              <div className="flex gap-2 mt-5">
                <button onClick={()=>setLogoutConfirm(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-muted text-foreground font-bold text-sm hover:opacity-80 transition"
                >취소</button>
                <button onClick={onLogout}
                  className="flex-1 py-2.5 rounded-2xl bg-destructive text-white font-bold text-sm hover:opacity-80 transition"
                >로그아웃</button>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 overflow-hidden">
          {tab === "browse" && (
            <div className="h-full overflow-y-auto pb-20">
              <BrowseView
                key={browseKey}
                allThemes={allThemes} allItems={allItems}
                records={records} onRecord={handleRecord}
                isAdmin={isAdmin}
                adminThemes={adminThemes} adminItems={adminItems}
                onAddTheme={addAdminTheme} onUpdateTheme={updateAdminTheme} onDeleteAdminTheme={deleteAdminTheme}
                onAddItem={addAdminItem} onUpdateItem={updateAdminItem} onDeleteAdminItem={deleteAdminItem}
                hiddenThemeIds={hiddenThemeIds} onHideTheme={hideThemeId}
                hiddenItemIds={hiddenItemIds} onHideItem={hideItemId}
                hiddenCatTabIds={hiddenCatTabIds}
                onHideCatTab={hideCatTabId}
                onRestoreCatTab={restoreCatTabId}
              />
            </div>
          )}
          {tab === "mypage" && (
            <div className="h-full pb-20">
              <MyPageView
                user={user} allThemes={allThemes} allItems={allItems}
                records={records} onRecord={handleRecord} onLogout={onLogout}
              />
            </div>
          )}
          {tab === "friends" && (
            <div className="h-full pb-20">
              <FriendsView
                user={user} allThemes={allThemes} allItems={allItems}
              />
            </div>
          )}
          {tab === "admin" && isAdmin && (
            <div className="h-full pb-20">
              <AdminView
                hiddenUserIds={hiddenUserIds} setHiddenUserIds={setHiddenUserIds}
                registeredAccounts={registeredAccounts}
                messages={messages}
                onMarkRead={id=>setMessages(messages.map(m=>m.id===id?{...m,read:true}:m))}
                onDeleteMsg={id=>setMessages(messages.filter(m=>m.id!==id))}
              />
            </div>
          )}
        </div>

        <BottomNav tab={tab} setTab={setTab} onHome={()=>setBrowseKey(k=>k+1)} isAdmin={isAdmin}
          friendPendingCount={friendPendingCount}
        />
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// APP (global state only)
// ════════════════════════════════════════════════════════
export default function App() {
  const [user, setUser] = useLS<UserProfile|null>("agit_user", null);
  const [hiddenUserIds, setHiddenUserIds] = useLS<string[]>("agit_hidden_users", []);
  const [registeredAccounts, setRegisteredAccounts] = useLS<UserProfile[]>("agit_registered_accounts", []);
  const [messages, setMessages] = useLS<InquiryMessage[]>("agit_messages", []);

  if (!user) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-[390px] h-[844px] bg-background rounded-[50px] shadow-2xl overflow-hidden border-4 border-gray-800 relative flex flex-col">
        <OnboardingView
          onDone={u=>setUser(u)}
          registeredAccounts={registeredAccounts}
          onRegister={u=>setRegisteredAccounts(prev=>[...prev, u])}
        />
      </div>
    </div>
  );

  return (
    <LoggedInApp
      key={user.id}
      user={user}
      onLogout={()=>setUser(null)}
      hiddenUserIds={hiddenUserIds} setHiddenUserIds={setHiddenUserIds}
      registeredAccounts={registeredAccounts}
      messages={messages} setMessages={setMessages}
    />
  );
}

import React, { useState, useRef, useEffect } from "react";

// ── サロン名（ここを実店舗名に変更してください） ──
const SALON_NAME = "Wellness Salon";

// ── パレット ──
const NAVY  = "#16324F";
const TEAL  = "#0E8C7F";
const TEAL_D = "#0A6E63";
const INK   = "#26323C";
const MUTED = "#73828F";
const BG    = "#EEF3F2";
const HAIR  = "#E0E7E6";

const STEP = {
  GREETING: "GREETING",
  VISITOR:  "VISITOR",
  EMAIL:    "EMAIL",
  PHONE:    "PHONE",
  DATE1:    "DATE1",
  DATE2:    "DATE2",
  TIME:     "TIME",
  REQUEST:  "REQUEST",
  CONFIRM:  "CONFIRM",
  DONE:     "DONE",
};

const TIME_BANDS = [
  { id: "am", label: "午前", note: "9:00–12:00" },
  { id: "pm", label: "午後", note: "12:00–16:00" },
  { id: "ev", label: "夕方", note: "16:00–19:00" },
];

function buildDates(n = 14) {
  const wd = ["日","月","火","水","木","金","土"];
  const base = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i + 1);
    return {
      id: d.toISOString().slice(0, 10),
      m: d.getMonth() + 1,
      day: d.getDate(),
      w: wd[d.getDay()],
      weekend: d.getDay() === 0 || d.getDay() === 6,
    };
  });
}

export default function ReservationChatbot() {
  const dates = useRef(buildDates(14)).current;
  const [step, setStep]   = useState(STEP.GREETING);
  const [msgs, setMsgs]   = useState([{
    who: "bot",
    text: `いらっしゃいませ。${SALON_NAME} のご予約チャットです🌿\nご予約を承ります。当てはまるものを選んでください。`,
  }]);
  const [data, setData]   = useState({ visitor: null, email: "", phone: "", date1: null, date2: null, time: null, request: "" });
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [reqInput, setReqInput]     = useState("");
  const [thinking, setThinking]     = useState(false);
  const scroller = useRef(null);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [msgs, thinking]);

  const pushBot  = (text) => setMsgs(m => [...m, { who: "bot",  text }]);
  const pushUser = (text) => setMsgs(m => [...m, { who: "user", text }]);

  // ── 会話ハンドラ ──
  function chooseVisitor(type) {
    pushUser(type === "first" ? "はじめて利用します" : "2回目以降です");
    setData(d => ({ ...d, visitor: type }));
    if (type === "first") {
      setStep(STEP.EMAIL);
      setTimeout(() => pushBot("ありがとうございます。初回のお客様にご連絡先を伺います。\nメールアドレスを入力してください（予約確定のご連絡に使用します）。"), 350);
    } else {
      setStep(STEP.DATE1);
      setTimeout(() => pushBot("おかえりなさいませ。ご希望の日付を選んでください（第1希望）。"), 350);
    }
  }

  function submitEmail() {
    const v = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      pushBot("メールアドレスの形式をご確認ください（例：name@example.com）。");
      return;
    }
    pushUser(v);
    setData(d => ({ ...d, email: v }));
    setEmailInput("");
    setStep(STEP.PHONE);
    setTimeout(() => pushBot("お電話番号があれば入力してください。\n※ ご連絡がつかない場合のみ使用します。任意です。"), 350);
  }

  function submitPhone(skip) {
    if (!skip) {
      const v = phoneInput.trim();
      if (!/^[0-9\-+()\s]{8,}$/.test(v)) {
        pushBot("電話番号の形式をご確認ください。入力しない場合は「スキップ」を押してください。");
        return;
      }
      pushUser(v);
      setData(d => ({ ...d, phone: v }));
    } else {
      pushUser("スキップ");
    }
    setPhoneInput("");
    setStep(STEP.DATE1);
    setTimeout(() => pushBot("ありがとうございます。ご希望の日付を選んでください（第1希望）。"), 350);
  }

  function chooseDate(which, dt) {
    const label = `${dt.m}/${dt.day}（${dt.w}）`;
    pushUser(`${which === 1 ? "第1" : "第2"}希望：${label}`);
    if (which === 1) {
      setData(d => ({ ...d, date1: dt }));
      setStep(STEP.DATE2);
      setTimeout(() => pushBot("第2希望の日付も選んでください（万一の調整用）。"), 350);
    } else {
      setData(d => ({ ...d, date2: dt }));
      setStep(STEP.TIME);
      setTimeout(() => pushBot("ご希望の時間帯を選んでください。"), 350);
    }
  }

  function chooseTime(band) {
    pushUser(`${band.label}（${band.note}）`);
    setData(d => ({ ...d, time: band }));
    setStep(STEP.REQUEST);
    setTimeout(() => pushBot("最後に、お悩みやご要望があればお書きください。\n（特になければ「特になし」で送信できます）"), 350);
  }

  async function submitRequest() {
    const v = reqInput.trim() || "特になし";
    pushUser(v);
    setData(d => ({ ...d, request: v }));
    setReqInput("");
    setStep(STEP.CONFIRM);
    setThinking(true);

    // Vercel サーバーレス関数経由でAIメッセージ生成
    let ack = "ご記入ありがとうございます。当日しっかりお話を伺います。";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: v }),
      });
      const json = await res.json();
      if (json.message) ack = json.message;
    } catch {
      // フォールバックメッセージを使用
    }
    setThinking(false);
    pushBot(ack + "\n\n以下の内容でリクエストを送信します。よろしければ「この内容で送信」を押してください。");
  }

  function finalize() {
    pushUser("この内容で送信");
    setStep(STEP.DONE);
    setTimeout(() => pushBot(
      "ご予約リクエストを受け付けました ✅\n2営業日以内に、確定のご連絡をLINE / メールでお送りします。\nしばらくお待ちくださいませ。"
    ), 350);
  }

  function restart() {
    setStep(STEP.GREETING);
    setData({ visitor: null, email: "", phone: "", date1: null, date2: null, time: null, request: "" });
    setMsgs([{ who: "bot", text: `いらっしゃいませ。${SALON_NAME} のご予約チャットです🌿\nご予約を承ります。当てはまるものを選んでください。` }]);
  }

  // ── スタイル ──
  const wrap     = { minHeight: "100vh", background: `linear-gradient(160deg,${NAVY} 0%,#0d2336 100%)`, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: '"Hiragino Kaku Gothic ProN","Yu Gothic",system-ui,sans-serif', boxSizing: "border-box" };
  const phone    = { width: "390px", maxWidth: "100%", height: "760px", maxHeight: "92vh", background: BG, borderRadius: "30px", boxShadow: "0 24px 60px rgba(0,0,0,.4)", overflow: "hidden", display: "flex", flexDirection: "column", border: "6px solid #0a1722" };
  const header   = { background: NAVY, color: "#fff", padding: "16px 18px", display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 };
  const avatarS  = { width: "38px", height: "38px", borderRadius: "50%", background: TEAL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", flexShrink: 0 };
  const chatArea = { flex: 1, overflowY: "auto", padding: "18px 14px", display: "flex", flexDirection: "column", gap: "10px" };
  const botBub   = { alignSelf: "flex-start", background: "#fff", color: INK, padding: "11px 14px", borderRadius: "4px 16px 16px 16px", maxWidth: "80%", fontSize: "13.5px", lineHeight: 1.6, boxShadow: "0 1px 3px rgba(22,50,79,.08)", whiteSpace: "pre-wrap" };
  const userBub  = { alignSelf: "flex-end", background: TEAL, color: "#fff", padding: "11px 14px", borderRadius: "16px 4px 16px 16px", maxWidth: "80%", fontSize: "13.5px", lineHeight: 1.6, whiteSpace: "pre-wrap" };
  const tray     = { borderTop: `1px solid ${HAIR}`, background: "#fff", padding: "12px", flexShrink: 0, maxHeight: "240px", overflowY: "auto" };
  const chip     = { border: `1.5px solid ${TEAL}`, color: TEAL_D, background: "#fff", borderRadius: "20px", padding: "9px 16px", fontSize: "13px", cursor: "pointer", fontWeight: 600, transition: "all .15s" };
  const chipRow  = { display: "flex", flexWrap: "wrap", gap: "8px" };
  const inputRow = { display: "flex", gap: "8px" };
  const inputS   = { flex: 1, border: `1.5px solid ${HAIR}`, borderRadius: "12px", padding: "10px 12px", fontSize: "14px", outline: "none", fontFamily: "inherit" };
  const sendBtn  = { background: NAVY, color: "#fff", border: "none", borderRadius: "12px", padding: "0 18px", fontSize: "14px", fontWeight: 600, cursor: "pointer" };
  const ghostBtn = { background: "none", border: `1.5px solid ${HAIR}`, color: MUTED, borderRadius: "12px", padding: "10px 14px", fontSize: "13px", cursor: "pointer" };

  function Chip({ children, onClick, sub }) {
    return (
      <button style={chip} onClick={onClick}
        onMouseEnter={e => { e.currentTarget.style.background = TEAL; e.currentTarget.style.color = "#fff"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = TEAL_D; }}>
        {children}{sub && <span style={{ opacity: .7, fontWeight: 400, marginLeft: 5, fontSize: 11 }}>{sub}</span>}
      </button>
    );
  }

  function DatePicker({ which }) {
    return (
      <div>
        <div style={{ fontSize: 11, color: MUTED, marginBottom: 8, fontWeight: 600 }}>
          {which === 1 ? "第1希望" : "第2希望"}の日付を選択
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "7px" }}>
          {dates.map(dt => (
            <button key={dt.id} onClick={() => chooseDate(which, dt)}
              style={{ border: `1.5px solid ${HAIR}`, borderRadius: 10, padding: "8px 4px", cursor: "pointer", background: "#fff", textAlign: "center" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = TEAL; e.currentTarget.style.background = "#F1F8F7"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = HAIR; e.currentTarget.style.background = "#fff"; }}>
              <div style={{ fontSize: 10, color: dt.weekend ? "#C0652B" : MUTED }}>{dt.m}月</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: NAVY, lineHeight: 1.1 }}>{dt.day}</div>
              <div style={{ fontSize: 10, color: dt.weekend ? "#C0652B" : MUTED }}>{dt.w}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function renderTray() {
    switch (step) {
      case STEP.GREETING:
        return (
          <div style={chipRow}>
            <Chip onClick={() => chooseVisitor("first")}>はじめて利用</Chip>
            <Chip onClick={() => chooseVisitor("repeat")}>2回目以降</Chip>
          </div>
        );
      case STEP.EMAIL:
        return (
          <div style={inputRow}>
            <input style={inputS} type="email" placeholder="name@example.com" value={emailInput}
              onChange={e => setEmailInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submitEmail()} />
            <button style={sendBtn} onClick={submitEmail}>送信</button>
          </div>
        );
      case STEP.PHONE:
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={inputRow}>
              <input style={inputS} type="tel" placeholder="090-1234-5678（任意）" value={phoneInput}
                onChange={e => setPhoneInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && submitPhone(false)} />
              <button style={sendBtn} onClick={() => submitPhone(false)}>送信</button>
            </div>
            <button style={ghostBtn} onClick={() => submitPhone(true)}>スキップする</button>
          </div>
        );
      case STEP.DATE1: return <DatePicker which={1} />;
      case STEP.DATE2: return <DatePicker which={2} />;
      case STEP.TIME:
        return (
          <div style={chipRow}>
            {TIME_BANDS.map(b => <Chip key={b.id} sub={b.note} onClick={() => chooseTime(b)}>{b.label}</Chip>)}
          </div>
        );
      case STEP.REQUEST:
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <textarea style={{ ...inputS, resize: "none", height: 60 }} placeholder="例）最近、肩こりがつらいです。"
              value={reqInput} onChange={e => setReqInput(e.target.value)} />
            <div style={inputRow}>
              <button style={{ ...ghostBtn, flex: 1 }} onClick={() => { setReqInput(""); submitRequest(); }}>特になし</button>
              <button style={{ ...sendBtn, flex: 1, padding: "10px" }} onClick={submitRequest}>送信</button>
            </div>
          </div>
        );
      case STEP.CONFIRM:
        return thinking ? (
          <div style={{ color: MUTED, fontSize: 13, textAlign: "center", padding: "12px 0" }}>AIが返答を作成中…</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <SummaryCard data={data} />
            <button style={{ ...sendBtn, padding: "12px", width: "100%" }} onClick={finalize}>この内容で送信</button>
          </div>
        );
      case STEP.DONE:
        return <button style={{ ...ghostBtn, width: "100%" }} onClick={restart}>最初からやり直す</button>;
      default: return null;
    }
  }

  return (
    <div style={wrap}>
      <div style={phone}>
        <div style={header}>
          <div style={avatarS}>🌿</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{SALON_NAME}</div>
            <div style={{ fontSize: 11, color: "#9FC4BF" }}>予約チャット · 通常2営業日以内に返信</div>
          </div>
        </div>
        <div style={chatArea} ref={scroller}>
          {msgs.map((m, i) => (
            <div key={i} style={m.who === "bot" ? botBub : userBub}>{m.text}</div>
          ))}
          {thinking && <div style={{ ...botBub, color: MUTED, fontStyle: "italic" }}>入力中…</div>}
        </div>
        <div style={tray}>{renderTray()}</div>
      </div>
    </div>
  );
}

function SummaryCard({ data }) {
  const row = { display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${HAIR}`, fontSize: 12.5 };
  const k = { color: MUTED };
  const v = { color: INK, fontWeight: 600, textAlign: "right", maxWidth: "62%" };
  const fmt = d => d ? `${d.m}/${d.day}（${d.w}）` : "—";
  return (
    <div style={{ border: `1.5px solid ${TEAL}`, borderRadius: 12, padding: "12px 14px", background: "#F1F8F7" }}>
      <div style={{ fontWeight: 700, color: TEAL_D, fontSize: 13, marginBottom: 6 }}>リクエスト内容</div>
      {data.visitor && <div style={row}><span style={k}>区分</span><span style={v}>{data.visitor === "first" ? "初回" : "リピート"}</span></div>}
      {data.email   && <div style={row}><span style={k}>メール</span><span style={v}>{data.email}</span></div>}
      {data.phone   && <div style={row}><span style={k}>電話</span><span style={v}>{data.phone}</span></div>}
      <div style={row}><span style={k}>第1希望</span><span style={v}>{fmt(data.date1)}</span></div>
      <div style={row}><span style={k}>第2希望</span><span style={v}>{fmt(data.date2)}</span></div>
      <div style={row}><span style={k}>時間帯</span><span style={v}>{data.time ? data.time.label : "—"}</span></div>
      <div style={{ ...row, borderBottom: "none" }}><span style={k}>ご要望</span><span style={v}>{data.request}</span></div>
    </div>
  );
}

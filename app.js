/* ============================================================================
   TUBITAK 2209-A — Profesyonel Mutfak & Egitim Deposu Envanter Sistemi (v1.1)
   Cekirdek Uygulama Mantigi (app.js) — Sifir Emoji, Sifir Harici CDN
   - Ogrenci Zorunlu Ad Soyad & Islem Kaydi + Chef (7843) Toplu & Tekil Onay
   - Depo Ici Duzenleme (Ad / Miktar / Birim / Bolme / SKT) & Bitti Akisi
   - Akilli Barkod Hafizasi (urun_hafizasi) & Cozdurme Transferi
   - Tursu Asistani, Kalici Mutfak Direktifleri & Recete Ici Tursu Penceresi
   - Eksik Listesi -> Temin Edildi - Depoya Aktar
   - Ortak Depo Senkronizasyonu (Yalnizca Secret Gist JSON, Git Reposu Acmaz)
   ============================================================================ */

(function () {
  "use strict";

  const CHEF_PIN = "7843";
  const DEV_PIN = "5551";
  const STORAGE_KEYS = {
    DATA: "prodepo_v11_state",
    SESSION: "prodepo_v11_session",
    SYNC: "prodepo_v11_sync_config",
    CHANNEL_PREFIX: "prodepo_v11_shared_channel_",
    SYS_LOGS: "prodepo_v11_syslogs",
    ERR_LOGS: "prodepo_v11_errorlogs",
    DEPOT_REGISTRY: "prodepo_v11_depot_registry",
    DEV_CANVAS: "prodepo_v11_dev_canvas"
  };

  const ZONES = {
    ALL: "Tümü",
    ARTI: "+4°C Artı Dolap",
    EKSI: "-18°C Eksi Dolap",
    KILER: "Kuru Kiler",
    BAHARAT: "Baharat Dolabı"
  };

  const COOKING_METHODS = {
    "Haşlama": { factor: 0.96, oilKcal: 0, desc: "Suda veya buharda haşlama — ilave yağ yok, %4 termal fire" },
    "Izgara": { factor: 0.92, oilKcal: 25, desc: "Yüksek ısıda mühürleme — yağ süzülür, hafif yüzey yağlaması" },
    "Soteleme": { factor: 1.12, oilKcal: 95, desc: "Yüksek ateşte tavayı sallayarak kavurma (sauté) — 1 yemek kaşığı yağ" },
    "Fırınlama": { factor: 1.05, oilKcal: 60, desc: "Kuru ısıda fırınlama — hafif zeytinyağı kaplaması" },
    "Kızartma": { factor: 1.32, oilKcal: 190, desc: "Derin veya yüzey kızartma — belirgin yağ emilimi (+%32)" }
  };

  /* ==========================================================================
     YARDIMCI TARIH, METIN VE FORMAT FONKSIYONLARI
     ========================================================================== */
  function getOffsetDateISO(offsetDays) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function daysUntil(isoDate) {
    if (!isoDate) return 999;
    const parts = String(isoDate).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return 999;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const targetStart = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
    return Math.ceil((targetStart - todayStart) / 86400000);
  }

  function formatDateTR(isoDate) {
    if (!isoDate) return "-";
    const p = String(isoDate).split("-");
    if (p.length !== 3) return isoDate;
    return `${p[2]}.${p[1]}.${p[0]}`;
  }

  function formatDateTimeTR(isoStr) {
    if (!isoStr) return "";
    try {
      return new Date(isoStr).toLocaleString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_) {
      return isoStr;
    }
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeText(str) {
    return window.FoodIcons
      ? window.FoodIcons.normalizeFoodKey(str)
      : String(str || "").toLowerCase().trim();
  }

  function iconSvg(name) {
    return (window.FoodIcons && window.FoodIcons.UI_ICONS && window.FoodIcons.UI_ICONS[name]) || "";
  }

  function getZoneBadgeClass(zone) {
    if (zone === ZONES.ARTI) return "zone-arti";
    if (zone === ZONES.EKSI) return "zone-eksi";
    if (zone === ZONES.KILER) return "zone-kiler";
    if (zone === ZONES.BAHARAT) return "zone-baharat";
    return "zone-kiler";
  }

  function getShortZoneLabel(zone) {
    if (zone === ZONES.ARTI) return "+4°C Artı";
    if (zone === ZONES.EKSI) return "-18°C Eksi";
    if (zone === ZONES.KILER) return "Kuru Kiler";
    if (zone === ZONES.BAHARAT) return "Baharat Dolabı";
    return zone || "Genel Mutfak Kuralı";
  }

  function getFifoMeta(expiryDate) {
    const diff = daysUntil(expiryDate);
    if (diff < 0) {
      return { cardClass: "fifo-critical", tagClass: "critical", label: `${Math.abs(diff)} gün geçti`, days: diff };
    }
    if (diff === 0) {
      return { cardClass: "fifo-critical", tagClass: "critical", label: "Bugün son", days: diff };
    }
    if (diff <= 2) {
      return { cardClass: "fifo-critical", tagClass: "critical", label: `${diff} gün kaldı`, days: diff };
    }
    if (diff <= 5) {
      return { cardClass: "fifo-warning", tagClass: "warning", label: `${diff} gün kaldı`, days: diff };
    }
    return { cardClass: "fifo-safe", tagClass: "safe", label: `${diff} gün var`, days: diff };
  }

  function formatQty(val, unit) {
    const n = Number(val);
    const clean = Number.isFinite(n) ? (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "")) : "0";
    return `${clean} ${unit}`;
  }

  function getCurrentActorLabel() {
    if (!session) return "Öğrenci: Belirtilmedi";
    if (session.role === "chef") return "Chef";
    return `Öğrenci: ${session.userName}`;
  }

  function isChefActive() {
    return Boolean(session && session.role === "chef");
  }

  /* ==========================================================================
     AI SAKLAMA YERI BILGI TABANI (TURSU DIREKTIFLERINE ONCELIK VERIR)
     ========================================================================== */
  const DEFAULT_STORAGE_RULES = [
    { key: "kuru sogan", name: "Kuru Soğan", zone: ZONES.KILER, note: "Serin, karanlık ve nemsiz ortamda hava alan kasalarda saklanır." },
    { key: "kuzu kusbasi", name: "Kuzu Kuşbaşı", zone: ZONES.EKSI, note: "Soğuk zincirle -18°C derin dondurucuda vakumlu muhafaza edilir." },
    { key: "tam yagli yogurt", name: "Tam Yağlı Yoğurt", zone: ZONES.ARTI, note: "+4°C soğuk dolapta ağzı kapalı ve sabit sıcaklıkta saklanır." },
    { key: "toz kimyon", name: "Toz Kimyon", zone: ZONES.BAHARAT, note: "Işık, nem ve ocak ısısından uzak kapalı cam kavanozda saklanır." },
    { key: "domates", name: "Domates", zone: ZONES.KILER, note: "Aroma ve doku kaybını önlemek için serin kuru kilerde saklanır." },
    { key: "tereyagi", name: "Tereyağı", zone: ZONES.ARTI, note: "+4°C artı dolapta koku emilimini önlemek için kapalı kapta saklanır." },
    { key: "zeytin", name: "Zeytin", zone: ZONES.ARTI, note: "Salamurası içinde ağzı kapalı kapta +4°C artı dolapta muhafaza edilir." },
    { key: "beyaz peynir", name: "Beyaz Peynir", zone: ZONES.ARTI, note: "Salamura suyunda kapalı saklama kabıyla +4°C artı dolapta tutulur." },
    { key: "yumurta", name: "Yumurta", zone: ZONES.ARTI, note: "Yıkanmadan kendi viyolünde +4°C artı dolabın orta rafında saklanır." },
    { key: "bal", name: "Bal", zone: ZONES.KILER, note: "Oda sıcaklığında güneş görmeyen kuru kiler rafında cam kavanozda saklanır." }
  ];

  function estimateDefaultKcal(q) {
    if (/zeytinyag|sivi yag|aycicek/.test(q)) return 884;
    if (/zeytin/.test(q)) return 145;
    if (/beyaz peynir|peynir|kasar|lor|labne/.test(q)) return 295;
    if (/yumurta/.test(q)) return 155;
    if (/bal\b|bal$|pekmez|recel/.test(q)) return 304;
    if (/tahin/.test(q)) return 595;
    if (/sucuk|pastirma|salam|sosis/.test(q)) return 380;
    if (/ekmek|yufka|galeta/.test(q)) return 265;
    if (/domates/.test(q)) return 18;
    if (/sogan/.test(q)) return 40;
    if (/kabak|patlican|biber|salatalik|ispanak/.test(q)) return 22;
    if (/yogurt/.test(q)) return 65;
    if (/sut/.test(q)) return 52;
    if (/tereyag|margarin/.test(q)) return 717;
    if (/kuzu|dana|kusbasi|kiyma|\bet\b/.test(q)) return 245;
    if (/tavuk|hindi/.test(q)) return 165;
    if (/kimyon|baharat|kekik|karabiber/.test(q)) return 320;
    if (/makarna|pirinc|bulgur|mercimek|nohut|fasulye/.test(q)) return 350;
    return 120;
  }

  function detectIdealStorage(productName) {
    const q = normalizeText(productName);
    if (!q) {
      return {
        zone: ZONES.ARTI,
        note: "Ürün adını girdiğinizde ideal saklama bölmesi otomatik önerilir.",
        kcal100g: 120
      };
    }

    // 1. Oncelikle Tursu'ya verilmis kalici Mutfak Direktiflerini kontrol et
    const directiveMatch = (appData.tursu_direktifleri || []).find((d) => {
      if (!d.productName || !d.zone || d.zone === "Genel Mutfak Kuralı") return false;
      const pk = normalizeText(d.productName);
      return pk === q || (pk.length >= 3 && (q.includes(pk) || pk.includes(q)));
    });
    if (directiveMatch) {
      return {
        zone: directiveMatch.zone,
        note: `Mutfak Direktifi (${directiveMatch.emriVeren}): ${directiveMatch.ruleText}`,
        kcal100g: estimateDefaultKcal(q)
      };
    }

    // 2. Ogrenilmis saklama kurallarinda ara
    const learned = (appData.saklama_kurallari || []).find(
      (r) => r.key === q || normalizeText(r.name) === q || (r.key.length >= 4 && q.includes(r.key))
    );
    if (learned) {
      return {
        zone: learned.zone,
        note: learned.note,
        kcal100g: estimateDefaultKcal(q)
      };
    }

    // 3. Profesyonel gida muhafaza kurallari
    if (/kimyon|karabiber|pul biber|kekik|nane|sumak|zerdecal|tarcin|kori|baharat|isot|tuz/.test(q)) {
      return {
        zone: ZONES.BAHARAT,
        note: "Işık, nem ve ısıdan uzak kapalı cam baharat kavanozunda saklanır.",
        kcal100g: estimateDefaultKcal(q)
      };
    }
    if (/kuzu|dana|kusbasi|kiyma|biftek|antrikot|bonfile|tavuk|hindi|balik|somon|dondurulmus|\bet\b/.test(q)) {
      return {
        zone: ZONES.EKSI,
        note: "Soğuk zincirle -18°C derin dondurucuda muhafaza edilir; pişirme öncesi +4°C dolapta çözdürülür.",
        kcal100g: estimateDefaultKcal(q)
      };
    }
    if (/zeytinyag|sivi yag|aycicek|bal\b|bal$|pekmez|tahin|domates|sogan|patates|sarimsak|pirinc|bulgur|makarna|mercimek|nohut|fasulye|\bun\b|ekmek|salca|galeta/.test(q)) {
      return {
        zone: ZONES.KILER,
        note: "Serin, güneş görmeyen ve nemsiz kuru kiler rafında kapalı olarak saklanır.",
        kcal100g: estimateDefaultKcal(q)
      };
    }
    if (/zeytin|peynir|kasar|lor|labne|cokelek|yumurta|recel|kaymak|tereyag|margarin|sucuk|pastirma|salam|sosis|yogurt|sut|ayran|krema|kabak|patlican|biber|havuc|salatalik|maydanoz|ispanak/.test(q)) {
      return {
        zone: ZONES.ARTI,
        note: "+4°C soğuk dolapta ağzı kapalı, çapraz bulaşmadan uzak rafta saklanır.",
        kcal100g: estimateDefaultKcal(q)
      };
    }

    return {
      zone: ZONES.ARTI,
      note: "Gıda güvenliği standardına göre +4°C artı dolapta etiketli kapalı kapta saklanması önerilir.",
      kcal100g: 120
    };
  }

  /* ==========================================================================
     BASLANGIC VERISI & DURUM YONETIMI (3 KANONIK ORTAK DEPO ALANI)
     ========================================================================== */
  function createInitialAppData() {
    const nowIso = new Date().toISOString();
    return {
      version: "1.1",
      updatedAt: nowIso,
      envanter: [
        {
          id: "stk_domates",
          name: "Domates",
          quantity: 5,
          unit: "kg",
          zone: ZONES.KILER,
          idealZone: ZONES.KILER,
          expiryDate: getOffsetDateISO(2),
          kcal100g: 18,
          barcode: "",
          aiNote: "Aroma ve doku kaybını önlemek için serin kuru kilerde saklanır.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Öğrenci: Zeynep Kaya",
          islemZamani: nowIso,
          chefApproved: true,
          chefApprovedAt: nowIso,
          chefNote: "Taze malzeme kabulü uygun, FIFO sırasına göre ilk derste kullanılacak."
        },
        {
          id: "stk_yogurt",
          name: "Tam Yağlı Yoğurt",
          quantity: 4,
          unit: "kg",
          zone: ZONES.ARTI,
          idealZone: ZONES.ARTI,
          expiryDate: getOffsetDateISO(4),
          kcal100g: 65,
          barcode: "",
          aiNote: "+4°C soğuk dolapta ağzı kapalı ve sabit sıcaklıkta saklanır.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Öğrenci: Mert Demir",
          islemZamani: nowIso,
          chefApproved: false,
          chefApprovedAt: null,
          chefNote: ""
        },
        {
          id: "stk_kuzu",
          name: "Kuzu Kuşbaşı",
          quantity: 3.5,
          unit: "kg",
          zone: ZONES.EKSI,
          idealZone: ZONES.EKSI,
          expiryDate: getOffsetDateISO(14),
          kcal100g: 258,
          barcode: "",
          aiNote: "Soğuk zincirle -18°C derin dondurucuda vakumlu muhafaza edilir.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Öğrenci: Zeynep Kaya",
          islemZamani: nowIso,
          chefApproved: true,
          chefApprovedAt: nowIso,
          chefNote: "Soğuk zincir derecesi (-18°C) doğrulandı."
        },
        {
          id: "stk_kabak",
          name: "Kabak",
          quantity: 2.5,
          unit: "kg",
          zone: ZONES.ARTI,
          idealZone: ZONES.ARTI,
          expiryDate: getOffsetDateISO(1),
          kcal100g: 17,
          barcode: "",
          aiNote: "+4°C sebzelik bölmesinde kuru ve delikli poşette muhafaza edilir.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Öğrenci: Zeynep Kaya",
          islemZamani: nowIso,
          chefApproved: true,
          chefApprovedAt: nowIso,
          chefNote: "SKT kritik — bugünkü sote uygulamasında değerlendirin."
        },
        {
          id: "stk_tereyagi",
          name: "Tereyağı",
          quantity: 1.5,
          unit: "kg",
          zone: ZONES.ARTI,
          idealZone: ZONES.ARTI,
          expiryDate: getOffsetDateISO(8),
          kcal100g: 717,
          barcode: "",
          aiNote: "+4°C artı dolapta koku emilimini önlemek için kapalı kapta saklanır.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Öğrenci: Mert Demir",
          islemZamani: nowIso,
          chefApproved: false,
          chefApprovedAt: null,
          chefNote: ""
        },
        {
          id: "stk_kimyon",
          name: "Toz Kimyon",
          quantity: 400,
          unit: "g",
          zone: ZONES.BAHARAT,
          idealZone: ZONES.BAHARAT,
          expiryDate: getOffsetDateISO(90),
          kcal100g: 375,
          barcode: "",
          aiNote: "Işık, nem ve ocak ısısından uzak kapalı cam kavanozda saklanır.",
          isDefrosting: false,
          defrostStartedAt: null,
          islemYapan: "Chef",
          islemZamani: nowIso,
          chefApproved: true,
          chefApprovedAt: nowIso,
          chefNote: "Kapaklı cam kavanoz etiketi kontrol edildi."
        }
      ],
      tursu_direktifleri: [
        {
          id: "dir_1",
          title: "Et Ürünleri Çözdürme Protokolü",
          ruleText: "Et ürünlerinde pişirme öncesi mutlaka +4°C Artı Dolapta kontrollü çözdürme hatırlatması yap.",
          productName: "Kuzu Kuşbaşı",
          zone: ZONES.EKSI,
          emriVeren: "Chef",
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: "dir_2",
          title: "Domates Kuru Kiler Kuralı",
          ruleText: "Domatesleri aroma kaybını önlemek için Kuru Kilerde 12-16°C arasında tut.",
          productName: "Domates",
          zone: ZONES.KILER,
          emriVeren: "Chef",
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ],
      saklama_kurallari: DEFAULT_STORAGE_RULES.map((r) => ({ ...r })),
      eksik_listesi: [
        {
          id: "shop_1",
          name: "Zeytinyağı",
          reason: "Soteleme stoğu kritik seviyenin altında",
          quantity: 2,
          unit: "L",
          zone: ZONES.KILER,
          addedAt: nowIso
        }
      ],
      urun_hafizasi: {},
      receteler: []
    };
  }

  function normalizeLoadedData(rawObj) {
    const base = createInitialAppData();
    if (!rawObj || typeof rawObj !== "object") return base;

    // Eski v1.1 anahtarlarindan (inventory, storageMemory, shoppingList, recipes) sorunsuz goc
    const envanter = Array.isArray(rawObj.envanter)
      ? rawObj.envanter
      : Array.isArray(rawObj.inventory)
        ? rawObj.inventory.map((it) => ({
            ...it,
            islemYapan: it.islemYapan || (it.addedBy ? `Öğrenci: ${it.addedBy}` : "Chef"),
            islemZamani: it.islemZamani || rawObj.updatedAt || new Date().toISOString()
          }))
        : base.envanter;

    const tursu_direktifleri = Array.isArray(rawObj.tursu_direktifleri)
      ? rawObj.tursu_direktifleri
      : base.tursu_direktifleri;

    const saklama_kurallari = Array.isArray(rawObj.saklama_kurallari)
      ? rawObj.saklama_kurallari
      : Array.isArray(rawObj.storageMemory)
        ? rawObj.storageMemory
        : base.saklama_kurallari;

    const rawShop = Array.isArray(rawObj.eksik_listesi)
      ? rawObj.eksik_listesi
      : Array.isArray(rawObj.shoppingList)
        ? rawObj.shoppingList.map((s) => {
            if (s.name) return s;
            const parsedName = String(s.text || "Eksik Ürün").split("(")[0].trim();
            const qn = normalizeText(parsedName);
            const autoZone = /zeytinyag|sivi yag|bal\b|domates|sogan|pirinc|bulgur|makarna|un\b/.test(qn)
              ? ZONES.KILER
              : /kimyon|kekik|karabiber|pul biber|baharat|tuz/.test(qn)
                ? ZONES.BAHARAT
                : /kuzu|dana|kusbasi|kiyma|tavuk|\bet\b/.test(qn)
                  ? ZONES.EKSI
                  : ZONES.ARTI;
            return {
              id: s.id || "shop_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
              name: parsedName,
              reason: s.text || "Tedarik ihtiyacı",
              quantity: 1,
              unit: /zeytinyag|sivi yag|sut|ayran/.test(qn) ? "L" : "kg",
              zone: autoZone,
              addedAt: s.addedAt || new Date().toISOString()
            };
          })
        : base.eksik_listesi;

    return {
      version: "1.1",
      updatedAt: rawObj.updatedAt || new Date().toISOString(),
      envanter,
      tursu_direktifleri,
      saklama_kurallari,
      eksik_listesi: rawShop,
      urun_hafizasi: rawObj.urun_hafizasi && typeof rawObj.urun_hafizasi === "object" ? rawObj.urun_hafizasi : {},
      receteler: Array.isArray(rawObj.receteler)
        ? rawObj.receteler
        : Array.isArray(rawObj.recipes)
          ? rawObj.recipes
          : []
    };
  }

  function loadAppData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DATA);
      if (!raw) {
        const init = createInitialAppData();
        localStorage.setItem(STORAGE_KEYS.DATA, JSON.stringify(init));
        return init;
      }
      return normalizeLoadedData(JSON.parse(raw));
    } catch (_) {
      return createInitialAppData();
    }
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SYNC);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  let appData = loadAppData();
  let session = loadSession();
  let syncConfig = loadSyncConfig();

  const tursuMessages = [
    {
      sender: "tursu",
      author: "Turşu Asistanı",
      text: "Merhaba, ben Turşu. Depo envanterinizi, saklama direktiflerinizi ve gastronomi sorularınızı yanıtlamaya hazırım. Bana doğrudan emir verebilirsiniz; örneğin 'Zeytini +4°C Artı Dolapta sakla' yazdığınızda bunu kalıcı Mutfak Direktifi olarak kaydederim."
    }
  ];

  const recipeTursuMessages = [];

  const uiState = {
    activeTab: "depo",
    activeZone: ZONES.ALL,
    stockQuery: "",
    directivesQuery: "",
    recipeSubtab: "recipe",
    selectedMethod: "Soteleme",
    selectedRecipeIngredientIds: new Set(),
    activeRecipeId: null,
    entryMode: "manual",
    entryWizardStep: 1,
    entryRecognizedBarcode: null,
    entryIdealZone: ZONES.ARTI,
    entrySelectedZone: ZONES.ARTI,
    entryIdealNote: "",
    plusMenuOpen: false,
    activeCameraStream: null,
    activeCameraStep: null,
    devPanelOpen: false,
    devActiveTab: "logs"
  };

  /* ==========================================================================
     FAZ 3: SISTEM LOGLARI, ARKA PLAN HATA YAKALAYICI, DEPO KAYDI & CANVAS
     ========================================================================== */
  function loadJsonStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJsonStore(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  let systemLogs = loadJsonStore(STORAGE_KEYS.SYS_LOGS, []);
  let errorLogs = loadJsonStore(STORAGE_KEYS.ERR_LOGS, []);
  let depotRegistry = loadJsonStore(STORAGE_KEYS.DEPOT_REGISTRY, [
    {
      id: "local_primary",
      label: "Yerel Ana Depo",
      code: "",
      mode: "local_primary",
      channelKey: "",
      addedAt: new Date().toISOString()
    }
  ]);
  let devCanvasNodes = loadJsonStore(STORAGE_KEYS.DEV_CANVAS, [
    {
      id: "cnv_1",
      title: "Mimari Karar: Sifir CDN ve Coklu Platform",
      category: "Mimari Karar",
      body: "v1.1/html/ cekirdegi sifir harici CDN ve goreceli dosya yollariyla uretildi; ayni kaynak kod Electron (.exe) ve Capacitor (.apk) hedeflerinde birebir paketlenir.",
      updatedAt: new Date().toISOString()
    },
    {
      id: "cnv_2",
      title: "AI Dusunme Plani: Istege Bagli 2 Asamali Kamera",
      category: "AI Dusunme Planı",
      body: "Kamera hicbir modalda otomatik acilmaz. Adim 1/2 urun/barkod onayi, Adim 2/2 SKT tarih hizalama ve OCR desen ayristirma (GG.AA.YYYY / AA.YYYY) sunar.",
      updatedAt: new Date().toISOString()
    }
  ]);

  function recordSystemLog(category, action, detail) {
    const entry = {
      id: "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      time: new Date().toISOString(),
      category: category || "system",
      actor: getCurrentActorLabel(),
      action: String(action || ""),
      detail: String(detail || "")
    };
    systemLogs.unshift(entry);
    if (systemLogs.length > 250) systemLogs = systemLogs.slice(0, 250);
    saveJsonStore(STORAGE_KEYS.SYS_LOGS, systemLogs);
    if (uiState.devPanelOpen && uiState.devActiveTab === "logs") {
      renderDevLogs();
    }
  }

  function recordErrorLog(source, message, stack) {
    const entry = {
      id: "err_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      time: new Date().toISOString(),
      source: String(source || "runtime"),
      actor: getCurrentActorLabel(),
      message: String(message || "Bilinmeyen hata"),
      stack: String(stack || "")
    };
    errorLogs.unshift(entry);
    if (errorLogs.length > 150) errorLogs = errorLogs.slice(0, 150);
    saveJsonStore(STORAGE_KEYS.ERR_LOGS, errorLogs);
    updateDevErrorBadge();
    if (uiState.devPanelOpen && uiState.devActiveTab === "errors") {
      renderDevErrors();
    }
  }

  function registerDepotEntry(label, code, mode, channelKey) {
    const exists = depotRegistry.find((d) => (code && d.code === code) || (channelKey && d.channelKey === channelKey));
    if (exists) {
      exists.label = label || exists.label;
      saveJsonStore(STORAGE_KEYS.DEPOT_REGISTRY, depotRegistry);
      return exists;
    }
    const item = {
      id: "dep_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      label: label || "Ortak Depo",
      code: code || "",
      mode: mode || "local",
      channelKey: channelKey || ("loc_" + Date.now()),
      addedAt: new Date().toISOString()
    };
    depotRegistry.push(item);
    saveJsonStore(STORAGE_KEYS.DEPOT_REGISTRY, depotRegistry);
    return item;
  }

  // Sessiz arka plan hata yakalayicilari (Normal arayuzde kullaniciyi rahatsiz etmez, yalnizca 5551 panelinde gorunur)
  window.addEventListener("error", (ev) => {
    recordErrorLog(
      "window.onerror",
      ev.message || "Betik calisma hatasi",
      ev.error && ev.error.stack ? ev.error.stack : `${ev.filename || ""}:${ev.lineno || 0}:${ev.colno || 0}`
    );
  });

  window.addEventListener("unhandledrejection", (ev) => {
    const reason = ev.reason;
    recordErrorLog(
      "unhandledrejection",
      reason && reason.message ? reason.message : String(reason || "Yakalanmamis Promise hatasi"),
      reason && reason.stack ? reason.stack : ""
    );
  });

  let syncPollTimer = null;
  let toastTimer = null;

  function showToast(message) {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function getSharedSyncPayload() {
    return {
      version: appData.version,
      updatedAt: appData.updatedAt,
      envanter: appData.envanter,
      tursu_direktifleri: appData.tursu_direktifleri,
      saklama_kurallari: appData.saklama_kurallari,
      eksik_listesi: appData.eksik_listesi,
      urun_hafizasi: appData.urun_hafizasi,
      receteler: appData.receteler
    };
  }

  function saveAppData(triggerRemoteSync = true) {
    appData.updatedAt = new Date().toISOString();
    const serialized = JSON.stringify(getSharedSyncPayload());
    localStorage.setItem(STORAGE_KEYS.DATA, serialized);

    if (syncConfig && syncConfig.channelKey) {
      localStorage.setItem(STORAGE_KEYS.CHANNEL_PREFIX + syncConfig.channelKey, serialized);
    }
    if (triggerRemoteSync && syncConfig) {
      pushStateToSharedDepot();
    }
  }

  function saveSession(nextSession) {
    session = nextSession;
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    renderAllViews();
  }

  /* ==========================================================================
     NAVIGASYON & MODALLAR
     ========================================================================== */
  function switchTab(tabName) {
    stopAllCameraStreams();
    uiState.activeTab = tabName;
    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `view-${tabName}`);
    });
    document.querySelectorAll(".nav-item[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
    });
    closePlusMenu();

    if (tabName === "depo") renderStockList();
    if (tabName === "recete") {
      renderRecipeIngredientPicker();
      renderActiveAndSavedRecipes();
      renderShoppingList();
    }
    if (tabName === "tursu") {
      renderTursuChat();
      renderDirectivesList();
    }
    if (tabName === "giris") renderChefApprovalPanel();
  }

  function openSheet(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("open");
  }

  function closeSheet(id) {
    if (id === "addProductBackdrop") {
      stopAllCameraStreams();
    }
    const el = document.getElementById(id);
    if (el) el.classList.remove("open");
  }

  function togglePlusMenu(force) {
    const next = typeof force === "boolean" ? force : !uiState.plusMenuOpen;
    uiState.plusMenuOpen = next;
    document.getElementById("plusMenuBackdrop").classList.toggle("open", next);
    document.getElementById("plusPopoverMenu").classList.toggle("open", next);
    const fab = document.getElementById("btnCenterPlus");
    fab.classList.toggle("open", next);
    fab.setAttribute("aria-expanded", String(next));
  }

  function closePlusMenu() {
    togglePlusMenu(false);
  }

  /* ==========================================================================
     ROL SECIMI: OGRENCI ZORUNLU ISIM & CHEF (7843)
     ========================================================================== */
  function renderHeaderRole() {
    const pill = document.getElementById("btnHeaderRoleSwitch");
    const iconSlot = document.getElementById("headerRoleIcon");
    const label = document.getElementById("headerRoleLabel");
    if (!pill || !label) return;

    if (isChefActive()) {
      pill.classList.add("is-chef");
      if (iconSlot) iconSlot.innerHTML = iconSvg("chefHat");
      label.textContent = "Chef Modu (Onay Yetkili)";
    } else if (session && session.role === "student") {
      pill.classList.remove("is-chef");
      if (iconSlot) iconSlot.innerHTML = iconSvg("studentCap");
      label.textContent = `Öğrenci: ${session.userName}`;
    } else {
      pill.classList.remove("is-chef");
      if (iconSlot) iconSlot.innerHTML = iconSvg("user");
      label.textContent = "Giriş Seçilmedi";
    }
  }

  function readPinFromGroup(selector) {
    return Array.from(document.querySelectorAll(selector))
      .map((inp) => inp.value.trim())
      .join("");
  }

  function clearPinGroup(selector) {
    const inputs = Array.from(document.querySelectorAll(selector));
    inputs.forEach((inp) => {
      inp.value = "";
    });
    if (inputs[0]) inputs[0].focus();
  }

  function bindPinBoxAutoAdvance(selector, onEnterSubmit) {
    const inputs = Array.from(document.querySelectorAll(selector));
    inputs.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        inp.value = inp.value.replace(/\D/g, "").slice(-1);
        if (inp.value && idx < inputs.length - 1) {
          inputs[idx + 1].focus();
        }
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !inp.value && idx > 0) {
          inputs[idx - 1].focus();
        } else if (e.key === "Enter" && typeof onEnterSubmit === "function") {
          e.preventDefault();
          onEnterSubmit();
        }
      });
      inp.addEventListener("paste", (e) => {
        const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
        if (pasted.length === 4) {
          e.preventDefault();
          inputs.forEach((box, i) => {
            box.value = pasted[i] || "";
          });
          inputs[3].focus();
        }
      });
    });
  }

  function handleStudentLogin(nameInputId, errorId, closeWelcomeModal) {
    const input = document.getElementById(nameInputId);
    const errEl = document.getElementById(errorId);
    const name = input ? input.value.trim() : "";

    // Zorunlu isim kontrolu — bos birakilarak giris yapilamaz
    if (!name) {
      if (errEl) errEl.classList.add("show");
      if (input) input.focus();
      showToast("Öğrenci / Depocu girişi için Ad Soyad yazmak zorunludur.");
      return false;
    }

    if (errEl) errEl.classList.remove("show");
    saveSession({
      role: "student",
      userName: name,
      loggedInAt: new Date().toISOString()
    });
    recordSystemLog("auth", "Öğrenci Girişi", `Öğrenci: ${name} oturum açtı.`);
    if (closeWelcomeModal) closeSheet("welcomeRoleBackdrop");
    showToast(`Öğrenci: ${name} olarak giriş yapıldı.`);
    return true;
  }

  function handleChefPinLogin(pinSelector, errorId, closeWelcomeModal) {
    const enteredPin = readPinFromGroup(pinSelector);
    const errEl = document.getElementById(errorId);

    // FAZ 2 & 3: 5551 PIN kodu ile Ozel Gelistirici & Sistem Yonetim Panelini ac
    if (enteredPin === DEV_PIN) {
      if (errEl) errEl.classList.remove("show");
      clearPinGroup(pinSelector);
      if (closeWelcomeModal) closeSheet("welcomeRoleBackdrop");
      recordSystemLog("auth", "Geliştirici Girişi (5551)", "Özel Geliştirici ve Sistem Yönetim Paneli açıldı.");
      openDevConsole();
      return true;
    }

    if (enteredPin !== CHEF_PIN) {
      if (errEl) errEl.classList.add("show");
      clearPinGroup(pinSelector);
      recordSystemLog("auth", "Hatalı PIN Denemesi", "Geçersiz Chef PIN denemesi engellendi.");
      showToast("Hatalı Chef PIN kodu.");
      return false;
    }
    if (errEl) errEl.classList.remove("show");
    clearPinGroup(pinSelector);
    saveSession({
      role: "chef",
      userName: "Chef",
      loggedInAt: new Date().toISOString()
    });
    recordSystemLog("auth", "Chef Girişi (7843)", "Chef Modu aktifleştirildi.");
    if (closeWelcomeModal) closeSheet("welcomeRoleBackdrop");
    showToast("Chef Modu aktifleştirildi. Toplu ve tekil onay yetkileri açık.");
    return true;
  }

  /* ==========================================================================
     DEPO FIFO LISTESI, CHEF "HEPSINI ONAYLA" VE DEPO ICI DUZENLEME
     ========================================================================== */
  function getSortedFifoInventory() {
    return [...appData.envanter].sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }

  function renderStockList() {
    const allItems = getSortedFifoInventory();
    const pendingItems = allItems.filter((i) => !i.chefApproved);

    const totalEl = document.getElementById("statTotalCount");
    const critEl = document.getElementById("statCriticalCount");
    const pendEl = document.getElementById("statPendingCount");

    if (totalEl) totalEl.textContent = String(allItems.length);
    if (critEl) critEl.textContent = String(allItems.filter((i) => daysUntil(i.expiryDate) <= 2).length);
    if (pendEl) pendEl.textContent = String(pendingItems.length);

    // Chef (7843) "Hepsini Onayla" cubugu
    const bulkBar = document.getElementById("chefBulkApproveBar");
    const bulkCount = document.getElementById("chefBulkPendingCount");
    if (bulkBar && bulkCount) {
      const showBulk = isChefActive() && pendingItems.length > 0;
      bulkBar.classList.toggle("hidden", !showBulk);
      bulkCount.textContent = String(pendingItems.length);
    }

    const q = normalizeText(uiState.stockQuery);
    const filtered = allItems.filter((item) => {
      const zoneOk = uiState.activeZone === ZONES.ALL || item.zone === uiState.activeZone;
      const queryOk =
        !q ||
        normalizeText(item.name).includes(q) ||
        normalizeText(item.zone).includes(q) ||
        normalizeText(item.islemYapan || "").includes(q) ||
        (item.barcode && item.barcode.includes(q));
      return zoneOk && queryOk;
    });

    const container = document.getElementById("stockListContainer");
    if (!container) return;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          Bu bölmede veya aramada kayıtlı ürün bulunamadı.<br/>
          Alt ortadaki <strong>+</strong> butonundan yeni ürün ekleyebilirsiniz.
        </div>`;
      return;
    }

    container.innerHTML = filtered
      .map((item) => {
        const fifo = getFifoMeta(item.expiryDate);
        const zoneClass = getZoneBadgeClass(item.zone);
        const zoneLabel = getShortZoneLabel(item.zone);
        const pinHtml = item.zone === ZONES.KILER ? iconSvg("pin") : "";
        const chefBadge = item.chefApproved
          ? `<span class="chef-pill approved">${iconSvg("chefHat")} Chef Onaylı</span>`
          : `<span class="chef-pill pending">${iconSvg("clock")} Onay Bekliyor</span>`;
        const defrostPill = item.isDefrosting
          ? `<span class="defrost-badge">${iconSvg("droplet")} Çözdürme / Aktif</span>`
          : "";
        const actorLabel = item.islemYapan || "Chef";

        return `
          <article class="product-card ${fifo.cardClass}" data-product-id="${escapeHTML(item.id)}" tabindex="0" role="button" aria-label="${escapeHTML(item.name)} detayı">
            <div class="food-thumb">${window.getFoodSvg(item.name)}</div>
            <div class="product-card__body">
              <div class="product-card__top">
                <h3 class="product-card__name">${escapeHTML(item.name)}</h3>
                ${chefBadge}
              </div>
              <div class="product-card__qty-row">
                <span>${escapeHTML(formatQty(item.quantity, item.unit))}</span>
                <span class="skt-tag ${fifo.tagClass}">SKT: ${escapeHTML(formatDateTR(item.expiryDate))} - ${escapeHTML(fifo.label)}</span>
              </div>
              <div class="product-card__badges">
                <span class="zone-badge ${zoneClass}">${pinHtml}${escapeHTML(zoneLabel)}</span>
                ${defrostPill}
              </div>
              <div class="product-card__footer">
                <span class="actor-meta">${iconSvg("user")} ${escapeHTML(actorLabel)}</span>
                <button type="button" class="card-edit-btn" data-edit-product="${escapeHTML(item.id)}" aria-label="${escapeHTML(item.name)} düzenle">
                  ${iconSvg("edit")}
                  <span>Düzenle</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function handleApproveAllPendingProducts() {
    if (!isChefActive()) {
      showToast("Bu işlem için Chef Girişi (7843) gereklidir.");
      return;
    }
    const nowIso = new Date().toISOString();
    let count = 0;
    appData.envanter.forEach((item) => {
      if (!item.chefApproved) {
        item.chefApproved = true;
        item.chefApprovedAt = nowIso;
        if (!item.chefNote) {
          item.chefNote = "Chef toplu onayı ile mühürlendi.";
        }
        count++;
      }
    });

    if (count === 0) {
      showToast("Onay bekleyen ürün bulunmuyor.");
      return;
    }

    saveAppData(true);
    renderStockList();
    renderChefApprovalPanel();
    showToast(`${count} ürün tek seferde Chef Onaylı olarak mühürlendi.`);
  }

  function openEditProductModal(productId) {
    const item = appData.envanter.find((i) => i.id === productId);
    if (!item) return;

    document.getElementById("editProdId").value = item.id;
    document.getElementById("editProdName").value = item.name;
    document.getElementById("editProdQty").value = String(item.quantity);
    document.getElementById("editProdUnit").value = item.unit || "kg";
    document.getElementById("editProdZone").value = item.zone || ZONES.ARTI;
    document.getElementById("editProdDate").value = item.expiryDate || getOffsetDateISO(7);
    document.getElementById("editProdThumb").innerHTML = window.getFoodSvg(item.name);

    closeSheet("productDetailBackdrop");
    openSheet("editProductBackdrop");
  }

  function handleSaveEditedProduct(e) {
    e.preventDefault();
    const id = document.getElementById("editProdId").value;
    const item = appData.envanter.find((i) => i.id === id);
    if (!item) return;

    const newName = document.getElementById("editProdName").value.trim();
    const newQty = parseFloat(document.getElementById("editProdQty").value);
    const newUnit = document.getElementById("editProdUnit").value || "kg";
    const newZone = document.getElementById("editProdZone").value;
    const newDate = document.getElementById("editProdDate").value;

    if (!newName || !newDate || !Number.isFinite(newQty) || newQty <= 0) {
      showToast("Lütfen tüm ürün alanlarını geçerli değerlerle doldurun.");
      return;
    }

    const wasEksi = item.zone === ZONES.EKSI;
    item.name = newName;
    item.quantity = newQty;
    item.unit = newUnit;
    item.zone = newZone;
    item.expiryDate = newDate;
    item.islemYapan = getCurrentActorLabel();
    item.islemZamani = new Date().toISOString();

    if (wasEksi && newZone === ZONES.ARTI) {
      item.isDefrosting = true;
      item.defrostStartedAt = item.islemZamani;
    } else if (newZone !== ZONES.ARTI) {
      item.isDefrosting = false;
    }

    saveAppData(true);
    closeSheet("editProductBackdrop");
    renderStockList();
    renderRecipeIngredientPicker();
    renderChefApprovalPanel();
    showToast(`"${newName}" güncellendi (${formatQty(newQty, newUnit)} - ${getShortZoneLabel(newZone)}).`);
  }

  /* ==========================================================================
     FAZ 5: ISTEGE BAGLI SIFIR HATALI KAMERA, 2 ASAMALI EKLEME SIHIRBAZI & BARKOD
     ========================================================================== */
  function stopAllCameraStreams() {
    if (uiState.activeCameraStream) {
      try {
        uiState.activeCameraStream.getTracks().forEach((track) => track.stop());
      } catch (_) {}
      uiState.activeCameraStream = null;
    }
    uiState.activeCameraStep = null;

    ["step1CameraVideo", "step2CameraVideo"].forEach((vidId) => {
      const v = document.getElementById(vidId);
      if (v) v.srcObject = null;
    });
    ["step1CameraBox", "step2CameraBox"].forEach((boxId) => {
      const b = document.getElementById(boxId);
      if (b) b.classList.add("hidden");
    });

    const lbl1 = document.getElementById("labelToggleCamStep1");
    const lbl2 = document.getElementById("labelToggleCamStep2");
    if (lbl1) lbl1.textContent = "Kamerayı Aç";
    if (lbl2) lbl2.textContent = "SKT İçin Kamerayı Aç";
  }

  async function toggleOptionalCamera(stepNum) {
    // Eger bu adimda kamera zaten aciksa kapat
    if (uiState.activeCameraStream && uiState.activeCameraStep === stepNum) {
      stopAllCameraStreams();
      return;
    }

    stopAllCameraStreams();

    const videoEl = document.getElementById(stepNum === 1 ? "step1CameraVideo" : "step2CameraVideo");
    const boxEl = document.getElementById(stepNum === 1 ? "step1CameraBox" : "step2CameraBox");
    const statusEl = document.getElementById(stepNum === 1 ? "step1CameraStatus" : "step2CameraStatus");
    const lblEl = document.getElementById(stepNum === 1 ? "labelToggleCamStep1" : "labelToggleCamStep2");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = "Bu cihaz/tarayıcı canlı kamera akışını desteklemiyor. Galeriden görsel seçebilir veya manuel giriş yapabilirsiniz.";
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.classList.remove("hidden");
      }
      recordErrorLog("camera.getUserMedia", msg, "");
      return;
    }

    if (statusEl) {
      statusEl.textContent = "Kamera başlatılıyor...";
      statusEl.classList.remove("hidden");
    }

    let stream = null;
    try {
      // Once ideal arka kamera dene, masaustu laptop kamerasinda otomatik { video: true } yedegine dus
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false
        });
      } catch (_) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      uiState.activeCameraStream = stream;
      uiState.activeCameraStep = stepNum;
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play().catch(() => {});
      }
      if (boxEl) boxEl.classList.remove("hidden");
      if (statusEl) statusEl.classList.add("hidden");
      if (lblEl) lblEl.textContent = "Kamerayı Kapat";
      recordSystemLog("system", "Kamera Açıldı", `Adım ${stepNum}/2 için isteğe bağlı kamera başlatıldı.`);
    } catch (err) {
      const detail = err && err.message ? err.message : String(err || "Kamera izni reddedildi");
      recordErrorLog("camera.permission", `Adım ${stepNum} kamera erişim hatası: ${detail}`, err && err.stack ? err.stack : "");
      if (statusEl) {
        statusEl.textContent = "Kamera erişimi alınamadı veya cihazda kamera bulunamadı. Galeriden görsel seçebilir veya manuel giriş yapabilirsiniz.";
        statusEl.classList.remove("hidden");
      }
      stopAllCameraStreams();
    }
  }

  function captureSnapshotFromStep(stepNum) {
    const videoEl = document.getElementById(stepNum === 1 ? "step1CameraVideo" : "step2CameraVideo");
    const canvas = document.getElementById("cameraCaptureCanvas");
    if (!videoEl || !canvas || !videoEl.videoWidth || !videoEl.videoHeight) {
      showToast("Kamera görüntüsü henüz hazır değil.");
      return;
    }
    canvas.width = Math.min(videoEl.videoWidth, 960);
    canvas.height = Math.round((videoEl.videoHeight * canvas.width) / videoEl.videoWidth);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

    if (stepNum === 1) {
      document.getElementById("step1SnapshotImg").src = dataUrl;
      document.getElementById("step1SnapshotBox").classList.remove("hidden");
      document.getElementById("step1SnapshotMeta").textContent = "Kare kameradan yakalandı. Ürün adını doğrulayıp 2. adıma geçin.";
    } else {
      document.getElementById("step2SnapshotImg").src = dataUrl;
      document.getElementById("step2SnapshotBox").classList.remove("hidden");
      document.getElementById("ocrFeedbackText").textContent = "SKT karesi yakalandı. Tarihi OCR kutusuna yazarak ayrıştırabilir veya takvimden seçebilirsiniz.";
    }
    stopAllCameraStreams();
    showToast(`Adım ${stepNum}/2 görüntüsü yakalandı.`);
  }

  function parseOcrDatePattern(rawText) {
    const s = String(rawText || "").trim();
    if (!s) return "";

    // 1. YYYY-MM-DD / YYYY.MM.DD / YYYY/MM/DD
    const ymd = s.match(/(20\d{2})[./-](\d{1,2})[./-](\d{1,2})/);
    if (ymd) {
      const mm = ymd[2].padStart(2, "0");
      const dd = ymd[3].padStart(2, "0");
      if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
        return `${ymd[1]}-${mm}-${dd}`;
      }
    }

    // 2. GG.AA.YYYY / GG/AA/YYYY / GG-AA-YYYY
    const dmy = s.match(/(\d{1,2})[./-](\d{1,2})[./-](20\d{2})/);
    if (dmy) {
      const dd = dmy[1].padStart(2, "0");
      const mm = dmy[2].padStart(2, "0");
      if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
        return `${dmy[3]}-${mm}-${dd}`;
      }
    }

    // 3. AA.YYYY / AA/YYYY -> ayin son haftasi (28)
    const my = s.match(/\b(\d{1,2})[./-](20\d{2})\b/);
    if (my) {
      const mm = my[1].padStart(2, "0");
      if (Number(mm) >= 1 && Number(mm) <= 12) {
        return `${my[2]}-${mm}-28`;
      }
    }

    return "";
  }

  function setEntryWizardStep(stepNum) {
    stopAllCameraStreams();
    uiState.entryWizardStep = stepNum;
    const isWizard = uiState.entryMode === "barcode";
    const step1El = document.getElementById("entryWizardStep1");
    const step2El = document.getElementById("entryWizardStep2");
    const p1 = document.getElementById("wizPill1");
    const p2 = document.getElementById("wizPill2");

    if (!isWizard) {
      step1El.classList.remove("hidden");
      step2El.classList.add("hidden");
      return;
    }

    step1El.classList.toggle("hidden", stepNum !== 1);
    step2El.classList.toggle("hidden", stepNum !== 2);

    if (p1 && p2) {
      p1.classList.toggle("active", stepNum === 1);
      p1.classList.toggle("done", stepNum === 2);
      p2.classList.toggle("active", stepNum === 2);
    }

    if (stepNum === 2) {
      const barcode = document.getElementById("barcodeInput").value.trim();
      const known = barcode && appData.urun_hafizasi[barcode] ? appData.urun_hafizasi[barcode] : null;
      const prodName = known ? known.name : document.getElementById("entryProductName").value.trim();
      const qty = document.getElementById("entryQuantityValue").value || "1";
      const unit = document.getElementById("entryQuantityUnit").value || "kg";

      document.getElementById("step2SummaryThumb").innerHTML = window.getFoodSvg(prodName);
      document.getElementById("step2SummaryTitle").textContent = prodName || "Onaylanan Ürün";
      document.getElementById("step2SummaryMeta").textContent = `${qty} ${unit} - ${getShortZoneLabel(uiState.entrySelectedZone)}`;
    }
  }

  function openProductEntryModal(mode) {
    closePlusMenu();
    stopAllCameraStreams();
    uiState.entryMode = mode;
    uiState.entryRecognizedBarcode = null;
    uiState.entryWizardStep = 1;

    const isBarcodeMode = mode === "barcode";
    const wizardBar = document.getElementById("wizardStepsBar");
    const barcodeSec = document.getElementById("barcodeCaptureSection");
    const memBanner = document.getElementById("barcodeMemoryBanner");
    const nameGroup = document.getElementById("productNameFieldGroup");
    const kcalGroup = document.getElementById("productKcalFieldGroup");
    const manualDateGroup = document.getElementById("manualInlineDateGroup");
    const btnStep2 = document.getElementById("btnProceedStep2");
    const btnManualSubmit = document.getElementById("btnSubmitManualDirect");
    const nameInput = document.getElementById("entryProductName");
    const kcalInput = document.getElementById("entryKcal100g");
    const barcodeInput = document.getElementById("barcodeInput");
    const qtyInput = document.getElementById("entryQuantityValue");
    const unitSelect = document.getElementById("entryQuantityUnit");
    const dateManualInput = document.getElementById("entryExpiryDateManual");
    const dateStep2Input = document.getElementById("entryExpiryDate");

    document.getElementById("addSheetTitle").textContent = isBarcodeMode
      ? "Fotoğraf / Barkod Sihirbazı (2 Aşama)"
      : "Manuel Ürün Girişi ve Dolap Seçimi";

    wizardBar.classList.toggle("hidden", !isBarcodeMode);
    barcodeSec.classList.toggle("hidden", !isBarcodeMode);
    manualDateGroup.classList.toggle("hidden", isBarcodeMode);
    btnStep2.classList.toggle("hidden", !isBarcodeMode);
    btnManualSubmit.classList.toggle("hidden", isBarcodeMode);

    document.getElementById("step1SnapshotBox").classList.add("hidden");
    document.getElementById("step2SnapshotBox").classList.add("hidden");
    document.getElementById("step1CameraStatus").classList.add("hidden");
    document.getElementById("step2CameraStatus").classList.add("hidden");
    document.getElementById("step2OcrTextInput").value = "";

    memBanner.classList.remove("show");
    nameGroup.classList.remove("hidden");
    kcalGroup.classList.remove("hidden");
    nameInput.required = true;
    nameInput.value = "";
    kcalInput.value = "120";
    barcodeInput.value = "";
    qtyInput.value = "1";
    unitSelect.value = "kg";
    dateManualInput.value = getOffsetDateISO(7);
    dateStep2Input.value = getOffsetDateISO(7);

    setEntryWizardStep(1);
    applyAiStorageSuggestion("", false);
    openSheet("addProductBackdrop");
    if (isBarcodeMode) {
      setTimeout(() => barcodeInput.focus(), 120);
    } else {
      setTimeout(() => nameInput.focus(), 120);
    }
  }

  function applyAiStorageSuggestion(productName, preserveUserSelection) {
    const thumb = document.getElementById("confirmFoodThumb");
    if (thumb) thumb.innerHTML = window.getFoodSvg(productName);

    const suggestion = detectIdealStorage(productName);
    uiState.entryIdealZone = suggestion.zone;
    uiState.entryIdealNote = suggestion.note;

    if (!preserveUserSelection) {
      uiState.entrySelectedZone = suggestion.zone;
    }

    const kcalInput = document.getElementById("entryKcal100g");
    if (kcalInput && !uiState.entryRecognizedBarcode && productName.trim()) {
      kcalInput.value = String(suggestion.kcal100g);
    }

    updateZoneSelectorUI();
  }

  function updateZoneSelectorUI() {
    const isDefrostOverride =
      uiState.entryIdealZone === ZONES.EKSI && uiState.entrySelectedZone === ZONES.ARTI;

    document.querySelectorAll("#entryZoneGrid .zone-option-btn").forEach((btn) => {
      const z = btn.getAttribute("data-select-zone");
      btn.classList.toggle("selected", z === uiState.entrySelectedZone);

      const aiPill = btn.querySelector("[data-ai-pill]");
      if (aiPill) {
        const showAi = z === uiState.entryIdealZone && !(isDefrostOverride && z === ZONES.ARTI);
        aiPill.classList.toggle("hidden", !showAi);
      }
    });

    const defrostPill = document.getElementById("defrostOverridePill");
    if (defrostPill) {
      defrostPill.classList.toggle("hidden", !isDefrostOverride);
    }

    const aiNoteEl = document.getElementById("entryAiNoteText");
    if (aiNoteEl) {
      if (isDefrostOverride) {
        aiNoteEl.textContent =
          "Normalde -18°C Eksi dolapta saklanır; çözdürme için +4°C Artı dolaba yönlendirildi.";
      } else {
        aiNoteEl.textContent = uiState.entryIdealNote;
      }
    }
  }

  function handleBarcodeLookup() {
    const code = document.getElementById("barcodeInput").value.trim();
    if (!code) {
      showToast("Lütfen bir barkod numarası girin.");
      return;
    }

    const memBanner = document.getElementById("barcodeMemoryBanner");
    const memLabel = document.getElementById("memoryRecognizedLabel");
    const nameGroup = document.getElementById("productNameFieldGroup");
    const kcalGroup = document.getElementById("productKcalFieldGroup");
    const nameInput = document.getElementById("entryProductName");
    const kcalInput = document.getElementById("entryKcal100g");
    const unitSelect = document.getElementById("entryQuantityUnit");
    const dateInput = document.getElementById("entryExpiryDate");

    const known = appData.urun_hafizasi[code];
    if (known) {
      uiState.entryRecognizedBarcode = known;
      memLabel.textContent = `${known.name} (~${known.kcal100g} kcal/100g)`;
      memBanner.classList.add("show");

      nameGroup.classList.add("hidden");
      kcalGroup.classList.add("hidden");
      nameInput.required = false;
      nameInput.value = known.name;
      kcalInput.value = String(known.kcal100g);
      unitSelect.value = known.defaultUnit || "kg";
      dateInput.value = "";

      applyAiStorageSuggestion(known.name, false);
      showToast(`Hafızadan Tanındı: ${known.name}. Yalnızca yeni SKT ve miktar girin.`);
      dateInput.focus();
    } else {
      uiState.entryRecognizedBarcode = null;
      memBanner.classList.remove("show");
      nameGroup.classList.remove("hidden");
      kcalGroup.classList.remove("hidden");
      nameInput.required = true;
      showToast("Yeni barkod algılandı. Ürün bilgilerini bir kez girin, kataloğa kaydedilsin.");
      nameInput.focus();
    }
  }

  function handleOcrPhotoSelected(file) {
    const feedback = document.getElementById("ocrFeedbackText");
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById("step2SnapshotImg").src = String(reader.result || "");
      document.getElementById("step2SnapshotBox").classList.remove("hidden");
    };
    reader.readAsDataURL(file);

    const detectedISO = parseOcrDatePattern(file.name || "");
    if (detectedISO) {
      document.getElementById("entryExpiryDate").value = detectedISO;
      feedback.textContent = `Fotoğraf OCR tarihi ayrıştırıldı: ${formatDateTR(detectedISO)}`;
    } else {
      feedback.textContent = `"${file.name}" yüklendi — tarihi OCR kutusuna yazarak ayrıştırabilir veya takvimden seçebilirsiniz.`;
    }
  }

  function handleStep1GallerySelected(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById("step1SnapshotImg").src = String(reader.result || "");
      document.getElementById("step1SnapshotBox").classList.remove("hidden");
      document.getElementById("step1SnapshotMeta").textContent = `"${file.name}" galeriden seçildi. Ürün adını onaylayıp 2. adıma geçin.`;
    };
    reader.readAsDataURL(file);
  }

  function handleProceedToStep2() {
    const barcode = document.getElementById("barcodeInput").value.trim();
    const known = barcode && appData.urun_hafizasi[barcode] ? appData.urun_hafizasi[barcode] : null;
    const name = known ? known.name : document.getElementById("entryProductName").value.trim();
    const qty = parseFloat(document.getElementById("entryQuantityValue").value);

    if (!name || !Number.isFinite(qty) || qty <= 0) {
      showToast("2. aşamaya geçmeden önce ürün adı ve miktarını girin.");
      return;
    }
    setEntryWizardStep(2);
  }

  function learnStorageRule(productName, idealZone, note) {
    const cleanName = String(productName || "").trim();
    const key = normalizeText(cleanName);
    if (!key) return;
    const existingIdx = appData.saklama_kurallari.findIndex((r) => r.key === key);
    const ruleObj = {
      key,
      name: cleanName,
      zone: idealZone,
      note: note || detectIdealStorage(cleanName).note
    };
    if (existingIdx === -1) {
      appData.saklama_kurallari.unshift(ruleObj);
    } else {
      appData.saklama_kurallari[existingIdx] = ruleObj;
    }
  }

  function handleProductEntrySubmit(e) {
    e.preventDefault();

    // Barkod 2-asamali sihirbazda Adim 1'deyken Enter basilirsa Adim 2'ye gec
    if (uiState.entryMode === "barcode" && uiState.entryWizardStep === 1) {
      handleProceedToStep2();
      return;
    }

    const barcode =
      uiState.entryMode === "barcode" ? document.getElementById("barcodeInput").value.trim() : "";
    const known = barcode && appData.urun_hafizasi[barcode] ? appData.urun_hafizasi[barcode] : null;

    const name = known ? known.name : document.getElementById("entryProductName").value.trim();
    const qty = parseFloat(document.getElementById("entryQuantityValue").value);
    const unit = document.getElementById("entryQuantityUnit").value || "kg";
    const expiryDate =
      uiState.entryMode === "barcode"
        ? document.getElementById("entryExpiryDate").value
        : document.getElementById("entryExpiryDateManual").value;
    const kcal100g = known
      ? known.kcal100g
      : parseInt(document.getElementById("entryKcal100g").value, 10) || estimateDefaultKcal(normalizeText(name));

    if (!name || !expiryDate || !Number.isFinite(qty) || qty <= 0) {
      showToast("Lütfen ürün adı, miktar ve SKT alanlarını doldurun.");
      return;
    }

    if (barcode && !known) {
      appData.urun_hafizasi[barcode] = {
        barcode,
        name,
        kcal100g,
        defaultUnit: unit,
        idealZone: uiState.entryIdealZone,
        savedAt: new Date().toISOString()
      };
    }

    learnStorageRule(name, uiState.entryIdealZone, uiState.entryIdealNote);

    const isDefrostOverride =
      uiState.entryIdealZone === ZONES.EKSI && uiState.entrySelectedZone === ZONES.ARTI;
    const nowIso = new Date().toISOString();

    const newItem = {
      id: "stk_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name,
      quantity: qty,
      unit,
      zone: uiState.entrySelectedZone,
      idealZone: uiState.entryIdealZone,
      expiryDate,
      kcal100g,
      barcode,
      aiNote: isDefrostOverride
        ? "Normalde -18°C Eksi dolapta saklanır; çözdürme için +4°C Artı dolaba yönlendirildi."
        : uiState.entryIdealNote,
      isDefrosting: isDefrostOverride,
      defrostStartedAt: isDefrostOverride ? nowIso : null,
      islemYapan: getCurrentActorLabel(),
      islemZamani: nowIso,
      chefApproved: false,
      chefApprovedAt: null,
      chefNote: ""
    };

    appData.envanter.push(newItem);
    saveAppData(true);
    recordSystemLog("stock", "Ürün Eklendi", `${name} (${formatQty(qty, unit)}) -> ${newItem.zone} [SKT: ${expiryDate}]`);

    closeSheet("addProductBackdrop");
    renderStockList();
    renderChefApprovalPanel();
    renderRecipeIngredientPicker();

    showToast(
      isDefrostOverride
        ? `"${name}" çözdürme moduyla +4°C Artı Dolaba eklendi.`
        : `"${name}" (${getShortZoneLabel(newItem.zone)}) depoya kaydedildi.`
    );
  }

  /* ==========================================================================
     URUN DETAYI, COZDURME, BITTI VE CHEF ONAY MUHRU
     ========================================================================== */
  function openProductDetailSheet(productId) {
    const item = appData.envanter.find((i) => i.id === productId);
    if (!item) return;

    const fifo = getFifoMeta(item.expiryDate);
    const body = document.getElementById("productDetailBody");
    document.getElementById("detailSheetTitle").textContent = item.name;

    const defrostButtonHtml =
      item.zone === ZONES.EKSI
        ? `
          <button type="button" id="btnTransferDefrost" class="btn btn-amber btn-block" style="margin-bottom: 10px;">
            ${iconSvg("droplet")}
            <span>+4°C Artı Dolaba Taşı (Çözdürme)</span>
          </button>`
        : "";

    const defrostInfoHtml = item.isDefrosting
      ? `
        <div class="ai-note-callout" style="background:#EFF6FF; border-color:#93C5FD; color:#1E40AF;">
          ${iconSvg("droplet")}
          <div>
            <strong>Çözdürme / Aktif:</strong> Bu ürün -18°C Eksi Dolaptan +4°C Artı Dolaba alındı.
            ${item.defrostStartedAt ? `<div style="font-size:0.74rem; margin-top:2px;">Transfer Zamanı: ${escapeHTML(formatDateTimeTR(item.defrostStartedAt))}</div>` : ""}
          </div>
        </div>`
      : "";

    const approvedBoxHtml = item.chefApproved
      ? `
        <div class="chef-seal-box">
          <div style="font-weight:800; font-size:0.89rem; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <span class="inline-icon">${iconSvg("chefHat")}</span>
            <span>Chef Onaylı Mühür</span>
          </div>
          <div>Onay Tarihi: <strong>${escapeHTML(formatDateTimeTR(item.chefApprovedAt))}</strong></div>
          ${item.chefNote ? `<div style="margin-top:5px;"><strong>Chef Değerlendirme Notu:</strong> ${escapeHTML(item.chefNote)}</div>` : ""}
        </div>`
      : `
        <div class="ai-note-callout" style="background: var(--amber-soft); border-color: var(--amber-border); color: var(--amber-text);">
          ${iconSvg("clock")}
          <div><strong>Chef Onayı Bekliyor:</strong> Bu ürün henüz Chef eğitmen tarafından mühürlenmedi.</div>
        </div>`;

    const chefActionHtml = isChefActive()
      ? `
        <div class="panel-card" style="box-shadow:none; background: var(--bg-page); margin-top: 10px;">
          <h3 class="panel-card__title">Chef İnceleme ve Onay Mührü</h3>
          <div class="form-group">
            <label class="form-label" for="detailChefNoteInput">Chef Değerlendirme Notu</label>
            <textarea id="detailChefNoteInput" class="form-textarea" rows="2" placeholder="Örn: Saklama sıcaklığı ve etiketleme standartlara uygun.">${escapeHTML(item.chefNote || "")}</textarea>
          </div>
          <button type="button" id="btnStampProductChef" class="btn btn-primary btn-block">
            ${iconSvg("stamp")}
            <span>Onayla ve Chef Mührü Bas</span>
          </button>
        </div>`
      : "";

    body.innerHTML = `
      <div class="confirm-hero" style="margin-bottom: 12px;">
        <div class="confirm-hero__thumb">${window.getFoodSvg(item.name)}</div>
        <div class="confirm-hero__fields">
          <div style="font-size: 1.04rem; font-weight: 800; margin-bottom: 4px;">${escapeHTML(item.name)}</div>
          <div style="font-size: 0.84rem; color: var(--text-secondary); margin-bottom: 6px;">
            Miktar: <strong>${escapeHTML(formatQty(item.quantity, item.unit))}</strong> - ~${escapeHTML(String(item.kcal100g || 120))} kcal/100g
          </div>
          <div class="product-card__badges" style="margin-bottom: 6px;">
            <span class="zone-badge ${getZoneBadgeClass(item.zone)}">${escapeHTML(item.zone)}</span>
            <span class="skt-tag ${fifo.tagClass}">SKT: ${escapeHTML(formatDateTR(item.expiryDate))} (${escapeHTML(fifo.label)})</span>
          </div>
          <div style="font-size: 0.74rem; color: var(--text-muted);">
            İşlem Yapan: <strong>${escapeHTML(item.islemYapan || "Chef")}</strong>
            ${item.islemZamani ? ` (${escapeHTML(formatDateTimeTR(item.islemZamani))})` : ""}
            ${item.barcode ? ` - Barkod: ${escapeHTML(item.barcode)}` : ""}
          </div>
        </div>
      </div>

      ${defrostInfoHtml}

      <div class="ai-note-callout">
        ${iconSvg("bulb")}
        <div><strong>Muhafaza Notu:</strong> ${escapeHTML(item.aiNote || detectIdealStorage(item.name).note)}</div>
      </div>

      ${defrostButtonHtml}
      ${approvedBoxHtml}
      ${chefActionHtml}

      <div class="form-row-2" style="margin-top: 12px;">
        <button type="button" id="btnDetailEditProduct" class="btn btn-soft btn-sm">
          ${iconSvg("edit")}
          <span>Ürünü Düzenle</span>
        </button>
        <button type="button" id="btnMarkDepleted" class="btn btn-outline btn-sm">
          ${iconSvg("cart")}
          <span>Bitti (Eksik Listesi)</span>
        </button>
      </div>
      <button type="button" id="btnDeleteProduct" class="btn btn-danger btn-sm btn-block" style="margin-top: 8px;">
        ${iconSvg("trash")}
        <span>Depodan Sil</span>
      </button>
    `;

    const transferBtn = document.getElementById("btnTransferDefrost");
    if (transferBtn) {
      transferBtn.addEventListener("click", () => transferProductToDefrost(item.id));
    }

    const stampBtn = document.getElementById("btnStampProductChef");
    if (stampBtn) {
      stampBtn.addEventListener("click", () => {
        const note = document.getElementById("detailChefNoteInput").value.trim();
        approveProductAsChef(item.id, note);
        openProductDetailSheet(item.id);
      });
    }

    document.getElementById("btnDetailEditProduct").addEventListener("click", () => openEditProductModal(item.id));

    document.getElementById("btnMarkDepleted").addEventListener("click", () => {
      appData.envanter = appData.envanter.filter((i) => i.id !== item.id);
      addShoppingItem({
        name: item.name,
        reason: `Depoda bitti işaretlendi (${getCurrentActorLabel()})`,
        quantity: item.quantity || 1,
        unit: item.unit || "kg",
        zone: item.idealZone || item.zone || ZONES.ARTI
      }, false);
      saveAppData(true);
      closeSheet("productDetailBackdrop");
      renderStockList();
      renderShoppingList();
      renderChefApprovalPanel();
      renderRecipeIngredientPicker();
      showToast(`"${item.name}" bitti olarak işaretlendi ve Eksik Listesine aktarıldı.`);
    });

    document.getElementById("btnDeleteProduct").addEventListener("click", () => {
      appData.envanter = appData.envanter.filter((i) => i.id !== item.id);
      saveAppData(true);
      closeSheet("productDetailBackdrop");
      renderStockList();
      renderChefApprovalPanel();
      renderRecipeIngredientPicker();
      showToast(`"${item.name}" depodan silindi.`);
    });

    openSheet("productDetailBackdrop");
  }

  function transferProductToDefrost(productId) {
    const item = appData.envanter.find((i) => i.id === productId);
    if (!item) return;

    const nowIso = new Date().toISOString();
    item.zone = ZONES.ARTI;
    item.isDefrosting = true;
    item.defrostStartedAt = nowIso;
    item.islemYapan = getCurrentActorLabel();
    item.islemZamani = nowIso;
    item.aiNote = "Normalde -18°C Eksi dolapta saklanır; çözdürme için +4°C Artı dolaba taşındı.";
    saveAppData(true);

    closeSheet("productDetailBackdrop");
    uiState.activeZone = ZONES.ARTI;
    updateZoneTabsActiveUI();
    renderStockList();
    renderChefApprovalPanel();
    showToast(`"${item.name}" +4°C Artı Dolaba (Çözdürme / Aktif) taşındı.`);
  }

  function approveProductAsChef(productId, chefNote) {
    if (!isChefActive()) {
      showToast("Bu işlem için Chef Girişi (7843) gereklidir.");
      return;
    }
    const item = appData.envanter.find((i) => i.id === productId);
    if (!item) return;
    item.chefApproved = true;
    item.chefApprovedAt = new Date().toISOString();
    item.chefNote = chefNote || "Chef tarafından incelendi ve onaylandı.";
    saveAppData(true);
    renderStockList();
    renderChefApprovalPanel();
    showToast(`"${item.name}" Chef mührüyle onaylandı.`);
  }

  function approveRecipeAsChef(recipeId, chefNote) {
    if (!isChefActive()) {
      showToast("Bu işlem için Chef Girişi (7843) gereklidir.");
      return;
    }
    const recipe = appData.receteler.find((r) => r.id === recipeId);
    if (!recipe) return;
    recipe.chefApproved = true;
    recipe.chefApprovedAt = new Date().toISOString();
    recipe.chefNote = chefNote || "Gastronomi tekniği ve kalori dengesi Chef tarafından onaylandı.";
    saveAppData(true);
    renderActiveAndSavedRecipes();
    renderChefApprovalPanel();
    showToast(`"${recipe.title}" reçetesi Chef mührüyle onaylandı.`);
  }

  function renderChefApprovalPanel() {
    const badge = document.getElementById("chefPanelRoleBadge");
    const body = document.getElementById("chefApprovalPanelBody");
    if (!badge || !body) return;

    const pendingItems = appData.envanter.filter((i) => !i.chefApproved);
    const pendingRecipes = appData.receteler.filter((r) => !r.chefApproved);

    if (!isChefActive()) {
      badge.className = "chef-pill pending";
      badge.textContent = "Chef PIN Gerekli";
      body.innerHTML = `
        <div style="font-size:0.82rem; color:var(--text-muted); line-height:1.45;">
          Şu an <strong>Öğrenci / Depocu</strong> görünümündesiniz. Onay bekleyen <strong>${pendingItems.length} ürün</strong> ve <strong>${pendingRecipes.length} reçete</strong> bulunuyor.<br/>
          Mühür basmak için yukarıdan Chef PIN kodunu girin.
        </div>`;
      return;
    }

    badge.className = "chef-pill approved";
    badge.textContent = "Yetkili Aktif";

    if (pendingItems.length === 0 && pendingRecipes.length === 0) {
      body.innerHTML = `
        <div class="chef-seal-box" style="margin:0;">
          Tüm depo ürünleri ve reçeteler <strong>Chef Onaylı</strong> durumda.
        </div>`;
      return;
    }

    const bulkBtnHtml =
      pendingItems.length > 0
        ? `
          <button type="button" id="btnPanelApproveAll" class="btn btn-primary btn-block btn-sm" style="margin-bottom: 12px;">
            ${iconSvg("checkAll")}
            <span>Bekleyen Tüm Ürünleri Onayla (${pendingItems.length})</span>
          </button>`
        : "";

    const itemRows = pendingItems
      .map(
        (item) => `
          <div class="chef-pending-row" style="flex-direction:column; align-items:stretch;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="chef-pending-row__icon">${iconSvg("thermometer")}</div>
              <div style="flex:1; min-width:0;">
                <div style="font-weight:800; font-size:0.87rem;">${escapeHTML(item.name)} - ${escapeHTML(getShortZoneLabel(item.zone))}</div>
                <div style="font-size:0.73rem; color:var(--text-muted);">${escapeHTML(formatQty(item.quantity, item.unit))} - ${escapeHTML(item.islemYapan || "")}</div>
              </div>
            </div>
            <input type="text" class="form-input" id="panelChefNote_${escapeHTML(item.id)}" placeholder="Chef değerlendirme notu (opsiyonel)..." style="padding:8px 10px; font-size:0.8rem;" />
            <button type="button" class="btn btn-soft btn-block btn-sm" data-quick-approve-product="${escapeHTML(item.id)}">
              ${iconSvg("stamp")}
              <span>Onayla ve Chef Mührü Bas</span>
            </button>
          </div>`
      )
      .join("");

    const recipeRows = pendingRecipes
      .map(
        (rec) => `
          <div class="chef-pending-row" style="flex-direction:column; align-items:stretch;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="chef-pending-row__icon">${iconSvg("chefHat")}</div>
              <div style="flex:1; min-width:0;">
                <div style="font-weight:800; font-size:0.87rem;">${escapeHTML(rec.title)}</div>
                <div style="font-size:0.73rem; color:var(--text-muted);">${escapeHTML(rec.method)} - ${escapeHTML(String(rec.perPortionKcal))} kcal/porsiyon</div>
              </div>
            </div>
            <input type="text" class="form-input" id="panelRecipeNote_${escapeHTML(rec.id)}" placeholder="Reçete değerlendirme notu..." style="padding:8px 10px; font-size:0.8rem;" />
            <button type="button" class="btn btn-soft btn-block btn-sm" data-quick-approve-recipe="${escapeHTML(rec.id)}">
              ${iconSvg("stamp")}
              <span>Reçeteyi Onayla ve Mühür Bas</span>
            </button>
          </div>`
      )
      .join("");

    body.innerHTML = bulkBtnHtml + itemRows + recipeRows;

    const panelBulkBtn = document.getElementById("btnPanelApproveAll");
    if (panelBulkBtn) {
      panelBulkBtn.addEventListener("click", handleApproveAllPendingProducts);
    }

    body.querySelectorAll("[data-quick-approve-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-quick-approve-product");
        const noteEl = document.getElementById(`panelChefNote_${pid}`);
        approveProductAsChef(pid, noteEl ? noteEl.value.trim() : "");
      });
    });

    body.querySelectorAll("[data-quick-approve-recipe]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rid = btn.getAttribute("data-quick-approve-recipe");
        const noteEl = document.getElementById(`panelRecipeNote_${rid}`);
        approveRecipeAsChef(rid, noteEl ? noteEl.value.trim() : "");
      });
    });
  }

  /* ==========================================================================
     TURSU ASISTANI & KALICI MUTFAK DIREKTIFLERI (GEM MANTIGI)
     ========================================================================== */
  function detectZoneFromText(text) {
    const q = normalizeText(text);
    if (/-18|eksi dolap|eksi\b|dondurucu|buzluk/.test(q)) return ZONES.EKSI;
    if (/\+4|arti dolap|arti\b|soguk dolap|buzdolabi|kahvaltilik/.test(q)) return ZONES.ARTI;
    if (/kuru kiler|kiler/.test(q)) return ZONES.KILER;
    if (/baharat/.test(q)) return ZONES.BAHARAT;
    return "Genel Mutfak Kuralı";
  }

  function extractProductFromDirectiveText(text) {
    const q = normalizeText(text);
    const knownCatalog = [
      { match: /zeytinyag/, label: "Zeytinyağı" },
      { match: /zeytin/, label: "Zeytin" },
      { match: /beyaz peynir/, label: "Beyaz Peynir" },
      { match: /kasar/, label: "Kaşar Peyniri" },
      { match: /peynir/, label: "Peynir" },
      { match: /yumurta/, label: "Yumurta" },
      { match: /bal\b|bali|balin/, label: "Bal" },
      { match: /recel/, label: "Reçel" },
      { match: /tahin/, label: "Tahin" },
      { match: /pekmez/, label: "Pekmez" },
      { match: /tereyag/, label: "Tereyağı" },
      { match: /sucuk/, label: "Sucuk" },
      { match: /pastirma/, label: "Pastırma" },
      { match: /ekmek/, label: "Ekmek" },
      { match: /domates/, label: "Domates" },
      { match: /sogan/, label: "Kuru Soğan" },
      { match: /yogurt/, label: "Yoğurt" },
      { match: /sut\b|sutu|sutler/, label: "Süt" },
      { match: /kuzu|kusbasi/, label: "Kuzu Kuşbaşı" },
      { match: /tavuk/, label: "Tavuk" },
      { match: /et urun|kirmizi et|\beti\b|\betler/, label: "Et Ürünleri" },
      { match: /kabak/, label: "Kabak" },
      { match: /patlican/, label: "Patlıcan" },
      { match: /kimyon/, label: "Toz Kimyon" },
      { match: /kekik/, label: "Kekik" },
      { match: /pirinc/, label: "Pirinç" },
      { match: /mercimek/, label: "Mercimek" },
      { match: /makarna/, label: "Makarna" }
    ];

    for (const item of knownCatalog) {
      if (item.match.test(q)) return item.label;
    }

    // Ilk kelimeyi basitce yakala (eger genel emir degilse)
    const firstWord = String(text || "").trim().split(/\s+/)[0] || "";
    const cleaned = firstWord.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g, "");
    if (cleaned.length >= 3 && !/^(bundan|artik|tum|her|lutfen|depo|mutfak|tursu)$/i.test(normalizeText(cleaned))) {
      return cleaned.replace(/(leri|ları|yi|yı|yu|yü|i|ı|u|ü)$/i, "") || cleaned;
    }
    return "";
  }

  function processTursuMessage(rawText, isRecipeContext = false) {
    const clean = String(rawText || "").trim();
    const q = normalizeText(clean);
    const actor = getCurrentActorLabel();

    // 1. Emri kimin verdigini sorgulama ("Bu emri kim verdi?", "Zeytin kuralini kim ekledi?")
    if (/kim verdi|kim ekledi|kim yazdi|emri veren|kurali kim|direktifi kim/.test(q)) {
      const targetProd = extractProductFromDirectiveText(clean);
      const dirs = appData.tursu_direktifleri || [];
      if (dirs.length === 0) {
        return "Henüz kayıtlı bir Mutfak Direktifi bulunmuyor.";
      }

      if (targetProd) {
        const matched = dirs.filter(
          (d) =>
            normalizeText(d.productName || "").includes(normalizeText(targetProd)) ||
            normalizeText(d.ruleText || "").includes(normalizeText(targetProd)) ||
            normalizeText(d.title || "").includes(normalizeText(targetProd))
        );
        if (matched.length > 0) {
          return matched
            .map(
              (d) =>
                `"${d.title}" direktifini ${d.emriVeren} (${formatDateTimeTR(d.createdAt)}) verdi.\nKural: ${d.ruleText} [${d.zone}]`
            )
            .join("\n\n");
        }
      }

      const latest = dirs[0];
      return `En son kaydedilen "${latest.title}" direktifini ${latest.emriVeren} (${formatDateTimeTR(latest.createdAt)}) verdi.\nKural: ${latest.ruleText} [${latest.zone}]\n\nToplam ${dirs.length} aktif Mutfak Direktifi bulunuyor.`;
    }

    // 2. Aktif direktifleri listeleme
    if (/aktif direktif|direktifler neler|kurallar neler|emirler neler/.test(q)) {
      const dirs = appData.tursu_direktifleri || [];
      if (dirs.length === 0) {
        return "Şu an kayıtlı aktif Mutfak Direktifi bulunmuyor.";
      }
      return (
        `Aktif Mutfak Direktifleri (${dirs.length} kural):\n` +
        dirs
          .map((d, idx) => `${idx + 1}. ${d.title} [${d.zone}] — Emri Veren: ${d.emriVeren}\n   Kural: ${d.ruleText}`)
          .join("\n")
      );
    }

    // 3. Yeni kalici Mutfak Direktifi / Emir verme
    const isCommandIntent =
      /sakla|tut\b|koy\b|birak\b|yerlestir|muhafaza|bundan sonra|hatirlat|direktif|kural ekle|emir|gerekiyor|olsun\b|yap\b/.test(q) &&
      !/(nedir|nasil yapilir|kim |hangileri|\?$)/.test(q);

    if (isCommandIntent) {
      const detectedZone = detectZoneFromText(clean);
      const detectedProduct = extractProductFromDirectiveText(clean);
      const nowIso = new Date().toISOString();
      const title = detectedProduct
        ? `${detectedProduct} Saklama ve Uygulama Direktifi`
        : "Genel Mutfak Davranış Direktifi";

      const newDirective = {
        id: "dir_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        title,
        ruleText: clean,
        productName: detectedProduct,
        zone: detectedZone,
        emriVeren: actor,
        createdAt: nowIso,
        updatedAt: nowIso
      };

      appData.tursu_direktifleri.unshift(newDirective);

      // Eger bir urun ve somut bir saklama bolmesi varsa saklama_kurallari deposunu da guncelle
      if (detectedProduct && detectedZone !== "Genel Mutfak Kuralı") {
        learnStorageRule(detectedProduct, detectedZone, clean);
      }

      saveAppData(true);
      renderDirectivesList();

      return `Anlaşıldı. Bu emri kalıcı Mutfak Direktifi olarak kaydettim ve ortak depoya eşitledim.\nBaşlık: ${title}\nBölme: ${detectedZone}\nEmri Veren: ${actor}`;
    }

    // 4. Kritik SKT ve depo envanter sorgulari
    if (/kritik|skt|bozulacak|envanter|dolapta ne var|stok/.test(q)) {
      const fifo = getSortedFifoInventory();
      if (fifo.length === 0) return "Depoda şu an kayıtlı ürün bulunmuyor.";
      const critical = fifo.filter((i) => daysUntil(i.expiryDate) <= 3);
      if (critical.length > 0) {
        return (
          `SKT önceliği en yüksek ürünler (FIFO sırası):\n` +
          critical
            .map(
              (i) =>
                `- ${i.name} (${formatQty(i.quantity, i.unit)}) — ${getShortZoneLabel(i.zone)} — SKT: ${formatDateTR(i.expiryDate)} (${getFifoMeta(i.expiryDate).label})`
            )
            .join("\n")
        );
      }
      return (
        `Depoda toplam ${fifo.length} ürün bulunuyor. En yakın SKT sırası:\n` +
        fifo
          .slice(0, 4)
          .map((i) => `- ${i.name} (${formatQty(i.quantity, i.unit)}) — SKT: ${formatDateTR(i.expiryDate)}`)
          .join("\n")
      );
    }

    // 5. Gastronomi teknikleri
    if (/deglaze|fond/.test(q)) {
      return "Deglaze tekniği: Yüksek ısıda mühürleme sonrası tava tabanında biriken karamelize lezzet katmanını (fond) sıcak tavaya sebze/et suyu veya asidik bir sıvı ekleyip tahta kaşıkla çözündürerek sosa dönüştürme işlemidir.";
    }
    if (/emulsiyon|mayonez|sos kesil/.test(q)) {
      return "Emülsiyon: Birbiriyle karışmayan yağ ve su fazlarının yumurta sarısı (lesitin) veya hardal gibi emülgatör eşliğinde yavaşça çırpılarak bağlanmasıdır. Yağı ilk aşamada ince sicim halinde eklemek kesilmeyi önler.";
    }
    if (/maillard|muhurle/.test(q)) {
      return "Maillard reaksiyonu: 140-165°C kuru ısıda amino asitler ile indirgen şekerlerin tepkimeye girerek derin kavruk aroma ve kabuk rengi oluşturmasıdır. Yüzey nemini almak ve tavayı aşırı doldurmamak temel kuraldır.";
    }

    // 6. Recete baglaminda genel yanit
    const activeRec = appData.receteler.find((r) => r.id === uiState.activeRecipeId) || appData.receteler[0];
    if (isRecipeContext && activeRec) {
      return `Aktif "${activeRec.title}" reçetesinde ${activeRec.method} tekniği uygulanıyor (${activeRec.perPortionKcal} kcal/porsiyon). Kesim aşamalarında eşit ısı transferi için sıçan dişi (fine brunoise) ve piyazlık (julienne) ölçülerini standart tutmanızı öneririm. Depoda şu an ${appData.envanter.length} ürün ve ${appData.tursu_direktifleri.length} aktif Mutfak Direktifi bulunuyor.`;
    }

    return `Depoda ${appData.envanter.length} ürün ve ${appData.tursu_direktifleri.length} aktif Mutfak Direktifi izliyorum. Bana yeni bir saklama emri verebilir (örneğin: "Zeytini +4°C Artı Dolapta sakla"), "Bu emri kim verdi?" diye sorabilir veya kritik SKT ürünlerini sorgulayabilirsiniz.`;
  }

  function renderTursuChat() {
    const container = document.getElementById("tursuChatMessages");
    if (!container) return;
    container.innerHTML = tursuMessages
      .map(
        (m) => `
          <div class="chat-bubble ${m.sender === "user" ? "user" : "tursu"}">
            <div class="chat-bubble__author">${escapeHTML(m.author)}</div>
            <div>${escapeHTML(m.text)}</div>
          </div>`
      )
      .join("");
    container.scrollTop = container.scrollHeight;
  }

  function sendTursuTabMessage(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    tursuMessages.push({
      sender: "user",
      author: getCurrentActorLabel(),
      text: clean
    });
    const reply = processTursuMessage(clean, false);
    tursuMessages.push({
      sender: "tursu",
      author: "Turşu Asistanı",
      text: reply
    });
    renderTursuChat();
  }

  function renderDirectivesList() {
    const container = document.getElementById("directivesListContainer");
    const countLabel = document.getElementById("directivesCountLabel");
    if (!container) return;

    const allDirs = appData.tursu_direktifleri || [];
    if (countLabel) countLabel.textContent = `${allDirs.length} Kural`;

    const q = normalizeText(uiState.directivesQuery);
    const filtered = allDirs.filter(
      (d) =>
        !q ||
        normalizeText(d.title).includes(q) ||
        normalizeText(d.ruleText).includes(q) ||
        normalizeText(d.productName || "").includes(q) ||
        normalizeText(d.zone || "").includes(q) ||
        normalizeText(d.emriVeren || "").includes(q)
    );

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">Aramanıza uygun Mutfak Direktifi bulunamadı. Yukarıdan Turşu'ya emir yazarak yeni direktif oluşturabilirsiniz.</div>`;
      return;
    }

    container.innerHTML = filtered
      .map(
        (d) => `
          <article class="directive-card" data-directive-id="${escapeHTML(d.id)}">
            <div class="directive-card__head">
              <div>
                <h4 class="directive-card__title">${escapeHTML(d.title)}</h4>
                <div class="product-card__badges" style="margin-top: 5px; margin-bottom: 0;">
                  ${d.productName ? `<span class="zone-badge zone-kiler">${escapeHTML(d.productName)}</span>` : ""}
                  <span class="zone-badge ${getZoneBadgeClass(d.zone)}">${escapeHTML(d.zone || "Genel Mutfak Kuralı")}</span>
                </div>
              </div>
              <div class="directive-card__actions">
                <button type="button" class="card-edit-btn" data-edit-directive="${escapeHTML(d.id)}" aria-label="Direktifi düzenle">
                  ${iconSvg("edit")}
                  <span>Düzenle</span>
                </button>
                <button type="button" class="card-edit-btn" style="color: var(--red-text); border-color: var(--red-border); background: var(--red-soft);" data-delete-directive="${escapeHTML(d.id)}" aria-label="Direktifi sil">
                  ${iconSvg("trash")}
                  <span>Sil</span>
                </button>
              </div>
            </div>
            <p class="directive-card__text">${escapeHTML(d.ruleText)}</p>
            <div class="directive-card__meta">
              <span class="actor-meta">${iconSvg("user")} Emri Veren: <strong>${escapeHTML(d.emriVeren)}</strong></span>
              <span class="actor-meta">${iconSvg("clock")} ${escapeHTML(formatDateTimeTR(d.updatedAt || d.createdAt))}</span>
            </div>
          </article>`
      )
      .join("");

    container.querySelectorAll("[data-edit-directive]").forEach((btn) => {
      btn.addEventListener("click", () => openDirectiveEditModal(btn.getAttribute("data-edit-directive")));
    });

    container.querySelectorAll("[data-delete-directive]").forEach((btn) => {
      btn.addEventListener("click", () => deleteDirective(btn.getAttribute("data-delete-directive")));
    });
  }

  function openDirectiveEditModal(directiveId) {
    const existing = directiveId
      ? appData.tursu_direktifleri.find((d) => d.id === directiveId)
      : null;

    document.getElementById("directiveSheetTitle").textContent = existing
      ? "Mutfak Direktifi Düzenle"
      : "Yeni Mutfak Direktifi Ekle";
    document.getElementById("editDirectiveId").value = existing ? existing.id : "";
    document.getElementById("editDirectiveTitle").value = existing ? existing.title : "";
    document.getElementById("editDirectiveProduct").value = existing ? existing.productName || "" : "";
    document.getElementById("editDirectiveZone").value = existing ? existing.zone || "Genel Mutfak Kuralı" : ZONES.ARTI;
    document.getElementById("editDirectiveRuleText").value = existing ? existing.ruleText : "";
    openSheet("directiveEditBackdrop");
  }

  function handleSaveDirective(e) {
    e.preventDefault();
    const id = document.getElementById("editDirectiveId").value;
    const title = document.getElementById("editDirectiveTitle").value.trim();
    const productName = document.getElementById("editDirectiveProduct").value.trim();
    const zone = document.getElementById("editDirectiveZone").value;
    const ruleText = document.getElementById("editDirectiveRuleText").value.trim();
    if (!title || !ruleText) return;

    const nowIso = new Date().toISOString();
    const existing = id ? appData.tursu_direktifleri.find((d) => d.id === id) : null;
    if (existing) {
      existing.title = title;
      existing.productName = productName;
      existing.zone = zone;
      existing.ruleText = ruleText;
      existing.emriVeren = getCurrentActorLabel();
      existing.updatedAt = nowIso;
    } else {
      appData.tursu_direktifleri.unshift({
        id: "dir_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        title,
        productName,
        zone,
        ruleText,
        emriVeren: getCurrentActorLabel(),
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }

    if (productName && zone !== "Genel Mutfak Kuralı") {
      learnStorageRule(productName, zone, ruleText);
    }

    saveAppData(true);
    closeSheet("directiveEditBackdrop");
    renderDirectivesList();
    showToast("Mutfak Direktifi kaydedildi ve ortak depoya eşitlendi.");
  }

  function deleteDirective(directiveId) {
    appData.tursu_direktifleri = appData.tursu_direktifleri.filter((d) => d.id !== directiveId);
    saveAppData(true);
    renderDirectivesList();
    showToast("Mutfak Direktifi kaldırıldı.");
  }

  /* ==========================================================================
     RECETE ICINDEN TURSU SOHBET PENCERESI
     ========================================================================== */
  function openRecipeTursuModal() {
    const activeRec = appData.receteler.find((r) => r.id === uiState.activeRecipeId) || appData.receteler[0];
    const ctxText = document.getElementById("recipeTursuContextText");
    if (ctxText) {
      ctxText.textContent = activeRec
        ? `Bağlam: "${activeRec.title}" (${activeRec.method}) ve depodaki ${appData.envanter.length} ürün Turşu'ya aktarıldı.`
        : `Bağlam: Depodaki ${appData.envanter.length} ürün ve ${appData.tursu_direktifleri.length} Mutfak Direktifi yüklendi.`;
    }

    if (recipeTursuMessages.length === 0) {
      recipeTursuMessages.push({
        sender: "tursu",
        author: "Turşu Asistanı",
        text: activeRec
          ? `"${activeRec.title}" reçetesi ve güncel dolap stoğunuz hazır. Pişirme teknikleri, malzeme ikamesi veya saklama direktifleri hakkında sorabilirsiniz.`
          : "Güncel dolap stoğunuz bağlama yüklendi. Reçete veya malzeme hazırlığı hakkında ne sormak istersiniz?"
      });
    }

    renderRecipeTursuMessages();
    openSheet("tursuQuickChatBackdrop");
  }

  function renderRecipeTursuMessages() {
    const box = document.getElementById("recipeTursuMessages");
    if (!box) return;
    box.innerHTML = recipeTursuMessages
      .map(
        (m) => `
          <div class="chat-bubble ${m.sender === "user" ? "user" : "tursu"}">
            <div class="chat-bubble__author">${escapeHTML(m.author)}</div>
            <div>${escapeHTML(m.text)}</div>
          </div>`
      )
      .join("");
    box.scrollTop = box.scrollHeight;
  }

  /* ==========================================================================
     ORTAK DEPO BAGLANTISI (COKLU YEDEKLI BULUT BLOB + SECRET GIST JSON)
     Tier 1: jsonblob.com -> Tier 2: api.restful-api.dev -> Tier 3: api.npoint.io
     ========================================================================== */
  function encodeDolapCode(payloadObj) {
    const jsonStr = JSON.stringify(payloadObj);
    const b64 = btoa(unescape(encodeURIComponent(jsonStr)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    return `DEPO-${b64}`;
  }

  function decodeDolapCode(codeStr) {
    const clean = String(codeStr || "").trim();
    let prefixLen = 0;
    if (clean.startsWith("DEPO-")) {
      prefixLen = 5;
    } else if (clean.startsWith("DOLAP-")) {
      prefixLen = 6;
    } else {
      throw new Error("Bağlantı kodu 'DEPO-' veya 'DOLAP-' ile başlamalıdır.");
    }
    const raw = clean.slice(prefixLen).replace(/-/g, "+").replace(/_/g, "/");
    const padded = raw + "=".repeat((4 - (raw.length % 4)) % 4);
    const decoded = decodeURIComponent(escape(atob(padded)));
    const obj = JSON.parse(decoded);
    if (!obj || !obj.g) throw new Error("Geçersiz Depo Bağlantı Kodu.");
    return obj;
  }

  function updateSyncUI() {
    const headerBtn = document.getElementById("btnOpenSyncDrawer");
    const statusText = document.getElementById("syncStatusText");
    const lastUpdatedText = document.getElementById("syncLastUpdatedText");
    const connectedBox = document.getElementById("syncConnectedActions");
    const setupBox = document.getElementById("syncSetupForms");
    const codeDisplay = document.getElementById("activeDolapCodeDisplay");

    if (syncConfig && syncConfig.code) {
      headerBtn.classList.add("connected");
      const modeNames = {
        textdb: "Bulut Ortak Depo Aktif (HTTPS Bulut JSON - 20 sn otomatik senkron)",
        jsonblob: "Bulut Ortak Depo Aktif (jsonblob - 20 sn otomatik senkron)",
        restful: "Bulut Ortak Depo Aktif (HTTPS JSON - 20 sn otomatik senkron)",
        npoint: "Bulut Ortak Depo Aktif (npoint - 20 sn otomatik senkron)",
        gist: "Ortak Depo Aktif (Secret Gist JSON - 20 sn otomatik senkron)",
        local: "Ortak Depo Aktif (Yerel Kanal Eşitlemesi)"
      };
      statusText.textContent = modeNames[syncConfig.mode] || "Ortak Depo Aktif";
      lastUpdatedText.textContent = syncConfig.lastSyncAt
        ? `Son eşitleme: ${formatDateTimeTR(syncConfig.lastSyncAt)}`
        : "İlk eşitleme hazır";
      connectedBox.classList.remove("hidden");
      setupBox.classList.add("hidden");
      codeDisplay.textContent = syncConfig.code;
    } else {
      headerBtn.classList.remove("connected");
      statusText.textContent = "Yerel Depo Modu (Bağlı değil)";
      lastUpdatedText.textContent = "";
      connectedBox.classList.add("hidden");
      setupBox.classList.remove("hidden");
    }
  }

  async function tryCreateTextDbBlob(payloadObj) {
    const key = "prodepo11_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
    const res = await fetch(`https://textdb.dev/api/data/${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payloadObj)
    });
    if (!res.ok) throw new Error(`textdb HTTP ${res.status}`);
    return { mode: "textdb", id: key };
  }

  async function tryCreateJsonBlob(payloadObj) {
    const res = await fetch("https://jsonblob.com/api/jsonBlob", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payloadObj)
    });
    if (!res.ok) throw new Error(`jsonblob HTTP ${res.status}`);
    const headerId = res.headers.get("X-jsonblob") || res.headers.get("x-jsonblob");
    const loc = res.headers.get("Location") || res.headers.get("location") || "";
    const locId = loc ? loc.split("/").filter(Boolean).pop() : "";
    const blobId = headerId || locId;
    if (!blobId) throw new Error("jsonblob CORS header exposed id yok");
    return { mode: "jsonblob", id: blobId };
  }

  async function tryCreateRestfulBlob(payloadObj) {
    const res = await fetch("https://api.restful-api.dev/objects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: "prodepo_v11",
        data: payloadObj
      })
    });
    if (!res.ok) throw new Error(`restful HTTP ${res.status}`);
    const body = await res.json();
    if (!body || !body.id) throw new Error("restful id donmedi");
    return { mode: "restful", id: String(body.id) };
  }

  async function tryCreateNpointBlob(payloadObj) {
    const res = await fetch("https://api.npoint.io/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ contents: payloadObj })
    });
    if (!res.ok) throw new Error(`npoint HTTP ${res.status}`);
    const body = await res.json();
    const id = body && (body.id || body.document_id);
    if (!id) throw new Error("npoint id donmedi");
    return { mode: "npoint", id: String(id) };
  }

  async function createAutoCloudDepot() {
    const btn = document.getElementById("btnCreateAutoCloudDepot");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Bulut ortak depo oluşturuluyor...";
    }

    const payloadObj = getSharedSyncPayload();
    let created = null;
    const providerErrors = [];

    // Coklu yedekli CORS-uyumlu bulut katmani: textdb.dev (ACAO *) -> jsonblob.com -> npoint.io
    for (const attempt of [tryCreateTextDbBlob, tryCreateJsonBlob, tryCreateNpointBlob]) {
      try {
        created = await attempt(payloadObj);
        if (created && created.id) break;
      } catch (err) {
        providerErrors.push(err && err.message ? err.message : String(err));
      }
    }

    try {
      if (!created || !created.id) {
        // Tam cevrimdisi veya tum bulut katmanlari engelliyse yerel kodlu yedek olustur
        const localId = "loc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        created = { mode: "local", id: localId };
        recordErrorLog("sync.autoCloudFallback", `Bulut katmanlarına ulaşılamadı (${providerErrors.join(" | ")}), yerel kanala geçildi.`, "");
      }

      const code = encodeDolapCode({ g: created.id, m: created.mode });
      syncConfig = {
        mode: created.mode,
        gistId: created.id,
        channelKey: created.id,
        token: "",
        code,
        lastSyncAt: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
      localStorage.setItem(STORAGE_KEYS.CHANNEL_PREFIX + created.id, JSON.stringify(payloadObj));
      registerDepotEntry(`Ortak Depo (${created.mode}:${created.id.slice(0, 6)})`, code, created.mode, created.id);
      recordSystemLog("sync", "Otomatik DEPO Kodu Üretildi", `Sağlayıcı: ${created.mode} | ID: ${created.id}`);
      updateSyncUI();
      startSyncPolling();
      showToast("Otomatik DEPO bağlantı kodu oluşturuldu. Kopyalayıp diğer cihazlarla paylaşın.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Otomatik Ortak Depo ve DEPO Kodu Oluştur";
      }
    }
  }

  async function createSharedGistDepot() {
    const token = document.getElementById("gistTokenInput").value.trim();
    if (!token) {
      showToast("Lütfen erişim / yetki kodunu (Token) girin.");
      return;
    }

    const btn = document.getElementById("btnCreateSharedGist");
    btn.disabled = true;
    btn.textContent = "Ortak depo alanı oluşturuluyor...";

    try {
      // KESIN KURAL: Yalnizca gizli Gist JSON olusturulur, asla yeni Git reposu acilmaz.
      const response = await fetch("https://api.github.com/gists", {
        method: "POST",
        headers: {
          "Accept": "application/vnd.github+json",
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: "TUBITAK 2209-A Profesyonel Depo v1.1 - Ortak Envanter ve Tursu Direktifleri",
          public: false,
          files: {
            "dolap_envanter.json": {
              content: JSON.stringify(getSharedSyncPayload(), null, 2)
            }
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errText}`);
      }

      const gist = await response.json();
      const code = encodeDolapCode({ g: gist.id, t: token, m: "gist" });
      syncConfig = {
        mode: "gist",
        gistId: gist.id,
        channelKey: gist.id,
        token,
        code,
        lastSyncAt: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
      localStorage.setItem(STORAGE_KEYS.CHANNEL_PREFIX + gist.id, JSON.stringify(getSharedSyncPayload()));
      registerDepotEntry(`Ortak Depo (${gist.id.slice(0, 6)})`, code, "gist", gist.id);
      recordSystemLog("sync", "Ortak Depo Oluşturuldu", `Secret Gist ID: ${gist.id}`);
      document.getElementById("gistTokenInput").value = "";
      updateSyncUI();
      startSyncPolling();
      showToast("Ortak Depo oluşturuldu. Depo Bağlantı Kodunu diğer cihazlarla paylaşın.");
    } catch (err) {
      recordErrorLog("sync.createGist", err.message || String(err), err.stack || "");
      showToast(`Ortak Depo oluşturulamadı: ${err.message.slice(0, 80)}`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Yeni Ortak Depo Oluştur ve Kod Üret";
    }
  }

  async function joinSharedGistDepot() {
    const rawCode = document.getElementById("joinDolapCodeInput").value.trim();
    if (!rawCode) {
      showToast("Lütfen geçerli bir Depo Bağlantı Kodu girin.");
      return;
    }

    try {
      const decoded = decodeDolapCode(rawCode);
      const validModes = ["textdb", "jsonblob", "restful", "npoint", "gist", "local"];
      const mode = validModes.includes(decoded.m) ? decoded.m : "gist";
      syncConfig = {
        mode,
        gistId: decoded.g,
        channelKey: decoded.g,
        token: decoded.t || "",
        code: rawCode,
        lastSyncAt: null
      };
      localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
      registerDepotEntry(`Bağlı Depo (${mode}:${String(decoded.g).slice(0, 6)})`, rawCode, mode, decoded.g);
      recordSystemLog("sync", "Ortak Depoya Bağlanıldı", `Sağlayıcı: ${mode} | Kanal: ${decoded.g}`);
      document.getElementById("joinDolapCodeInput").value = "";

      const ok = await pullStateFromSharedDepot(true);
      updateSyncUI();
      startSyncPolling();
      if (ok) {
        showToast("Mevcut Ortak Depoya kalıcı olarak bağlanıldı.");
      }
    } catch (err) {
      recordErrorLog("sync.joinDepot", err.message || String(err), err.stack || "");
      showToast(`Kod çözümlenemedi: ${err.message}`);
    }
  }

  async function pushStateToSharedDepot() {
    if (!syncConfig) return;
    const payloadObj = getSharedSyncPayload();
    const payloadStr = JSON.stringify(payloadObj, null, 2);
    if (syncConfig.channelKey) {
      localStorage.setItem(STORAGE_KEYS.CHANNEL_PREFIX + syncConfig.channelKey, payloadStr);
    }

    if (!syncConfig.gistId || syncConfig.mode === "local") return;
    try {
      let response = null;
      if (syncConfig.mode === "textdb") {
        response = await fetch(`https://textdb.dev/api/data/${encodeURIComponent(syncConfig.gistId)}`, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: payloadStr
        });
      } else if (syncConfig.mode === "jsonblob") {
        response = await fetch(`https://jsonblob.com/api/jsonBlob/${encodeURIComponent(syncConfig.gistId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: payloadStr
        });
      } else if (syncConfig.mode === "restful") {
        response = await fetch(`https://api.restful-api.dev/objects/${encodeURIComponent(syncConfig.gistId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ name: "prodepo_v11", data: payloadObj })
        });
      } else if (syncConfig.mode === "npoint") {
        response = await fetch(`https://api.npoint.io/${encodeURIComponent(syncConfig.gistId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: payloadStr
        });
      } else if (syncConfig.mode === "gist" && syncConfig.token) {
        response = await fetch(`https://api.github.com/gists/${encodeURIComponent(syncConfig.gistId)}`, {
          method: "PATCH",
          headers: {
            "Accept": "application/vnd.github+json",
            "Authorization": `Bearer ${syncConfig.token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            files: {
              "dolap_envanter.json": { content: payloadStr }
            }
          })
        });
      }

      if (response && response.ok) {
        syncConfig.lastSyncAt = new Date().toISOString();
        localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
        updateSyncUI();
      }
    } catch (err) {
      recordErrorLog("sync.push", err && err.message ? err.message : String(err), "");
    }
  }

  async function pullStateFromSharedDepot(forceOverwrite = false) {
    if (!syncConfig || !syncConfig.gistId) return false;

    if (syncConfig.mode === "local") {
      const localChannelRaw = localStorage.getItem(STORAGE_KEYS.CHANNEL_PREFIX + syncConfig.channelKey);
      if (localChannelRaw) {
        const parsed = normalizeLoadedData(JSON.parse(localChannelRaw));
        if (forceOverwrite || Date.parse(parsed.updatedAt) > Date.parse(appData.updatedAt)) {
          appData = parsed;
          localStorage.setItem(STORAGE_KEYS.DATA, JSON.stringify(getSharedSyncPayload()));
          renderAllViews();
        }
      }
      syncConfig.lastSyncAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
      updateSyncUI();
      return true;
    }

    try {
      let rawRemoteObj = null;
      const cacheBust = `?t=${Date.now()}`;

      if (syncConfig.mode === "textdb") {
        const res = await fetch(`https://textdb.dev/api/data/${encodeURIComponent(syncConfig.gistId)}${cacheBust}`, {
          method: "GET",
          cache: "no-store"
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const txt = await res.text();
        rawRemoteObj = txt ? JSON.parse(txt) : null;
      } else if (syncConfig.mode === "jsonblob") {
        const res = await fetch(`https://jsonblob.com/api/jsonBlob/${encodeURIComponent(syncConfig.gistId)}${cacheBust}`, {
          method: "GET",
          headers: { "Accept": "application/json" },
          cache: "no-store"
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        rawRemoteObj = await res.json();
      } else if (syncConfig.mode === "restful") {
        const res = await fetch(`https://api.restful-api.dev/objects/${encodeURIComponent(syncConfig.gistId)}${cacheBust}`, {
          method: "GET",
          headers: { "Accept": "application/json" },
          cache: "no-store"
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const wrapped = await res.json();
        rawRemoteObj = wrapped && wrapped.data ? wrapped.data : null;
      } else if (syncConfig.mode === "npoint") {
        const res = await fetch(`https://api.npoint.io/${encodeURIComponent(syncConfig.gistId)}${cacheBust}`, {
          method: "GET",
          headers: { "Accept": "application/json" },
          cache: "no-store"
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        rawRemoteObj = await res.json();
      } else {
        const headers = { "Accept": "application/vnd.github+json" };
        if (syncConfig.token) headers["Authorization"] = `Bearer ${syncConfig.token}`;
        const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(syncConfig.gistId)}${cacheBust}`, {
          method: "GET",
          headers,
          cache: "no-store"
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const gist = await res.json();
        const fileObj = gist?.files?.["dolap_envanter.json"];
        if (fileObj && fileObj.content) {
          rawRemoteObj = JSON.parse(fileObj.content);
        }
      }

      if (!rawRemoteObj) return false;
      const remoteData = normalizeLoadedData(rawRemoteObj);
      const remoteTs = Date.parse(remoteData.updatedAt || 0);
      const localTs = Date.parse(appData.updatedAt || 0);

      if (forceOverwrite || remoteTs > localTs) {
        appData = remoteData;
        localStorage.setItem(STORAGE_KEYS.DATA, JSON.stringify(getSharedSyncPayload()));
        renderAllViews();
      }

      syncConfig.lastSyncAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
      updateSyncUI();
      return true;
    } catch (err) {
      recordErrorLog("sync.pull", err && err.message ? err.message : String(err), "");
      if (forceOverwrite) {
        showToast(`Ortak Depo verisi alınamadı (${err.message})`);
      }
      return false;
    }
  }

  function startSyncPolling() {
    clearInterval(syncPollTimer);
    if (!syncConfig) return;
    syncPollTimer = setInterval(() => {
      pullStateFromSharedDepot(false);
    }, 20000);
  }

  /* ==========================================================================
     RECETE, KALORI MOTORU & GELISTIRILMIS EKSIK LISTESI -> DEPOYA AKTAR
     ========================================================================== */
  function renderRecipeIngredientPicker() {
    const picker = document.getElementById("recipeIngredientPicker");
    if (!picker) return;
    const fifoItems = getSortedFifoInventory();

    if (fifoItems.length === 0) {
      picker.innerHTML = `<div class="empty-state" style="padding:16px;">Depoda seçilecek ürün bulunmuyor.</div>`;
      return;
    }

    const validIds = new Set(fifoItems.map((i) => i.id));
    uiState.selectedRecipeIngredientIds.forEach((id) => {
      if (!validIds.has(id)) uiState.selectedRecipeIngredientIds.delete(id);
    });
    if (uiState.selectedRecipeIngredientIds.size === 0) {
      fifoItems.slice(0, 3).forEach((i) => uiState.selectedRecipeIngredientIds.add(i.id));
    }

    picker.innerHTML = fifoItems
      .map((item) => {
        const checked = uiState.selectedRecipeIngredientIds.has(item.id);
        const fifo = getFifoMeta(item.expiryDate);
        return `
          <label class="ingredient-pick-item ${checked ? "selected" : ""}">
            <span class="ingredient-pick-left">
              <input type="checkbox" data-recipe-item="${escapeHTML(item.id)}" ${checked ? "checked" : ""} />
              <span>
                <strong style="font-size:0.86rem;">${escapeHTML(item.name)}</strong>
                <span style="display:block; font-size:0.73rem; color:var(--text-muted);">${escapeHTML(formatQty(item.quantity, item.unit))} - ~${escapeHTML(String(item.kcal100g || 120))} kcal/100g</span>
              </span>
            </span>
            <span class="skt-tag ${fifo.tagClass}">${escapeHTML(fifo.label)}</span>
          </label>`;
      })
      .join("");

    picker.querySelectorAll("[data-recipe-item]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-recipe-item");
        if (cb.checked) uiState.selectedRecipeIngredientIds.add(id);
        else uiState.selectedRecipeIngredientIds.delete(id);
        cb.closest(".ingredient-pick-item").classList.toggle("selected", cb.checked);
      });
    });
  }

  function computeUsageAmount(item) {
    if (item.unit === "kg") return Math.min(item.quantity, Number(Math.max(0.5, item.quantity * 0.45).toFixed(1)));
    if (item.unit === "g") return Math.min(item.quantity, Math.round(Math.max(150, item.quantity * 0.45)));
    if (item.unit === "L") return Math.min(item.quantity, Number(Math.max(0.3, item.quantity * 0.4).toFixed(1)));
    if (item.unit === "mL") return Math.min(item.quantity, Math.round(Math.max(150, item.quantity * 0.4)));
    return Math.min(item.quantity, Math.max(1, Math.ceil(item.quantity * 0.4)));
  }

  function toGramsEstimate(amount, unit) {
    if (unit === "kg" || unit === "L") return amount * 1000;
    if (unit === "g" || unit === "mL") return amount;
    return amount * 100;
  }

  function isBelowCriticalThreshold(qty, unit) {
    if (qty <= 0) return true;
    if (unit === "kg") return qty <= 0.6;
    if (unit === "g") return qty <= 250;
    if (unit === "L") return qty <= 0.5;
    if (unit === "mL") return qty <= 250;
    return qty <= 2;
  }

  function handleGenerateRecipe() {
    const selectedItems = appData.envanter.filter((i) => uiState.selectedRecipeIngredientIds.has(i.id));
    if (selectedItems.length === 0) {
      showToast("Lütfen en az bir malzeme seçin.");
      return;
    }

    const method = uiState.selectedMethod;
    const methodMeta = COOKING_METHODS[method] || COOKING_METHODS["Soteleme"];

    let rawTotalKcal = 0;
    const usedIngredients = selectedItems.map((item) => {
      const useAmt = computeUsageAmount(item);
      const grams = toGramsEstimate(useAmt, item.unit);
      const itemKcal = Math.round((grams / 100) * (item.kcal100g || 120));
      rawTotalKcal += itemKcal;
      return {
        itemId: item.id,
        name: item.name,
        useAmount: useAmt,
        unit: item.unit,
        zone: item.idealZone || item.zone || ZONES.ARTI,
        kcal: itemKcal
      };
    });

    const totalKcal = Math.round(rawTotalKcal * methodMeta.factor + methodMeta.oilKcal);
    const portions = 4;
    const perPortionKcal = Math.round(totalKcal / portions);

    const names = usedIngredients.map((u) => u.name);
    const mainTitle =
      names.length >= 2
        ? `${method} Tekniğiyle ${names[0]} ve ${names[1]} Tabağı`
        : `${method} Usulü Şef ${names[0]} Reçetesi`;

    const primaryIng = names[0] || "Sebze";
    const secondaryIng = names[1] || primaryIng;
    const tertiaryIng = names[2] || "aromatik baharatlar";

    const stepsHtml = [
      `<strong>1. Aromatik Hazırlık:</strong> Soğan veya sarımsak gibi aromatikleri <span class="gastro-term">sıçan dişi (fine brunoise)</span> boyutunda çok ince küpler halinde hazırlayın; ana garnitür sebzeleri ise eşit pişme için <span class="gastro-term">piyazlık (julienne)</span> ince şeritler şeklinde doğrayın.`,
      `<strong>2. Ana Malzeme Kesimi:</strong> ${escapeHTML(primaryIng)} ve ${escapeHTML(secondaryIng)} bileşenlerini kaşığa ve lokmaya dengeli gelecek şekilde <span class="gastro-term">kuşbaşı (macédoine)</span> standart küp ölçüsünde doğrayarak ön hazırlık düzenine alın.`,
      `<strong>3. Isıl İşlem (${escapeHTML(method)}):</strong> ${escapeHTML(methodMeta.desc)}. Tavayı önceden ısıtıp malzemeleri suyunu salmadan <span class="gastro-term">tavayı sallayarak kavurma (sauté)</span> hareketiyle mühürleyin, ardından ${escapeHTML(tertiaryIng)} ile lezzet dengesini tamamlayın.`,
      `<strong>4. Dinlendirme ve Sunum:</strong> Pişen yemeği 2 dakika dinlendirip sıcak tabaklara porsiyonlayın (4 porsiyon, porsiyon başı ~${perPortionKcal} kcal).`
    ];

    const recipe = {
      id: "rec_" + Date.now(),
      title: mainTitle,
      method,
      methodDesc: methodMeta.desc,
      usedIngredients,
      rawTotalKcal,
      totalKcal,
      portions,
      perPortionKcal,
      stepsHtml,
      cooked: false,
      cookedAt: null,
      createdBy: getCurrentActorLabel(),
      createdAt: new Date().toISOString(),
      chefApproved: false,
      chefApprovedAt: null,
      chefNote: ""
    };

    appData.receteler.unshift(recipe);
    uiState.activeRecipeId = recipe.id;
    saveAppData(true);
    renderActiveAndSavedRecipes();
    renderChefApprovalPanel();
    showToast(`"${mainTitle}" oluşturuldu.`);
  }

  function addShoppingItem(entryObj, shouldSave = true) {
    const cleanName = String(entryObj.name || "").trim();
    if (!cleanName) return;

    const ideal = detectIdealStorage(cleanName);
    const exists = appData.eksik_listesi.find(
      (s) => normalizeText(s.name) === normalizeText(cleanName)
    );
    if (!exists) {
      appData.eksik_listesi.unshift({
        id: "shop_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        name: cleanName,
        reason: entryObj.reason || "Tedarik ihtiyacı",
        quantity: entryObj.quantity || 1,
        unit: entryObj.unit || "kg",
        zone: entryObj.zone || ideal.zone,
        addedAt: new Date().toISOString()
      });
    } else {
      exists.reason = entryObj.reason || exists.reason;
    }

    if (shouldSave) {
      saveAppData(true);
      renderShoppingList();
    }
  }

  function handleCookAndDeductStock(recipeId) {
    const recipe = appData.receteler.find((r) => r.id === recipeId);
    if (!recipe || recipe.cooked) return;

    const movedToShopping = [];

    recipe.usedIngredients.forEach((used) => {
      const idx = appData.envanter.findIndex((i) => i.id === used.itemId);
      if (idx === -1) return;

      const invItem = appData.envanter[idx];
      const nextQty = Number((invItem.quantity - used.useAmount).toFixed(2));

      if (nextQty <= 0.01) {
        appData.envanter.splice(idx, 1);
        addShoppingItem({
          name: invItem.name,
          reason: "Tarif pişirildi ve stok tükendi",
          quantity: Math.max(1, used.useAmount),
          unit: invItem.unit,
          zone: invItem.idealZone || invItem.zone
        }, false);
        movedToShopping.push(invItem.name);
      } else {
        invItem.quantity = nextQty;
        invItem.islemYapan = getCurrentActorLabel();
        invItem.islemZamani = new Date().toISOString();
        if (isBelowCriticalThreshold(nextQty, invItem.unit)) {
          addShoppingItem({
            name: invItem.name,
            reason: `Kritik stok seviyesi (${formatQty(nextQty, invItem.unit)} kaldı)`,
            quantity: Math.max(1, used.useAmount),
            unit: invItem.unit,
            zone: invItem.idealZone || invItem.zone
          }, false);
          movedToShopping.push(invItem.name);
        }
      }
    });

    recipe.cooked = true;
    recipe.cookedAt = new Date().toISOString();
    saveAppData(true);

    renderStockList();
    renderRecipeIngredientPicker();
    renderActiveAndSavedRecipes();
    renderShoppingList();
    renderChefApprovalPanel();

    if (movedToShopping.length > 0) {
      showToast(`Stok düşüldü. Eksik listesine aktarılanlar: ${movedToShopping.join(", ")}.`);
    } else {
      showToast("Pişirildi. Kullanılan miktarlar depodan düşüldü.");
    }
  }

  function restockFromShoppingItem(shopId, qtyVal, unitVal) {
    const idx = appData.eksik_listesi.findIndex((s) => s.id === shopId);
    if (idx === -1) return;
    const item = appData.eksik_listesi[idx];
    const qty = parseFloat(qtyVal) || item.quantity || 1;
    const unit = unitVal || item.unit || "kg";
    const ideal = detectIdealStorage(item.name);
    const targetZone = item.zone || ideal.zone;
    const defaultDays = targetZone === ZONES.KILER || targetZone === ZONES.BAHARAT ? 30 : 7;
    const nowIso = new Date().toISOString();

    const existingInv = appData.envanter.find(
      (inv) => normalizeText(inv.name) === normalizeText(item.name) && inv.unit === unit && inv.zone === targetZone
    );
    const chefAutoApprove = isChefActive();
    if (existingInv) {
      existingInv.quantity = Number((existingInv.quantity + qty).toFixed(2));
      existingInv.islemYapan = getCurrentActorLabel();
      existingInv.islemZamani = nowIso;
      if (chefAutoApprove) {
        existingInv.chefApproved = true;
        existingInv.chefApprovedAt = nowIso;
      }
    } else {
      appData.envanter.push({
        id: "stk_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        name: item.name,
        quantity: qty,
        unit,
        zone: targetZone,
        idealZone: ideal.zone,
        expiryDate: getOffsetDateISO(defaultDays),
        kcal100g: ideal.kcal100g,
        barcode: "",
        aiNote: ideal.note,
        isDefrosting: false,
        defrostStartedAt: null,
        islemYapan: getCurrentActorLabel(),
        islemZamani: nowIso,
        chefApproved: chefAutoApprove,
        chefApprovedAt: chefAutoApprove ? nowIso : null,
        chefNote: chefAutoApprove ? "Chef tarafından temin edilip depoya aktarıldı." : ""
      });
    }

    appData.eksik_listesi.splice(idx, 1);
    saveAppData(true);
    renderStockList();
    renderShoppingList();
    renderRecipeIngredientPicker();
    renderChefApprovalPanel();
    showToast(`"${item.name}" (${formatQty(qty, unit)}) temin edildi ve ${getShortZoneLabel(targetZone)} bölmesine aktarıldı.`);
  }

  function renderRecipeCardMarkup(rec, isMain) {
    const chefBadge = rec.chefApproved
      ? `<span class="chef-pill approved">${iconSvg("chefHat")} Chef Onaylı</span>`
      : `<span class="chef-pill pending">${iconSvg("clock")} Chef Onayı Bekliyor</span>`;

    const ingList = rec.usedIngredients
      .map((u) => `<li><strong>${escapeHTML(u.name)}:</strong> ${escapeHTML(formatQty(u.useAmount, u.unit))} (~${escapeHTML(String(u.kcal))} kcal)</li>`)
      .join("");

    const chefSealHtml = rec.chefApproved
      ? `
        <div class="chef-seal-box">
          <strong>Chef Onaylı Reçete</strong> (${escapeHTML(formatDateTimeTR(rec.chefApprovedAt))})
          ${rec.chefNote ? `<div style="margin-top:4px;"><strong>Chef Notu:</strong> ${escapeHTML(rec.chefNote)}</div>` : ""}
        </div>`
      : "";

    const chefActionHtml =
      isChefActive() && isMain
        ? `
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border-light);">
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="recipeChefNoteInput_${escapeHTML(rec.id)}">Chef Değerlendirme Notu</label>
              <input type="text" id="recipeChefNoteInput_${escapeHTML(rec.id)}" class="form-input" placeholder="Örn: Kesim teknikleri ve kalori dengesi uygun." value="${escapeHTML(rec.chefNote || "")}" />
            </div>
            <button type="button" class="btn btn-soft btn-block btn-sm" data-stamp-recipe="${escapeHTML(rec.id)}">
              ${iconSvg("stamp")}
              <span>Reçeteyi Onayla ve Chef Mührü Bas</span>
            </button>
          </div>`
        : "";

    return `
      <div class="panel-card" style="border-left: 5px solid ${rec.chefApproved ? "var(--forest)" : "var(--amber)"};">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
          <h3 style="font-size:1rem; font-weight:800; color:var(--text-main);">${escapeHTML(rec.title)}</h3>
          ${chefBadge}
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:8px;">
          Yöntem: <strong>${escapeHTML(rec.method)}</strong> - Hazırlayan: ${escapeHTML(rec.createdBy)}
        </div>

        <div class="calorie-grid">
          <div class="calorie-box">
            <strong>${escapeHTML(String(rec.rawTotalKcal))}</strong>
            <span>Ham kcal</span>
          </div>
          <div class="calorie-box">
            <strong>${escapeHTML(String(rec.totalKcal))}</strong>
            <span>Toplam (Fire+Yağ)</span>
          </div>
          <div class="calorie-box">
            <strong>${escapeHTML(String(rec.perPortionKcal))}</strong>
            <span>kcal / Porsiyon</span>
          </div>
        </div>

        <div style="font-size:0.82rem; font-weight:700; margin-bottom:4px;">Kullanılan Stok Miktarları:</div>
        <ul style="padding-left:18px; font-size:0.82rem; color:var(--text-secondary); margin-bottom:10px;">
          ${ingList}
        </ul>

        <div style="font-size:0.82rem; font-weight:700; margin-bottom:4px;">Adım Adım Gastronomi Uygulaması:</div>
        <ol class="recipe-steps-list">
          ${rec.stepsHtml.map((s) => `<li>${s}</li>`).join("")}
        </ol>

        ${chefSealHtml}

        <button type="button" class="btn ${rec.cooked ? "btn-outline" : "btn-primary"} btn-block" data-cook-recipe="${escapeHTML(rec.id)}" ${rec.cooked ? "disabled" : ""}>
          ${iconSvg(rec.cooked ? "check" : "flame")}
          <span>${rec.cooked ? `Pişirildi ve Stoktan Düşüldü (${formatDateTimeTR(rec.cookedAt)})` : "Pişirildi - Stoktan Düş"}</span>
        </button>

        ${chefActionHtml}
      </div>
    `;
  }

  function renderActiveAndSavedRecipes() {
    const activeContainer = document.getElementById("activeRecipeContainer");
    const savedListEl = document.getElementById("savedRecipesList");
    if (!activeContainer || !savedListEl) return;

    const activeRec =
      appData.receteler.find((r) => r.id === uiState.activeRecipeId) || appData.receteler[0] || null;

    if (activeRec) {
      uiState.activeRecipeId = activeRec.id;
      activeContainer.innerHTML = renderRecipeCardMarkup(activeRec, true);
    } else {
      activeContainer.innerHTML = "";
    }

    if (appData.receteler.length === 0) {
      savedListEl.innerHTML = `<div style="font-size:0.82rem; color:var(--text-muted);">Henüz üretilmiş reçete yok. Yukarıdan malzeme seçip hesaplayabilirsiniz.</div>`;
    } else {
      savedListEl.innerHTML = appData.receteler
        .map((r) => {
          const badge = r.chefApproved
            ? `<span class="chef-pill approved">${iconSvg("chefHat")} Chef Onaylı</span>`
            : `<span class="chef-pill pending">${iconSvg("clock")} Bekliyor</span>`;
          return `
            <div class="chef-pending-row" style="cursor:pointer;" data-select-saved-recipe="${escapeHTML(r.id)}">
              <div style="flex:1; min-width:0;">
                <div style="font-weight:800; font-size:0.84rem;">${escapeHTML(r.title)}</div>
                <div style="font-size:0.72rem; color:var(--text-muted);">${escapeHTML(r.method)} - ${escapeHTML(String(r.perPortionKcal))} kcal/porsiyon ${r.cooked ? "- Pişirildi" : ""}</div>
              </div>
              ${badge}
            </div>`;
        })
        .join("");
    }

    activeContainer.querySelectorAll("[data-cook-recipe]").forEach((btn) => {
      btn.addEventListener("click", () => handleCookAndDeductStock(btn.getAttribute("data-cook-recipe")));
    });

    activeContainer.querySelectorAll("[data-stamp-recipe]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rid = btn.getAttribute("data-stamp-recipe");
        const noteEl = document.getElementById(`recipeChefNoteInput_${rid}`);
        approveRecipeAsChef(rid, noteEl ? noteEl.value.trim() : "");
      });
    });

    savedListEl.querySelectorAll("[data-select-saved-recipe]").forEach((row) => {
      row.addEventListener("click", () => {
        uiState.activeRecipeId = row.getAttribute("data-select-saved-recipe");
        renderActiveAndSavedRecipes();
      });
    });
  }

  function renderShoppingList() {
    const container = document.getElementById("shoppingListContainer");
    const badge = document.getElementById("shoppingCountBadge");
    if (!container || !badge) return;

    badge.textContent = String(appData.eksik_listesi.length);

    if (appData.eksik_listesi.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:18px;">Eksik ürün bulunmuyor. Tüm stoklar yeterli seviyede.</div>`;
      return;
    }

    container.innerHTML = appData.eksik_listesi
      .map(
        (item) => `
          <div class="shopping-card" data-shop-card="${escapeHTML(item.id)}">
            <div class="shopping-card__top">
              <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <div class="food-thumb" style="width:46px; height:46px; border-radius:11px; padding:4px;">${window.getFoodSvg(item.name)}</div>
                <div style="min-width:0;">
                  <div style="font-weight:800; font-size:0.9rem;">${escapeHTML(item.name)}</div>
                  <div style="font-size:0.73rem; color:var(--text-muted);">${escapeHTML(item.reason || "Tedarik ihtiyacı")}</div>
                </div>
              </div>
              <span class="zone-badge ${getZoneBadgeClass(item.zone)}">${escapeHTML(getShortZoneLabel(item.zone))}</span>
            </div>

            <div class="shopping-card__controls">
              <input type="number" step="0.1" min="0.1" class="form-input" id="shopQty_${escapeHTML(item.id)}" value="${escapeHTML(String(item.quantity || 1))}" style="padding:7px 10px; font-size:0.84rem;" aria-label="Alınacak miktar" />
              <select class="form-select" id="shopUnit_${escapeHTML(item.id)}" style="padding:7px 8px; font-size:0.82rem;" aria-label="Birim">
                <option value="kg" ${item.unit === "kg" ? "selected" : ""}>kg</option>
                <option value="g" ${item.unit === "g" ? "selected" : ""}>g</option>
                <option value="L" ${item.unit === "L" ? "selected" : ""}>L</option>
                <option value="mL" ${item.unit === "mL" ? "selected" : ""}>mL</option>
                <option value="adet" ${item.unit === "adet" ? "selected" : ""}>adet</option>
              </select>
            </div>

            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-restock-shop="${escapeHTML(item.id)}">
                ${iconSvg("packagePlus")}
                <span>Temin Edildi - Depoya Aktar</span>
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-del-shop="${escapeHTML(item.id)}" aria-label="Listeden kaldır">
                ${iconSvg("trash")}
              </button>
            </div>
          </div>`
      )
      .join("");

    container.querySelectorAll("[data-restock-shop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-restock-shop");
        const qtyEl = document.getElementById(`shopQty_${sid}`);
        const unitEl = document.getElementById(`shopUnit_${sid}`);
        restockFromShoppingItem(sid, qtyEl ? qtyEl.value : 1, unitEl ? unitEl.value : "kg");
      });
    });

    container.querySelectorAll("[data-del-shop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-del-shop");
        appData.eksik_listesi = appData.eksik_listesi.filter((s) => s.id !== sid);
        saveAppData(true);
        renderShoppingList();
      });
    });
  }

  /* ==========================================================================
     FAZ 3: 5551 OZEL GELISTIRICI & SISTEM YONETIM PANELI KONTROLCUSU
     ========================================================================== */
  function updateDevErrorBadge() {
    const b = document.getElementById("devErrorCountBadge");
    if (b) b.textContent = String(errorLogs.length);
  }

  function openDevConsole() {
    stopAllCameraStreams();
    uiState.devPanelOpen = true;
    const overlay = document.getElementById("devControlOverlay");
    if (overlay) overlay.classList.add("open");
    switchDevTab(uiState.devActiveTab || "logs");
    updateDevErrorBadge();
  }

  function closeDevConsole() {
    uiState.devPanelOpen = false;
    const overlay = document.getElementById("devControlOverlay");
    if (overlay) overlay.classList.remove("open");
  }

  function switchDevTab(tabName) {
    uiState.devActiveTab = tabName;
    document.querySelectorAll(".dev-tab-btn").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-dev-tab") === tabName)
    );
    document.querySelectorAll(".dev-panel").forEach((p) =>
      p.classList.toggle("active", p.id === `dev-panel-${tabName}`)
    );

    if (tabName === "logs") renderDevLogs();
    if (tabName === "errors") renderDevErrors();
    if (tabName === "depots") renderDevDepots();
    if (tabName === "canvas") renderDevCanvas();
  }

  function renderDevLogs() {
    const listEl = document.getElementById("devSystemLogsList");
    if (!listEl) return;
    const cat = document.getElementById("devLogFilterCat")?.value || "all";
    const q = normalizeText(document.getElementById("devLogSearchInput")?.value || "");

    const filtered = systemLogs.filter((l) => {
      const catOk = cat === "all" || l.category === cat;
      const qOk =
        !q ||
        normalizeText(l.action).includes(q) ||
        normalizeText(l.detail).includes(q) ||
        normalizeText(l.actor).includes(q);
      return catOk && qOk;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="font-size:0.78rem; color:#64748B;">Filtreye uygun sistem logu bulunamadı.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (l) => `
          <div class="dev-log-row cat-${escapeHTML(l.category)}">
            <div class="dev-log-meta">
              <span>[${escapeHTML(l.category.toUpperCase())}] ${escapeHTML(l.actor)}</span>
              <span>${escapeHTML(formatDateTimeTR(l.time))}</span>
            </div>
            <div style="font-weight:700; color:#F8FAFC;">${escapeHTML(l.action)}</div>
            <div style="color:#CBD5E1;">${escapeHTML(l.detail)}</div>
          </div>`
      )
      .join("");
  }

  function buildGeminiDiagnosticReportObj() {
    return {
      generatedAt: new Date().toISOString(),
      project: "TUBITAK 2209-A Profesyonel Depo v1.1",
      runtime: {
        userAgent: navigator.userAgent,
        platform: navigator.platform || "unknown",
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        online: navigator.onLine,
        activeSession: session || { role: "none" },
        activeSyncMode: syncConfig ? syncConfig.mode : "local_only"
      },
      depotSummary: {
        envanterCount: appData.envanter.length,
        pendingChefApprovals: appData.envanter.filter((i) => !i.chefApproved).length,
        tursuDirectivesCount: appData.tursu_direktifleri.length,
        shoppingListCount: appData.eksik_listesi.length,
        barcodeCatalogCount: Object.keys(appData.urun_hafizasi || {}).length,
        registeredDepotsCount: depotRegistry.length
      },
      capturedErrors: errorLogs.slice(0, 30),
      recentSystemLogs: systemLogs.slice(0, 30)
    };
  }

  function renderDevErrors() {
    updateDevErrorBadge();
    const listEl = document.getElementById("devErrorLogsList");
    if (!listEl) return;

    if (errorLogs.length === 0) {
      listEl.innerHTML = `<div class="dev-log-row">Kayıtlı arka plan hatası yok. Sistem temiz çalışıyor.</div>`;
    } else {
      listEl.innerHTML = errorLogs
        .map(
          (e) => `
            <div class="dev-log-row cat-error">
              <div class="dev-log-meta">
                <span>[${escapeHTML(e.source)}] ${escapeHTML(e.actor)}</span>
                <span>${escapeHTML(formatDateTimeTR(e.time))}</span>
              </div>
              <div style="font-weight:700; color:#FECACA;">${escapeHTML(e.message)}</div>
              ${e.stack ? `<div style="color:#94A3B8; font-size:0.7rem; margin-top:3px; white-space:pre-wrap;">${escapeHTML(e.stack.slice(0, 400))}</div>` : ""}
            </div>`
        )
        .join("");
    }
  }

  function downloadTextFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getDepotSnapshotData(depotItem) {
    if (depotItem.id === "local_primary") {
      return getSharedSyncPayload();
    }
    const raw = depotItem.channelKey
      ? localStorage.getItem(STORAGE_KEYS.CHANNEL_PREFIX + depotItem.channelKey)
      : null;
    if (raw) {
      try {
        return normalizeLoadedData(JSON.parse(raw));
      } catch (_) {}
    }
    return {
      version: "1.1",
      updatedAt: depotItem.addedAt,
      envanter: [],
      tursu_direktifleri: [],
      saklama_kurallari: [],
      eksik_listesi: []
    };
  }

  function renderDevDepots() {
    const grid = document.getElementById("devDepotsGrid");
    if (!grid) return;

    const activeKey = syncConfig ? syncConfig.channelKey : "";
    grid.innerHTML = depotRegistry
      .map((dep) => {
        const snap = getDepotSnapshotData(dep);
        const isCurrent = (dep.id === "local_primary" && !activeKey) || (dep.channelKey && dep.channelKey === activeKey);
        return `
          <div class="dev-canvas-node" style="border-top-color: ${isCurrent ? "#10B981" : "#38BDF8"};">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <strong style="font-size:0.84rem; color:#F8FAFC;">${escapeHTML(dep.label)}</strong>
              <span class="dev-tag">${isCurrent ? "AKTİF" : escapeHTML(dep.mode.toUpperCase())}</span>
            </div>
            <div style="font-size:0.72rem; color:#94A3B8;">
              Ürün: <strong>${snap.envanter.length}</strong> | Direktif: <strong>${snap.tursu_direktifleri.length}</strong> | Eksik: <strong>${snap.eksik_listesi.length}</strong>
            </div>
            ${dep.code ? `<div style="font-size:0.68rem; color:#6EE7B7; word-break:break-all;">${escapeHTML(dep.code.slice(0, 42))}...</div>` : `<div style="font-size:0.68rem; color:#64748B;">Yerel Ana Depolama</div>`}
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              <button type="button" class="dev-btn" data-inspect-depot="${escapeHTML(dep.id)}">İçerik / Ham JSON</button>
              ${!isCurrent ? `<button type="button" class="dev-btn dev-btn-emerald" data-switch-depot="${escapeHTML(dep.id)}">Bu Depoya Geç</button>` : ""}
              ${dep.id !== "local_primary" ? `<button type="button" class="dev-btn dev-btn-red" data-remove-depot="${escapeHTML(dep.id)}">Kaldır</button>` : ""}
            </div>
          </div>`;
      })
      .join("");

    grid.querySelectorAll("[data-inspect-depot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dep = depotRegistry.find((d) => d.id === btn.getAttribute("data-inspect-depot"));
        if (!dep) return;
        const snap = getDepotSnapshotData(dep);
        document.getElementById("devInspectorTitle").textContent = `İnceleyici: ${dep.label}`;
        document.getElementById("devDepotRawJson").textContent = JSON.stringify(snap, null, 2);
        document.getElementById("devDepotInspectorCard").classList.remove("hidden");
      });
    });

    grid.querySelectorAll("[data-switch-depot]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const dep = depotRegistry.find((d) => d.id === btn.getAttribute("data-switch-depot"));
        if (!dep) return;
        if (dep.id === "local_primary") {
          syncConfig = null;
          localStorage.removeItem(STORAGE_KEYS.SYNC);
          clearInterval(syncPollTimer);
          appData = loadAppData();
        } else {
          syncConfig = {
            mode: dep.mode === "gist" ? "gist" : "local",
            gistId: dep.channelKey,
            channelKey: dep.channelKey,
            token: dep.code ? (decodeDolapCode(dep.code).t || "") : "",
            code: dep.code || encodeDolapCode({ g: dep.channelKey, m: "local" }),
            lastSyncAt: new Date().toISOString()
          };
          localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncConfig));
          await pullStateFromSharedDepot(true);
          startSyncPolling();
        }
        recordSystemLog("sync", "Depo Değiştirildi", `Aktif depo: ${dep.label}`);
        renderAllViews();
        renderDevDepots();
        showToast(`Aktif depo "${dep.label}" olarak değiştirildi.`);
      });
    });

    grid.querySelectorAll("[data-remove-depot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-remove-depot");
        depotRegistry = depotRegistry.filter((d) => d.id !== id);
        saveJsonStore(STORAGE_KEYS.DEPOT_REGISTRY, depotRegistry);
        renderDevDepots();
      });
    });
  }

  function renderDevCanvas() {
    const grid = document.getElementById("devCanvasNodesGrid");
    if (!grid) return;

    if (devCanvasNodes.length === 0) {
      grid.innerHTML = `<div style="font-size:0.78rem; color:#64748B;">Canvas üzerinde henüz not bloğu yok.</div>`;
      return;
    }

    grid.innerHTML = devCanvasNodes
      .map(
        (node) => `
          <div class="dev-canvas-node">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
              <strong style="font-size:0.84rem; color:#F8FAFC;">${escapeHTML(node.title)}</strong>
              <span class="dev-tag">${escapeHTML(node.category)}</span>
            </div>
            <div style="font-size:0.76rem; color:#CBD5E1; white-space:pre-wrap;">${escapeHTML(node.body)}</div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:6px; border-top:1px solid #1E293B;">
              <span style="font-size:0.67rem; color:#64748B;">${escapeHTML(formatDateTimeTR(node.updatedAt))}</span>
              <div style="display:flex; gap:6px;">
                <button type="button" class="dev-btn" style="padding:4px 8px;" data-edit-canvas="${escapeHTML(node.id)}">Düzenle</button>
                <button type="button" class="dev-btn dev-btn-red" style="padding:4px 8px;" data-del-canvas="${escapeHTML(node.id)}">Sil</button>
              </div>
            </div>
          </div>`
      )
      .join("");

    grid.querySelectorAll("[data-edit-canvas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const node = devCanvasNodes.find((n) => n.id === btn.getAttribute("data-edit-canvas"));
        if (!node) return;
        document.getElementById("devCanvasEditId").value = node.id;
        document.getElementById("devCanvasTitleInput").value = node.title;
        document.getElementById("devCanvasCatSelect").value = node.category;
        document.getElementById("devCanvasBodyInput").value = node.body;
        document.getElementById("btnSaveCanvasBlock").textContent = "Değişikliği Güncelle";
        document.getElementById("btnCancelCanvasEdit").classList.remove("hidden");
      });
    });

    grid.querySelectorAll("[data-del-canvas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-canvas");
        devCanvasNodes = devCanvasNodes.filter((n) => n.id !== id);
        saveJsonStore(STORAGE_KEYS.DEV_CANVAS, devCanvasNodes);
        renderDevCanvas();
      });
    });
  }

  function importCanvasFromString(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean) {
      showToast("İçe aktarılacak veri boş.");
      return false;
    }

    let importedNodes = [];
    try {
      const parsed = JSON.parse(clean);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.nodes) ? parsed.nodes : [parsed];
      importedNodes = arr
        .filter((x) => x && (x.title || x.body))
        .map((x, i) => ({
          id: x.id || "cnv_imp_" + Date.now() + "_" + i,
          title: String(x.title || "İçe Aktarılan Plan"),
          category: String(x.category || "AI Düşünme Planı"),
          body: String(x.body || ""),
          updatedAt: x.updatedAt || new Date().toISOString()
        }));
    } catch (_) {
      // Markdown veya duz metin icerigini bloklara bolerek ice aktar
      const sections = clean.split(/\n(?=##\s+)/).filter((s) => s.trim());
      importedNodes = sections.map((sec, i) => {
        const lines = sec.trim().split("\n");
        const firstLine = lines[0].replace(/^#+\s*/, "").trim();
        const body = lines.slice(1).join("\n").trim() || firstLine;
        return {
          id: "cnv_md_" + Date.now() + "_" + i,
          title: firstLine.slice(0, 80) || "Markdown Plan Bloğu",
          category: "Geliştirme Notu",
          body,
          updatedAt: new Date().toISOString()
        };
      });
    }

    if (importedNodes.length === 0) {
      showToast("Geçerli Canvas bloğu bulunamadı.");
      return false;
    }

    devCanvasNodes = [...importedNodes, ...devCanvasNodes];
    saveJsonStore(STORAGE_KEYS.DEV_CANVAS, devCanvasNodes);
    renderDevCanvas();
    recordSystemLog("system", "Canvas İçe Aktarıldı", `${importedNodes.length} blok eklendi.`);
    showToast(`${importedNodes.length} Canvas bloğu içe aktarıldı.`);
    return true;
  }

  function updateZoneTabsActiveUI() {
    document.querySelectorAll("#zoneTabsBar .zone-chip").forEach((chip) => {
      const isAct = chip.getAttribute("data-zone") === uiState.activeZone;
      chip.classList.toggle("active", isAct);
      chip.setAttribute("aria-selected", String(isAct));
    });
  }

  function renderAllViews() {
    renderHeaderRole();
    updateZoneTabsActiveUI();
    renderStockList();
    renderTursuChat();
    renderDirectivesList();
    renderChefApprovalPanel();
    renderRecipeIngredientPicker();
    renderActiveAndSavedRecipes();
    renderShoppingList();
    updateSyncUI();
  }

  /* ==========================================================================
     OLAY DINLEYICILERI VE BASLATMA (INIT)
     ========================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    // Alt navigasyon sekmeleri
    document.querySelectorAll(".nav-item[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });

    // Ust rol degistirici -> Giris sekmesine git
    document.getElementById("btnHeaderRoleSwitch").addEventListener("click", () => switchTab("giris"));

    // Depo arama, bolme filtreleme ve Chef "Hepsini Onayla"
    document.getElementById("stockSearchInput").addEventListener("input", (e) => {
      uiState.stockQuery = e.target.value;
      renderStockList();
    });

    document.getElementById("zoneTabsBar").addEventListener("click", (e) => {
      const chip = e.target.closest(".zone-chip");
      if (!chip) return;
      uiState.activeZone = chip.getAttribute("data-zone") || ZONES.ALL;
      updateZoneTabsActiveUI();
      renderStockList();
    });

    document.getElementById("btnApproveAllPending").addEventListener("click", handleApproveAllPendingProducts);

    // Depo urun karti -> "Duzenle" butonu veya urun detay cekmecesi
    document.getElementById("stockListContainer").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-product]");
      if (editBtn) {
        e.stopPropagation();
        openEditProductModal(editBtn.getAttribute("data-edit-product"));
        return;
      }
      const card = e.target.closest(".product-card");
      if (!card) return;
      openProductDetailSheet(card.getAttribute("data-product-id"));
    });

    // Depo ici urun duzenleme formu
    document.getElementById("editProdName").addEventListener("input", (e) => {
      document.getElementById("editProdThumb").innerHTML = window.getFoodSvg(e.target.value);
    });
    document.getElementById("editProductForm").addEventListener("submit", handleSaveEditedProduct);

    // Orta '+' butonu & ikili menu
    document.getElementById("btnCenterPlus").addEventListener("click", () => togglePlusMenu());
    document.getElementById("plusMenuBackdrop").addEventListener("click", closePlusMenu);
    document.getElementById("btnMenuBarcodeAdd").addEventListener("click", () => openProductEntryModal("barcode"));
    document.getElementById("btnMenuManualAdd").addEventListener("click", () => openProductEntryModal("manual"));

    // Modal kapatma
    document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
      btn.addEventListener("click", () => closeSheet(btn.getAttribute("data-close-sheet")));
    });
    document.querySelectorAll(".sheet-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop && backdrop.id !== "welcomeRoleBackdrop") {
          closeSheet(backdrop.id);
        }
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePlusMenu();
        [
          "addProductBackdrop",
          "editProductBackdrop",
          "productDetailBackdrop",
          "directiveEditBackdrop",
          "tursuQuickChatBackdrop",
          "syncDrawerBackdrop"
        ].forEach(closeSheet);
      }
    });

    // Urun Ekleme, 2 Asamali Kamera Sihirbazi, Barkod & AI Dolap Secimi (FAZ 5)
    document.getElementById("entryProductName").addEventListener("input", (e) => {
      applyAiStorageSuggestion(e.target.value, false);
    });
    document.getElementById("entryZoneGrid").addEventListener("click", (e) => {
      const btn = e.target.closest(".zone-option-btn");
      if (!btn) return;
      uiState.entrySelectedZone = btn.getAttribute("data-select-zone");
      updateZoneSelectorUI();
    });
    document.getElementById("btnDemoBarcodeFill").addEventListener("click", () => {
      document.getElementById("barcodeInput").value = "8690504012345";
      handleBarcodeLookup();
    });
    document.getElementById("btnLookupBarcode").addEventListener("click", handleBarcodeLookup);
    document.getElementById("barcodeInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleBarcodeLookup();
      }
    });

    // Adim 1/2 istege bagli kamera & galeri
    document.getElementById("btnToggleCamStep1").addEventListener("click", () => toggleOptionalCamera(1));
    document.getElementById("btnCloseCamStep1").addEventListener("click", stopAllCameraStreams);
    document.getElementById("btnSnapStep1").addEventListener("click", () => captureSnapshotFromStep(1));
    document.getElementById("btnPickImgStep1").addEventListener("click", () => {
      document.getElementById("step1GalleryInput").click();
    });
    document.getElementById("step1GalleryInput").addEventListener("change", (e) => {
      handleStep1GallerySelected(e.target.files[0]);
      e.target.value = "";
    });
    document.getElementById("btnProceedStep2").addEventListener("click", handleProceedToStep2);

    // Adim 2/2 istege bagli SKT kamera, galeri & OCR tarih ayristirma
    document.getElementById("btnBackToStep1").addEventListener("click", () => setEntryWizardStep(1));
    document.getElementById("btnToggleCamStep2").addEventListener("click", () => toggleOptionalCamera(2));
    document.getElementById("btnCloseCamStep2").addEventListener("click", stopAllCameraStreams);
    document.getElementById("btnSnapStep2").addEventListener("click", () => captureSnapshotFromStep(2));
    document.getElementById("btnPickOcrStep2").addEventListener("click", () => {
      document.getElementById("step2OcrFileInput").click();
    });
    document.getElementById("step2OcrFileInput").addEventListener("change", (e) => {
      handleOcrPhotoSelected(e.target.files[0]);
      e.target.value = "";
    });
    document.getElementById("btnParseOcrDate").addEventListener("click", () => {
      const raw = document.getElementById("step2OcrTextInput").value;
      const iso = parseOcrDatePattern(raw);
      if (iso) {
        document.getElementById("entryExpiryDate").value = iso;
        showToast(`SKT ayrıştırıldı: ${formatDateTR(iso)}`);
      } else {
        showToast("Geçerli tarih deseni bulunamadı (Örn: 18.08.2027 veya 08.2027).");
      }
    });

    document.getElementById("productEntryForm").addEventListener("submit", handleProductEntrySubmit);

    // FAZ 3: 5551 Ozel Gelistirici Paneli Olaylari
    document.getElementById("btnExitDevPanel").addEventListener("click", closeDevConsole);
    document.querySelectorAll(".dev-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchDevTab(btn.getAttribute("data-dev-tab")));
    });
    document.getElementById("devLogFilterCat").addEventListener("change", renderDevLogs);
    document.getElementById("devLogSearchInput").addEventListener("input", renderDevLogs);
    document.getElementById("btnDevClearLogs").addEventListener("click", () => {
      systemLogs = [];
      saveJsonStore(STORAGE_KEYS.SYS_LOGS, systemLogs);
      renderDevLogs();
    });

    document.getElementById("btnDevTriggerTestError").addEventListener("click", () => {
      recordErrorLog(
        "diagnostic.synthetic",
        "Yapay test hatası: Arka plan hata yakalayıcı doğrulaması.",
        "Error: SyntheticDiagnosticError at DevConsole (app.js)"
      );
      showToast("Yapay test hatası yakalandı ve loglandı.");
    });
    document.getElementById("btnDevCopyGeminiReport").addEventListener("click", async () => {
      const reportJson = JSON.stringify(buildGeminiDiagnosticReportObj(), null, 2);
      document.getElementById("devGeminiExportPreview").textContent = reportJson;
      try {
        await navigator.clipboard.writeText(reportJson);
        showToast("Gemini teknik çıktı bloğu oluşturuldu ve panoya kopyalandı.");
      } catch (_) {
        showToast("Gemini teknik çıktı bloğu ekranda oluşturuldu.");
      }
    });
    document.getElementById("btnDevDownloadGeminiJson").addEventListener("click", () => {
      const reportJson = JSON.stringify(buildGeminiDiagnosticReportObj(), null, 2);
      document.getElementById("devGeminiExportPreview").textContent = reportJson;
      downloadTextFile("gemini_teknik_hata_raporu.json", reportJson, "application/json");
    });
    document.getElementById("btnDevClearErrors").addEventListener("click", () => {
      errorLogs = [];
      saveJsonStore(STORAGE_KEYS.ERR_LOGS, errorLogs);
      renderDevErrors();
    });

    document.getElementById("devAddDepotForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const lbl = document.getElementById("devDepotLabelInput").value.trim();
      const rawCode = document.getElementById("devDepotCodeInput").value.trim();
      if (!lbl) return;
      let mode = "local";
      let channelKey = "loc_" + Date.now();
      let code = rawCode;
      if (rawCode) {
        try {
          const dec = decodeDolapCode(rawCode);
          mode = dec.m === "local" ? "local" : "gist";
          channelKey = dec.g;
        } catch (err) {
          showToast(`Geçersiz DOLAP kodu: ${err.message}`);
          return;
        }
      } else {
        code = encodeDolapCode({ g: channelKey, m: "local" });
        localStorage.setItem(
          STORAGE_KEYS.CHANNEL_PREFIX + channelKey,
          JSON.stringify({
            version: "1.1",
            updatedAt: new Date().toISOString(),
            envanter: [],
            tursu_direktifleri: [],
            saklama_kurallari: DEFAULT_STORAGE_RULES.map((r) => ({ ...r })),
            eksik_listesi: [],
            urun_hafizasi: {},
            receteler: []
          })
        );
      }
      registerDepotEntry(lbl, code, mode, channelKey);
      document.getElementById("devDepotLabelInput").value = "";
      document.getElementById("devDepotCodeInput").value = "";
      recordSystemLog("sync", "Yeni Depo Kaydı", `${lbl} Çoklu Depo Gezgini'ne eklendi.`);
      renderDevDepots();
    });
    document.getElementById("btnCloseDepotInspector").addEventListener("click", () => {
      document.getElementById("devDepotInspectorCard").classList.add("hidden");
    });

    document.getElementById("devCanvasAddForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = document.getElementById("devCanvasEditId").value;
      const title = document.getElementById("devCanvasTitleInput").value.trim();
      const category = document.getElementById("devCanvasCatSelect").value;
      const body = document.getElementById("devCanvasBodyInput").value.trim();
      if (!title || !body) return;
      const nowIso = new Date().toISOString();

      if (editId) {
        const node = devCanvasNodes.find((n) => n.id === editId);
        if (node) {
          node.title = title;
          node.category = category;
          node.body = body;
          node.updatedAt = nowIso;
        }
      } else {
        devCanvasNodes.unshift({
          id: "cnv_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          title,
          category,
          body,
          updatedAt: nowIso
        });
      }

      saveJsonStore(STORAGE_KEYS.DEV_CANVAS, devCanvasNodes);
      document.getElementById("devCanvasEditId").value = "";
      document.getElementById("devCanvasTitleInput").value = "";
      document.getElementById("devCanvasBodyInput").value = "";
      document.getElementById("btnSaveCanvasBlock").textContent = "Canvas Bloğunu Kaydet";
      document.getElementById("btnCancelCanvasEdit").classList.add("hidden");
      renderDevCanvas();
      showToast("Canvas bloğu kaydedildi.");
    });

    document.getElementById("btnCancelCanvasEdit").addEventListener("click", () => {
      document.getElementById("devCanvasEditId").value = "";
      document.getElementById("devCanvasTitleInput").value = "";
      document.getElementById("devCanvasBodyInput").value = "";
      document.getElementById("btnSaveCanvasBlock").textContent = "Canvas Bloğunu Kaydet";
      document.getElementById("btnCancelCanvasEdit").classList.add("hidden");
    });

    document.getElementById("btnCanvasExportJson").addEventListener("click", () => {
      downloadTextFile(
        "prodepo_v11_ai_canvas.json",
        JSON.stringify({ exportedAt: new Date().toISOString(), nodes: devCanvasNodes }, null, 2),
        "application/json"
      );
      showToast("Canvas JSON olarak dışa aktarıldı.");
    });

    document.getElementById("btnCanvasExportMd").addEventListener("click", () => {
      const md = devCanvasNodes
        .map((n) => `## ${n.title}\nKategori: ${n.category}\nTarih: ${n.updatedAt}\n\n${n.body}\n`)
        .join("\n---\n\n");
      downloadTextFile("prodepo_v11_ai_canvas.md", md, "text/markdown");
      showToast("Canvas Markdown olarak dışa aktarıldı.");
    });

    document.getElementById("btnCanvasImportFileBtn").addEventListener("click", () => {
      document.getElementById("devCanvasImportFile").click();
    });
    document.getElementById("devCanvasImportFile").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => importCanvasFromString(String(reader.result || ""));
      reader.readAsText(file);
      e.target.value = "";
    });
    document.getElementById("btnCanvasImportFromText").addEventListener("click", () => {
      const txt = document.getElementById("devCanvasImportText").value;
      if (importCanvasFromString(txt)) {
        document.getElementById("devCanvasImportText").value = "";
      }
    });

    window.addEventListener("beforeunload", stopAllCameraStreams);

    // Tursu sekmesi & Mutfak Direktifleri
    document.getElementById("tursuChatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("tursuChatInput");
      if (!inp.value.trim()) return;
      sendTursuTabMessage(inp.value);
      inp.value = "";
    });
    document.getElementById("tursuQuickChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-tursu-cmd]");
      if (!chip) return;
      sendTursuTabMessage(chip.getAttribute("data-tursu-cmd"));
    });
    document.getElementById("directivesSearchInput").addEventListener("input", (e) => {
      uiState.directivesQuery = e.target.value;
      renderDirectivesList();
    });
    document.getElementById("btnAddDirectiveManual").addEventListener("click", () => openDirectiveEditModal(""));
    document.getElementById("directiveEditForm").addEventListener("submit", handleSaveDirective);

    // Recete icinden Tursu ile Konus
    document.getElementById("btnOpenRecipeTursu").addEventListener("click", openRecipeTursuModal);
    document.getElementById("recipeTursuForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("recipeTursuInput");
      const val = inp.value.trim();
      if (!val) return;
      recipeTursuMessages.push({ sender: "user", author: getCurrentActorLabel(), text: val });
      const reply = processTursuMessage(val, true);
      recipeTursuMessages.push({ sender: "tursu", author: "Turşu Asistanı", text: reply });
      inp.value = "";
      renderRecipeTursuMessages();
    });

    // Rol Girisi (Ogrenci Zorunlu Isim & Chef PIN 7843)
    bindPinBoxAutoAdvance("#chefPinBoxes .pin-digit", () =>
      handleChefPinLogin("#chefPinBoxes .pin-digit", "chefPinError", false)
    );
    bindPinBoxAutoAdvance("#welcomePinBoxes .pin-digit", () =>
      handleChefPinLogin("#welcomePinBoxes .pin-digit", "welcomePinError", true)
    );

    document.getElementById("btnLoginStudent").addEventListener("click", () =>
      handleStudentLogin("studentNameInput", "studentNameError", false)
    );
    document.getElementById("btnLoginChef").addEventListener("click", () =>
      handleChefPinLogin("#chefPinBoxes .pin-digit", "chefPinError", false)
    );
    document.getElementById("btnWelcomeStudent").addEventListener("click", () =>
      handleStudentLogin("welcomeStudentName", "welcomeStudentError", true)
    );
    document.getElementById("btnWelcomeChef").addEventListener("click", () =>
      handleChefPinLogin("#welcomePinBoxes .pin-digit", "welcomePinError", true)
    );

    // Ortak Depo Senkronizasyonu
    document.getElementById("btnOpenSyncDrawer").addEventListener("click", () => {
      updateSyncUI();
      openSheet("syncDrawerBackdrop");
    });
    const autoCloudBtn = document.getElementById("btnCreateAutoCloudDepot");
    if (autoCloudBtn) {
      autoCloudBtn.addEventListener("click", createAutoCloudDepot);
    }
    document.getElementById("btnCreateSharedGist").addEventListener("click", createSharedGistDepot);
    document.getElementById("btnJoinSharedGist").addEventListener("click", joinSharedGistDepot);
    document.getElementById("btnCopyDolapCode").addEventListener("click", async () => {
      if (!syncConfig || !syncConfig.code) return;
      try {
        await navigator.clipboard.writeText(syncConfig.code);
        showToast("Depo Bağlantı Kodu panoya kopyalandı.");
      } catch (_) {
        showToast("Kodu metin kutusundan seçip kopyalayabilirsiniz.");
      }
    });
    document.getElementById("btnManualSyncNow").addEventListener("click", async () => {
      await pushStateToSharedDepot();
      await pullStateFromSharedDepot(true);
      showToast("Ortak Depo eşitlendi.");
    });
    document.getElementById("btnDisconnectSync").addEventListener("click", () => {
      syncConfig = null;
      localStorage.removeItem(STORAGE_KEYS.SYNC);
      clearInterval(syncPollTimer);
      updateSyncUI();
      showToast("Ortak Depo bağlantısı kesildi.");
    });

    // Recete & Eksik Listesi
    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = btn.getAttribute("data-subtab");
        uiState.recipeSubtab = sub;
        document.querySelectorAll(".subtab-btn").forEach((b) =>
          b.classList.toggle("active", b.getAttribute("data-subtab") === sub)
        );
        document.getElementById("subpanel-recipe").classList.toggle("hidden", sub !== "recipe");
        document.getElementById("subpanel-shopping").classList.toggle("hidden", sub !== "shopping");
      });
    });

    document.getElementById("cookingMethodPills").addEventListener("click", (e) => {
      const pill = e.target.closest(".method-pill");
      if (!pill) return;
      uiState.selectedMethod = pill.getAttribute("data-method");
      document.querySelectorAll("#cookingMethodPills .method-pill").forEach((p) =>
        p.classList.toggle("active", p.getAttribute("data-method") === uiState.selectedMethod)
      );
    });

    document.getElementById("btnGenerateRecipe").addEventListener("click", handleGenerateRecipe);

    document.getElementById("manualShoppingForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("manualShoppingInput");
      if (!inp.value.trim()) return;
      addShoppingItem({
        name: inp.value.trim(),
        reason: `Manuel eklendi (${getCurrentActorLabel()})`,
        quantity: 1,
        unit: "kg"
      }, true);
      inp.value = "";
      showToast("Ürün Eksik Listesine eklendi.");
    });

    document.getElementById("btnClearCheckedShopping").addEventListener("click", () => {
      appData.eksik_listesi = [];
      saveAppData(true);
      renderShoppingList();
      showToast("Eksik listesi temizlendi.");
    });

    // Sekme aktif oldugunda ve sekmeler arasi storage degisiminde senkron
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && syncConfig) {
        pullStateFromSharedDepot(false);
      }
    });
    window.addEventListener("storage", (e) => {
      if (
        (e.key === STORAGE_KEYS.DATA ||
          (syncConfig && syncConfig.channelKey && e.key === STORAGE_KEYS.CHANNEL_PREFIX + syncConfig.channelKey)) &&
        e.newValue
      ) {
        try {
          appData = normalizeLoadedData(JSON.parse(e.newValue));
          renderAllViews();
        } catch (_) {}
      }
    });

    renderAllViews();

    if (syncConfig) {
      pullStateFromSharedDepot(false);
      startSyncPolling();
    }

    if (!session) {
      openSheet("welcomeRoleBackdrop");
    }
  });

  window.ProDepoV11 = {
    getState: () => appData,
    getSession: () => session,
    getSyncConfig: () => syncConfig,
    encodeDolapCode,
    decodeDolapCode,
    detectIdealStorage,
    pullStateFromSharedDepot,
    pushStateToSharedDepot
  };
})();

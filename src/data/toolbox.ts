export interface ToolboxItem {
  id: string;
  family: "RULMAN" | "MOTOR" | "CIVATA" | "SOMUN" | "PUL";
  familyName: string;
  source: "Insert Fastener" | "McMaster-Carr" | "Manufacturer / McMaster";
  menuPath: string;
  spec: string;
  qty: number;
  whereUsed: string;
  verificationNote: string;
  critical?: boolean;
}

export const TOOLBOX_FAMILIES = [
  { id: "ALL", label: "Tümü (6 Parça / Toplam 21 Adet)" },
  { id: "RULMAN", label: "Rulman (8)" },
  { id: "MOTOR", label: "Elektrik Motoru (1)" },
  { id: "CIVATA", label: "Cıvatalar (6)" },
  { id: "SOMUN", label: "Somun (2)" },
  { id: "PUL", label: "Pul (4)" },
] as const;

export const TOOLBOX_ITEMS: ToolboxItem[] = [
  {
    id: "T1",
    family: "RULMAN",
    familyName: "Sabit Bilyalı Rulman",
    source: "McMaster-Carr",
    menuPath:
      "Insert > Insert McMaster-Carr Component → Bearings → Ball Bearings → Trade No: 6207 → Double-Sealed (2RS) → 3-D STEP",
    spec: "6207-2RS Bilyalı Rulman (Ø35 × Ø72 × 17 mm)",
    qty: 8,
    whereUsed: "8× P21 kılavuz tekerleğinin içine (4 alt P20 + 4 üst P38 mili)",
    verificationNote:
      "MECBURİ: Tekerlek iç deliği Ø72, mil Ø35'tir — rulman olmazsa tekerlek havada kalır. 1 tekerleğe takıp 8 kez kopyalamanız yeterlidir; kesit görünüşte (Section View) çok şık durur.",
    critical: true,
  },
  {
    id: "T2",
    family: "MOTOR",
    familyName: "Flanşlı AC Motor",
    source: "Manufacturer / McMaster",
    menuPath:
      "Insert > Insert Manufacturer Part (TraceParts/CADENAS) veya McMaster → AC Motors → Metric IEC Frame 90L → Flange Mount B5 (Ø200) → STEP",
    spec: "IEC 90L B5 AC Elektrik Motoru — 3 kW (Pilot Ø130, PCD Ø165)",
    qty: 1,
    whereUsed: "P30 HPU tankı üst sol yüzeyi (Ø130 motor cebine oturur)",
    verificationNote:
      "MECBURİ: P30 üstündeki Ø130 motor cebini kapatır ve render görüntüsüne gerçek endüstriyel makine görünümü kazandırır. Tek 1 adet eklenir.",
    critical: true,
  },
  {
    id: "T3",
    family: "CIVATA",
    familyName: "Metrik Cıvata (Menteşe)",
    source: "Insert Fastener",
    menuPath:
      "Insert > Insert Fastener → ISO 4014 (DIN 931) Hex Head Bolt (Kısmi Diş), 8.8 → M10 × 90",
    spec: "ISO 4014 M10 × 90 Altıgen Cıvata",
    qty: 2,
    whereUsed:
      "P36 Emniyet kapısı dikey menteşesi (40 mm) ↔ P34C karşılık burçları (30 mm)",
    verificationNote:
      "MECBURİ: Emniyet kapısının dikey menteşe pimi olarak çalışır; düz şaftı burç içinde pürüzsüz döner.",
    critical: true,
  },
  {
    id: "T4",
    family: "SOMUN",
    familyName: "Fiberli Somun",
    source: "Insert Fastener",
    menuPath:
      "Insert > Insert Fastener → DIN 985 / ISO 10511 Prevailing Torque Hex Lock Nut → M10 × 1.5",
    spec: "DIN 985 M10 × 1,5 Fiberli Somun",
    qty: 2,
    whereUsed: "P36 Emniyet kapısındaki 2× M10×90 menteşe cıvatasının alt ucuna",
    verificationNote:
      "Menteşe cıvatalarını alttan kilitler; gerçekçi bağlantı şartını tamamlar.",
  },
  {
    id: "T5",
    family: "CIVATA",
    familyName: "Metrik Cıvata (Motor Flanşı)",
    source: "Insert Fastener",
    menuPath:
      "Insert > Insert Fastener → ISO 4017 (DIN 933) Hex Head Bolt (Tam Diş), 8.8 → M10 × 35",
    spec: "ISO 4017 M10 × 35 Altıgen Cıvata",
    qty: 4,
    whereUsed: "T2 elektrik motoru flanşını P30 HPU tank üstüne bağlar (Ø165 PCD, 4× M10)",
    verificationNote:
      "Insert Fastener ile 4 deliğe tek seferde yerleştirilir; motor bağlantısını göz önünde tamamlar.",
  },
  {
    id: "T6",
    family: "PUL",
    familyName: "Düz Pul",
    source: "Insert Fastener",
    menuPath:
      "Insert > Insert Fastener → ISO 7089 (DIN 125) Plain Washer Normal Series, Steel → M10",
    spec: "ISO 7089 (DIN 125) M10 Düz Pul (Ø10,5 × Ø20 × 2,0 mm)",
    qty: 4,
    whereUsed: "T2 elektrik motoru flanşındaki 4× M10×35 cıvata başı altına",
    verificationNote:
      "Motor cıvatalarının altına tek tıkla oturur; 5 farklı standart parça ailesi şartını (Motor + Rulman + Cıvata + Somun + Pul) eksiksiz sağlar.",
  },
];
